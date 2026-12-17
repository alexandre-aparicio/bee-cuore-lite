import { createHash } from "node:crypto";
import type { Collection, Db } from "mongodb";
import type { ComponentCompositionNode } from "../contracts/component.contract.js";

export interface LitePublicSiteDraft {
  readonly _id: "lite-primary";
  readonly templateId: string;
  readonly templateVersion: string;
  readonly locale: string;
  readonly title: string;
  readonly description: string;
  readonly canonicalPath: "/public";
  readonly composition: ComponentCompositionNode;
  readonly updatedAt: Date;
  readonly updatedBy: string;
}
export interface LitePublicSitePublication extends Omit<LitePublicSiteDraft, "_id" | "updatedAt" | "updatedBy"> {
  readonly _id: string;
  readonly siteId: "lite-primary";
  readonly version: number;
  readonly publishedAt: Date;
  readonly publishedBy: string;
}
interface PublicationState {
  readonly _id: "lite-primary";
  readonly publishedVersion: number;
  readonly updatedAt: Date;
}
interface PublicationCounter {
  readonly _id: "lite-primary";
  readonly sequence: number;
}
interface CachedHtml {
  readonly _id: string;
  readonly version: number;
  readonly html: string;
  readonly expiresAt: Date;
}

/** Tenant-local publication authority. Lite has one Tenant and no platform site identity. */
export class LitePublicSiteAuthority {
  private readonly drafts: Collection<LitePublicSiteDraft>;
  private readonly publications: Collection<LitePublicSitePublication>;
  private readonly states: Collection<PublicationState>;
  private readonly counters: Collection<PublicationCounter>;
  private readonly htmlCache: Collection<CachedHtml>;
  private readonly localHtml = new Map<string, { html: string; expiresAt: number }>();
  private readonly localCacheLimit = 128;
  private readonly htmlTtlMs = 60_000;

  constructor(db: Db) {
    this.drafts = db.collection<LitePublicSiteDraft>("lite_public_site_drafts");
    this.publications = db.collection<LitePublicSitePublication>("lite_public_site_publications");
    this.states = db.collection<PublicationState>("lite_public_site_state");
    this.counters = db.collection<PublicationCounter>("lite_public_site_publication_counters");
    this.htmlCache = db.collection<CachedHtml>("lite_public_site_html_cache");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.publications.createIndex({ siteId: 1, version: 1 }, { unique: true, name: "uq_lite_publication_version" }),
      this.publications.createIndex({ publishedAt: -1 }, { name: "ix_lite_publication_history" }),
      this.htmlCache.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_lite_public_site_html" }),
      this.htmlCache.createIndex({ version: 1 }, { name: "ix_lite_public_site_html_version" })
    ]);
  }

  async getDraft(): Promise<LitePublicSiteDraft | null> {
    return this.drafts.findOne({ _id: "lite-primary" });
  }

  async saveDraft(input: {
    templateId: string; templateVersion: string; locale: string; title: string;
    description: string; composition: ComponentCompositionNode; actorId: string;
  }): Promise<LitePublicSiteDraft> {
    const safe = (value: unknown, name: string, maximum: number): string => {
      if (typeof value !== "string" || !value.trim() || value.trim().length > maximum) {
        throw new Error(`${name} must contain between 1 and ${maximum} characters`);
      }
      return value.trim();
    };
    const locale = safe(input.locale, "Locale", 20);
    if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(locale)) throw new Error("Locale must be a valid language tag");
    const draft: LitePublicSiteDraft = Object.freeze({
      _id: "lite-primary",
      templateId: safe(input.templateId, "Template ID", 80),
      templateVersion: safe(input.templateVersion, "Template version", 40),
      locale,
      title: safe(input.title, "Page title", 160),
      description: safe(input.description, "Page description", 320),
      canonicalPath: "/public",
      composition: structuredClone(input.composition),
      updatedAt: new Date(),
      updatedBy: safe(input.actorId, "Actor ID", 128)
    });
    await this.drafts.replaceOne({ _id: draft._id }, draft, { upsert: true });
    return draft;
  }

  async publish(actorId: string): Promise<LitePublicSitePublication> {
    if (typeof actorId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(actorId)) {
      throw new Error("A valid publication actor is required");
    }
    const draft = await this.getDraft();
    if (!draft) throw new Error("A public site draft is required before publishing");
    const counter = await this.counters.findOneAndUpdate(
      { _id: "lite-primary" }, { $inc: { sequence: 1 } },
      { upsert: true, returnDocument: "after" }
    );
    if (!counter || !Number.isSafeInteger(counter.sequence) || counter.sequence < 1) {
      throw new Error("A valid publication version could not be allocated");
    }
    const version = counter.sequence;
    const publication: LitePublicSitePublication = Object.freeze({
      _id: `lite-primary:${version}`,
      siteId: "lite-primary",
      version,
      templateId: draft.templateId,
      templateVersion: draft.templateVersion,
      locale: draft.locale,
      title: draft.title,
      description: draft.description,
      canonicalPath: draft.canonicalPath,
      composition: structuredClone(draft.composition),
      publishedAt: new Date(),
      publishedBy: actorId
    });
    await this.publications.insertOne(publication);
    await this.states.updateOne(
      { _id: "lite-primary" },
      { $max: { publishedVersion: version }, $set: { updatedAt: new Date() } },
      { upsert: true }
    );
    await this.invalidate();
    return publication;
  }

  async unpublish(): Promise<void> {
    await this.states.updateOne(
      { _id: "lite-primary" },
      { $set: { publishedVersion: 0, updatedAt: new Date() } },
      { upsert: true }
    );
    await this.invalidate();
  }

  async getPublished(): Promise<LitePublicSitePublication | null> {
    const state = await this.states.findOne({ _id: "lite-primary" }, { projection: { publishedVersion: 1 } });
    if (!state?.publishedVersion) return null;
    return this.publications.findOne({ _id: `lite-primary:${state.publishedVersion}` });
  }

  async getOrRenderHtml(publication: LitePublicSitePublication, render: () => string): Promise<string> {
    const cacheKey = createHash("sha256").update([
      "bee-cuore-lite", publication._id, publication.locale, publication.canonicalPath
    ].join("|")).digest("hex");
    const now = Date.now();
    const local = this.localHtml.get(cacheKey);
    if (local && local.expiresAt > now) return local.html;
    if (local) this.localHtml.delete(cacheKey);
    const shared = await this.htmlCache.findOne({ _id: cacheKey, expiresAt: { $gt: new Date(now) } });
    if (shared) {
      this.rememberLocal(cacheKey, shared.html, now + this.htmlTtlMs);
      return shared.html;
    }
    const html = render();
    await this.htmlCache.replaceOne(
      { _id: cacheKey },
      { _id: cacheKey, version: publication.version, html, expiresAt: new Date(now + this.htmlTtlMs) },
      { upsert: true }
    );
    this.rememberLocal(cacheKey, html, now + this.htmlTtlMs);
    return html;
  }

  private rememberLocal(key: string, html: string, expiresAt: number): void {
    if (this.localHtml.size >= this.localCacheLimit) {
      const oldest = this.localHtml.keys().next().value;
      if (oldest) this.localHtml.delete(oldest);
    }
    this.localHtml.set(key, { html, expiresAt });
  }

  private async invalidate(): Promise<void> {
    this.localHtml.clear();
    await this.htmlCache.deleteMany({});
  }
}
