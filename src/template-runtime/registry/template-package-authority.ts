import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Collection, Db } from "mongodb";
import type { TemplateManifest, RegisteredTemplate } from "../contracts/manifest.contract.js";
import type { TemplateRegistry } from "./template-registry.js";
import { BUILTIN_TEMPLATE_BROWSER_PACKAGES } from "./browser-package-catalog.js";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";

interface PackageArtifactRecord {
  readonly templateId: string;
  readonly version: string;
  readonly manifest: TemplateManifest;
  readonly css: string;
  readonly sha256: string;
  readonly integrity: string;
  readonly installedAt: Date;
  readonly archiveSha256?: string;
}
interface LifecycleRecord {
  readonly templateId: string;
  readonly version: string;
  readonly status: RegisteredTemplate["status"];
  readonly updatedAt: Date;
}
interface ActiveVersionRecord {
  readonly templateId: string;
  readonly version: string;
  readonly updatedAt: Date;
}
export interface LiteBrowserPackage {
  readonly id: string;
  readonly version: string;
  readonly defaultMode: "light" | "dark";
  readonly defaultFor?: readonly ("dashboard" | "public")[];
  readonly navigationVariant: "sidebar" | "horizontal" | "compact";
  readonly stylesheet: string;
  readonly stylesheetUrl?: string;
  readonly stylesheetIntegrity?: string;
  readonly rootClass: string;
}

const MAX_STYLESHEET_BYTES = 1024 * 1024;
const BUILTIN_IDS = new Set(BUILTIN_TEMPLATE_BROWSER_PACKAGES.map(item => item.id));
const CORE_COMPONENT_IDS = new Set(CORE_COMPONENT_CATALOG.map(item => item.id));

function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return "{" + Object.keys(record).sort().map(key => JSON.stringify(key) + ":" + canonical(record[key])).join(",") + "}";
  }
  return JSON.stringify(value) ?? "null";
}
function artifactDigest(manifest: TemplateManifest, css: string): string {
  return createHash("sha256").update(canonical(manifest) + "\\u0000" + css, "utf8").digest("hex");
}
function sri(css: string): string {
  return "sha256-" + createHash("sha256").update(css, "utf8").digest("base64");
}
function validateStylesheet(templateId: string, css: string): void {
  if (typeof css !== "string" || !css.trim() || Buffer.byteLength(css, "utf8") > MAX_STYLESHEET_BYTES) {
    throw new Error("Template stylesheet is empty or exceeds the 1 MiB limit");
  }
  if (/@import\b|url\s*\(|expression\s*\(|javascript\s*:|behavior\s*:|-moz-binding|<\/style/i.test(css)) {
    throw new Error("Template stylesheet contains a prohibited external or executable construct");
  }
  if (css.includes("\\")) throw new Error("CSS escape sequences are not permitted in installed templates");
  const root = ".bee-template-" + templateId;
  if (!css.includes(root)) throw new Error("Template stylesheet must be scoped to its generated root class");
  const normalizedCss = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const selectors = [...normalizedCss.matchAll(/([^{}]+)\{/g)].map(match => match[1]!.trim());
  for (const selectorGroup of selectors) {
    if (selectorGroup.startsWith("@")) continue;
    if (selectorGroup.split(",").some(selector => {
      const value = selector.trim();
      const rootPosition = value.indexOf(root);
      if (rootPosition < 0) return true;
      const prefix = value.slice(0, rootPosition);
      const suffix = value.slice(rootPosition + root.length);
      const exactRootToken = !/^[a-z0-9_-]/.test(suffix);
      const anchoredAtRoot = rootPosition === 0
        || /[ >+~]$/.test(prefix)
        || (prefix.startsWith("body") && !/[ >+~]/.test(prefix));
      return !exactRootToken || !anchoredAtRoot;
    })) throw new Error("Every template CSS selector must be scoped to its generated root class");
  }
}

export class LiteTemplatePackageAuthority {
  private readonly artifacts: Collection<PackageArtifactRecord>;
  private readonly lifecycle: Collection<LifecycleRecord>;
  private readonly activeVersions: Collection<ActiveVersionRecord>;

  constructor(private readonly db: Db, private readonly registry: TemplateRegistry) {
    this.artifacts = db.collection<PackageArtifactRecord>("lite_template_package_artifacts");
    this.lifecycle = db.collection<LifecycleRecord>("lite_template_package_lifecycle");
    this.activeVersions = db.collection<ActiveVersionRecord>("lite_template_package_active_versions");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.artifacts.createIndex({ templateId: 1, version: 1 }, { unique: true, name: "uq_lite_template_artifact_version" }),
      this.lifecycle.createIndex({ templateId: 1, version: 1 }, { unique: true, name: "uq_lite_template_lifecycle_version" }),
      this.activeVersions.createIndex({ templateId: 1 }, { unique: true, name: "uq_lite_template_active_version" })
    ]);
  }

  async initializeBuiltins(manifests: readonly TemplateManifest[]): Promise<void> {
    if (manifests.length !== BUILTIN_TEMPLATE_BROWSER_PACKAGES.length) {
      throw new Error("Built-in template manifests and browser packages are not aligned");
    }
    const referenceSlots = canonical(manifests[0]?.slots ?? []);
    for (const manifest of manifests) {
      const browserPackage = BUILTIN_TEMPLATE_BROWSER_PACKAGES.find(item => item.id === manifest.id);
      if (!browserPackage
        || browserPackage.version !== manifest.version
        || browserPackage.defaultMode !== (manifest.defaultMode ?? "light")
        || browserPackage.rootClass !== `bee-template-${manifest.id}`
        || canonical(manifest.components) !== canonical(CORE_COMPONENT_CATALOG)
        || canonical(manifest.slots) !== referenceSlots) {
        throw new Error("Built-in template package metadata or component contracts are not aligned");
      }
      const css = await readFile(
        resolve(process.cwd(), "assets", "templates", manifest.id, browserPackage.stylesheet),
        "utf8"
      );
      validateStylesheet(manifest.id, css);
      const now = new Date();
      await this.lifecycle.updateMany(
        { templateId: manifest.id, version: { $ne: manifest.version }, status: "enabled" },
        { $set: { status: "disabled", updatedAt: now } }
      );
      await this.lifecycle.updateOne(
        { templateId: manifest.id, version: manifest.version },
        { $setOnInsert: { status: "enabled", updatedAt: now } },
        { upsert: true }
      );
      await this.activeVersions.updateOne(
        { templateId: manifest.id },
        { $set: { version: manifest.version, updatedAt: now } },
        { upsert: true }
      );
      const state = await this.lifecycle.findOne({ templateId: manifest.id, version: manifest.version });
      if (state) this.registry.setStatus(manifest.id, manifest.version, state.status);
    }
  }

  async restorePackages(): Promise<void> {
    const records = await this.artifacts.find({}).sort({ templateId: 1, version: 1 }).toArray();
    for (const record of records) {
      const currentDigest = artifactDigest(record.manifest, record.css);
      if (currentDigest !== record.sha256 || sri(record.css) !== record.integrity) {
        await this.lifecycle.updateOne(
          { templateId: record.templateId, version: record.version },
          { $set: { status: "error", updatedAt: new Date() } },
          { upsert: true }
        );
        continue;
      }
      const state = await this.lifecycle.findOne({ templateId: record.templateId, version: record.version });
      if (state?.status === "uninstalled") continue;
      try {
        this.registry.register(record.manifest, "package", {
          status: state?.status ?? "installed",
          stylesheetUrl: `/template-runtime/packages/${encodeURIComponent(record.templateId)}/${encodeURIComponent(record.version)}/styles.css`,
          stylesheetIntegrity: record.integrity
        });
      } catch {
        await this.lifecycle.updateOne(
          { templateId: record.templateId, version: record.version },
          { $set: { status: "error", updatedAt: new Date() } },
          { upsert: true }
        );
      }
    }
    await this.reconcileActiveVersions();
  }

  async reconcileActiveVersions(): Promise<void> {
    const enabledRecords = await this.lifecycle.find({ status: "enabled" }).sort({ updatedAt: -1, version: 1 }).toArray();
    for (const record of enabledRecords) {
      if (!this.registry.get(record.templateId, record.version)) {
        await this.lifecycle.updateOne({ templateId: record.templateId, version: record.version }, { $set: { status: "error", updatedAt: new Date() } });
      }
    }
    const enabled = enabledRecords.filter(record => Boolean(this.registry.get(record.templateId, record.version)));
    const grouped = new Map<string, LifecycleRecord[]>();
    for (const record of enabled) grouped.set(record.templateId, [...(grouped.get(record.templateId) ?? []), record]);
    for (const [templateId, records] of grouped) {
      const current = await this.activeVersions.findOne({ templateId });
      const active = records.find(record => record.version === current?.version) ?? records[0];
      if (!active) continue;
      await this.activeVersions.updateOne({ templateId }, { $set: { version: active.version, updatedAt: new Date() } }, { upsert: true });
      await this.lifecycle.updateMany({ templateId, status: "enabled", version: { $ne: active.version } }, { $set: { status: "disabled", updatedAt: new Date() } });
      for (const record of records) if (record.version !== active.version && this.registry.get(templateId, record.version)) this.registry.setStatus(templateId, record.version, "disabled");
    }
    const pointers = await this.activeVersions.find({}).toArray();
    for (const pointer of pointers) {
      const state = await this.lifecycle.findOne({ templateId: pointer.templateId, version: pointer.version, status: "enabled" });
      if (!state) await this.activeVersions.deleteOne({ templateId: pointer.templateId, version: pointer.version });
    }
  }

  async install(manifest: TemplateManifest, css: string, archiveSha256?: string): Promise<{ id: string; version: string; sha256: string; archiveSha256?: string; status: string }> {
    this.registry.validateManifest(manifest);
    if (BUILTIN_IDS.has(manifest.id)) throw new Error("Built-in template IDs are reserved");
    validateStylesheet(manifest.id, css);
    if (archiveSha256 !== undefined && !/^[a-f0-9]{64}$/.test(archiveSha256)) throw new Error("Template archive digest is invalid");
    if (!Array.isArray(manifest.components) || manifest.components.some(component =>
      !component.id.startsWith("bee-ui-") || !CORE_COMPONENT_IDS.has(component.id)
    )) throw new Error("Packages may only use the installed Bee UI component catalog");
    if ((manifest.assets?.length ?? 0) > 0 || (manifest.stylesheets?.length ?? 0) > 0) {
      throw new Error("Lite packages carry their single CSS stylesheet separately and do not accept extra assets");
    }
    const sha256 = artifactDigest(manifest, css);
    const integrity = sri(css);
    const existing = await this.artifacts.findOne({ templateId: manifest.id, version: manifest.version });
    if (existing) {
      if (existing.sha256 !== sha256 || JSON.stringify(existing.manifest) !== JSON.stringify(manifest)) {
        throw new Error("An installed template version is immutable and already has different content");
      }
      if (!this.registry.get(manifest.id, manifest.version)) {
        this.registry.register(existing.manifest, "package", {
          status: "installed",
          stylesheetUrl: `/template-runtime/packages/${encodeURIComponent(manifest.id)}/${encodeURIComponent(manifest.version)}/styles.css`,
          stylesheetIntegrity: existing.integrity
        });
      } else {
        this.registry.setStatus(manifest.id, manifest.version, "installed");
      }
      await this.lifecycle.updateOne({ templateId: manifest.id, version: manifest.version }, { $set: { status: "installed", updatedAt: new Date() } }, { upsert: true });
      return { id: manifest.id, version: manifest.version, sha256, ...(archiveSha256 ? { archiveSha256 } : {}), status: "installed" };
    }
    const now = new Date();
    const record: PackageArtifactRecord = {
      templateId: manifest.id, version: manifest.version,
      manifest: structuredClone(manifest), css, sha256, integrity, ...(archiveSha256 ? { archiveSha256 } : {}), installedAt: now
    };
    await this.artifacts.insertOne(record);
    try {
      this.registry.register(manifest, "package", {
        status: "installed",
        stylesheetUrl: `/template-runtime/packages/${encodeURIComponent(manifest.id)}/${encodeURIComponent(manifest.version)}/styles.css`,
        stylesheetIntegrity: integrity
      });
      await this.lifecycle.updateOne(
        { templateId: manifest.id, version: manifest.version },
        { $set: { status: "installed", updatedAt: now } },
        { upsert: true }
      );
      await this.activeVersions.updateOne(
        { templateId: manifest.id },
        { $setOnInsert: { version: manifest.version, updatedAt: now } },
        { upsert: true }
      );
    } catch (error) {
      this.registry.remove(manifest.id, manifest.version);
      throw error;
    }
    return { id: manifest.id, version: manifest.version, sha256, ...(archiveSha256 ? { archiveSha256 } : {}), status: "installed" };
  }

  async setStatus(id: string, version: string, status: "enabled" | "disabled" | "error"): Promise<void> {
    const registered = this.registry.get(id, version);
    if (!registered || registered.source !== "package") throw new Error("Only installed Lite packages can change lifecycle state");
    const now = new Date();
    await this.lifecycle.updateOne({ templateId: id, version }, { $set: { status, updatedAt: now } });
    this.registry.setStatus(id, version, status);
    if (status === "enabled") {
      const previous = await this.lifecycle.find({ templateId: id, status: "enabled", version: { $ne: version } }).toArray();
      await this.lifecycle.updateMany({ templateId: id, status: "enabled", version: { $ne: version } }, { $set: { status: "disabled", updatedAt: now } });
      for (const item of previous) if (this.registry.get(id, item.version)) this.registry.setStatus(id, item.version, "disabled");
      await this.activeVersions.updateOne({ templateId: id }, { $set: { version, updatedAt: now } }, { upsert: true });
    } else {
      const pointer = await this.activeVersions.findOne({ templateId: id });
      if (pointer?.version === version) {
        const replacement = await this.lifecycle.findOne(
          { templateId: id, status: "enabled", version: { $ne: version } },
          { sort: { updatedAt: -1 } }
        );
        if (replacement) await this.activeVersions.updateOne({ templateId: id, version }, { $set: { version: replacement.version, updatedAt: now } });
        else await this.activeVersions.deleteOne({ templateId: id, version });
      }
    }
  }

  async uninstall(id: string, version: string): Promise<void> {
    const registered = this.registry.get(id, version);
    if (!registered || registered.source !== "package") throw new Error("Built-in or missing templates cannot be uninstalled");
    const now = new Date();
    await this.lifecycle.updateOne({ templateId: id, version }, { $set: { status: "uninstalled", updatedAt: now } });
    this.registry.setStatus(id, version, "uninstalled");
    const pointer = await this.activeVersions.findOne({ templateId: id });
    if (pointer?.version === version) {
      const replacement = await this.lifecycle.findOne(
        { templateId: id, status: "enabled", version: { $ne: version } },
        { sort: { updatedAt: -1 } }
      );
      if (replacement) await this.activeVersions.updateOne({ templateId: id, version }, { $set: { version: replacement.version, updatedAt: now } });
      else await this.activeVersions.deleteOne({ templateId: id, version });
    }
    this.registry.remove(id, version);
  }

  async rollback(id: string, version: string): Promise<void> {
    const record = await this.artifacts.findOne({ templateId: id, version });
    if (!record || artifactDigest(record.manifest, record.css) !== record.sha256 || sri(record.css) !== record.integrity) {
      throw new Error("Rollback artifact is missing or failed integrity verification");
    }
    if (!this.registry.get(id, version)) {
      this.registry.register(record.manifest, "package", {
        status: "enabled",
        stylesheetUrl: `/template-runtime/packages/${encodeURIComponent(id)}/${encodeURIComponent(version)}/styles.css`,
        stylesheetIntegrity: record.integrity
      });
    } else {
      this.registry.setStatus(id, version, "enabled");
    }
    const now = new Date();
    const previous = await this.lifecycle.find({ templateId: id, status: "enabled", version: { $ne: version } }).toArray();
    await this.lifecycle.updateMany({ templateId: id, status: "enabled", version: { $ne: version } }, { $set: { status: "disabled", updatedAt: now } });
    for (const item of previous) if (this.registry.get(id, item.version)) this.registry.setStatus(id, item.version, "disabled");
    await this.lifecycle.updateOne(
      { templateId: id, version },
      { $set: { status: "enabled", updatedAt: now } },
      { upsert: true }
    );
    await this.activeVersions.updateOne({ templateId: id }, { $set: { version, updatedAt: now } }, { upsert: true });
  }

  async listInventory(): Promise<readonly { id: string; version: string; status: string; sha256: string; active: boolean }[]> {
    const records = await this.artifacts.find({}).sort({ templateId: 1, version: 1 }).toArray();
    const result: { id: string; version: string; status: string; sha256: string; active: boolean }[] = [];
    for (const record of records) {
      const state = await this.lifecycle.findOne({ templateId: record.templateId, version: record.version });
      const pointer = await this.activeVersions.findOne({ templateId: record.templateId, version: record.version });
      result.push({ id: record.templateId, version: record.version, status: state?.status ?? "error", sha256: record.sha256, active: Boolean(pointer) });
    }
    return Object.freeze(result);
  }

  async getStylesheet(id: string, version: string): Promise<PackageArtifactRecord | null> {
    const pointer = await this.activeVersions.findOne({ templateId: id, version });
    if (!pointer) return null;
    const state = await this.lifecycle.findOne({ templateId: id, version });
    if (state?.status !== "enabled") return null;
    const record = await this.artifacts.findOne({ templateId: id, version });
    if (!record || artifactDigest(record.manifest, record.css) !== record.sha256 || sri(record.css) !== record.integrity) {
      await this.lifecycle.updateOne({ templateId: id, version }, { $set: { status: "error", updatedAt: new Date() } });
      if (this.registry.get(id, version)) this.registry.setStatus(id, version, "error");
      const replacement = await this.lifecycle.findOne({ templateId: id, status: "enabled", version: { $ne: version } }, { sort: { updatedAt: -1 } });
      if (replacement) await this.activeVersions.updateOne({ templateId: id, version }, { $set: { version: replacement.version, updatedAt: new Date() } });
      else await this.activeVersions.deleteOne({ templateId: id, version });
      return null;
    }
    return record;
  }

  async listBrowserPackages(): Promise<readonly LiteBrowserPackage[]> {
    const builtin: LiteBrowserPackage[] = [];
    for (const item of BUILTIN_TEMPLATE_BROWSER_PACKAGES) {
      const registered = this.registry.get(item.id, item.version);
      if (!registered || registered.status !== "enabled") continue;
      try {
        const css = await readFile(resolve(process.cwd(), "assets", "templates", item.id, item.stylesheet), "utf8");
        if (css.trim()) builtin.push({ ...item, stylesheetIntegrity: sri(css) });
      } catch {
        // Missing built-in CSS is excluded so SSR/browser can choose a deterministic fallback.
      }
    }
    const records = await this.lifecycle.find({ status: "enabled" }).toArray();
    const custom: LiteBrowserPackage[] = [];
    for (const record of records) {
      if (BUILTIN_IDS.has(record.templateId)) continue;
      const pointer = await this.activeVersions.findOne({ templateId: record.templateId, version: record.version });
      const registered = this.registry.get(record.templateId, record.version);
      if (!pointer || !registered || registered.status !== "enabled" || !(await this.getStylesheet(record.templateId, record.version))) continue;
      custom.push({
        id: record.templateId, version: record.version,
        defaultMode: registered.manifest.defaultMode ?? "light",
        defaultFor: registered.manifest.defaultFor ?? [],
        navigationVariant: registered.manifest.navigationVariant ?? "sidebar",
        stylesheet: `${record.templateId}-${record.version}.css`,
        stylesheetUrl: registered.stylesheetUrl,
        stylesheetIntegrity: registered.stylesheetIntegrity,
        rootClass: `bee-template-${record.templateId}`
      });
    }
    return Object.freeze([...builtin, ...custom]);
  }
}
