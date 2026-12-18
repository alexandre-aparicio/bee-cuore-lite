import type { Collection, Db } from "mongodb";
import type { ExecutionContext } from "../../core/execution/execution-context.js";
import type { MembershipAuthority } from "../../core/membership/membership-authority.js";
import type { TemplateRegistry } from "./template-registry.js";

interface AppearancePreferenceRecord {
  readonly tenantId: string;
  readonly principalId: string;
  readonly mode: "light" | "dark";
  readonly updatedAt: Date;
}

interface PreferenceRecord {
  readonly tenantId: string;
  readonly enabledTemplateIds: readonly string[];
  readonly selectedTemplateId: string;
  readonly updatedAt: Date;
  readonly customCssByTemplate?: Readonly<Record<string, string>>;
}

export interface TemplatePreferences {
  readonly enabledTemplateIds: readonly string[];
  readonly selectedTemplateId: string;
  readonly updatedAt: Date | null;
}

/** Installation-local template lifecycle: Lite has exactly one operational Tenant. */
export class TenantTemplateAuthority {
  private readonly preferences: Collection<PreferenceRecord>;
  private readonly appearancePreferences: Collection<AppearancePreferenceRecord>;

  constructor(
    db: Db,
    private readonly registry: TemplateRegistry,
    private readonly memberships: MembershipAuthority
  ) {
    this.preferences = db.collection<PreferenceRecord>("tenant_template_preferences");
    this.appearancePreferences = db.collection<AppearancePreferenceRecord>("tenant_appearance_preferences");
  }

  async ensureIndexes(): Promise<void> {
    await this.appearancePreferences.createIndex(
      { tenantId: 1, principalId: 1 },
      { unique: true, name: "uq_lite_appearance_preferences_principal" }
    );
    await this.preferences.createIndex(
      { tenantId: 1 },
      { unique: true, name: "uq_lite_template_preferences_tenant" }
    );
  }

  async getAppearanceMode(context: ExecutionContext): Promise<"light" | "dark"> {
    const tenantId = this.#tenantId(context);
    if (context.principal.kind !== "human") throw new Error("A human Tenant principal is required");
    const record = await this.appearancePreferences.findOne({
      tenantId,
      principalId: context.principal.id
    });
    if (record?.mode === "dark" || record?.mode === "light") return record.mode;
    const templatePreferences = await this.get(context);
    const selected = this.registry.list().find(item => item.manifest.id === templatePreferences.selectedTemplateId);
    return selected?.manifest.defaultMode === "dark" ? "dark" : "light";
  }

  async setAppearanceMode(context: ExecutionContext, mode: "light" | "dark"): Promise<"light" | "dark"> {
    const tenantId = this.#tenantId(context);
    if (context.principal.kind !== "human") throw new Error("A human Tenant principal is required");
    if (mode !== "light" && mode !== "dark") throw new Error("A valid appearance mode is required");
    await this.appearancePreferences.updateOne(
      { tenantId, principalId: context.principal.id },
      { $set: { mode, updatedAt: new Date() } },
      { upsert: true }
    );
    return mode;
  }

  async get(context: ExecutionContext): Promise<TemplatePreferences> {
    const tenantId = this.#tenantId(context);
    const record = await this.preferences.findOne({ tenantId });
    const available = this.registry.list()
      .filter(item => item.status === "enabled" && item.manifest.layouts.includes("dashboard"))
      .map(item => item.manifest.id);
    const storedEnabled = record ? [...new Set(record.enabledTemplateIds.filter(id => available.includes(id)))] : [];
    const enabled = storedEnabled.length ? storedEnabled : available;
    const selected = record?.selectedTemplateId;
    const selectedTemplateId = selected && enabled.includes(selected)
      ? selected
      : this.#defaultTemplate("dashboard", enabled) ?? "";
    return Object.freeze({
      enabledTemplateIds: Object.freeze([...enabled]),
      selectedTemplateId,
      updatedAt: record?.updatedAt ?? null
    });
  }

  async select(context: ExecutionContext, templateId: string): Promise<TemplatePreferences> {
    await this.#assertManager(context);
    if (typeof templateId !== "string" || !/^[a-z][a-z0-9-]*$/.test(templateId)) {
      throw new Error("A valid template ID is required");
    }
    const current = await this.get(context);
    if (!current.enabledTemplateIds.includes(templateId) || !this.registry.list().some(item => item.manifest.id === templateId && item.status === "enabled")) {
      throw new Error("The requested template is not enabled");
    }
    await this.preferences.updateOne(
      { tenantId: context.tenantId! },
      {
        $set: { selectedTemplateId: templateId, updatedAt: new Date() },
        $setOnInsert: { enabledTemplateIds: [...current.enabledTemplateIds] }
      },
      { upsert: true }
    );
    return this.get(context);
  }

  async setEnabled(context: ExecutionContext, templateId: string, enabled: boolean): Promise<TemplatePreferences> {
    await this.#assertManager(context);
    if (typeof templateId !== "string" || !/^[a-z][a-z0-9-]*$/.test(templateId) || typeof enabled !== "boolean") {
      throw new Error("A valid template ID and enabled state are required");
    }
    if (!this.registry.list().some(item =>
      item.manifest.id === templateId && item.status === "enabled" && item.manifest.layouts.includes("dashboard")
    )) throw new Error("Dashboard template is not globally enabled");

    const current = await this.get(context);
    const enabledIds = new Set(current.enabledTemplateIds);
    if (enabled) enabledIds.add(templateId);
    else {
      if (enabledIds.size <= 1) throw new Error("Lite must keep at least one Dashboard template enabled");
      enabledIds.delete(templateId);
    }
    const nextEnabled = [...enabledIds];
    const selectedTemplateId = nextEnabled.includes(current.selectedTemplateId)
      ? current.selectedTemplateId
      : this.#defaultTemplate("dashboard", nextEnabled) ?? nextEnabled[0]!;
    await this.preferences.updateOne(
      { tenantId: context.tenantId! },
      { $set: { enabledTemplateIds: nextEnabled, selectedTemplateId, updatedAt: new Date() } },
      { upsert: true }
    );
    return this.get(context);
  }

  async assertCanManage(context: ExecutionContext): Promise<void> {
    await this.#assertManager(context);
  }

  #defaultTemplate(surface: "dashboard" | "public", available: readonly string[]): string | undefined {
    return this.registry.list()
      .filter(item => available.includes(item.manifest.id) && item.manifest.defaultFor?.includes(surface))
      .sort((left, right) => left.manifest.id.localeCompare(right.manifest.id))[0]?.manifest.id
      ?? this.registry.list().filter(item => available.includes(item.manifest.id) && item.manifest.layouts.includes(surface))
        .sort((left, right) => left.manifest.id.localeCompare(right.manifest.id))[0]?.manifest.id;
  }


  async getCustomCss(context: ExecutionContext, templateId: string): Promise<string> {
    const tenantId = this.#tenantId(context);
    if (!this.registry.list().some(item => item.manifest.id === templateId && item.status === "enabled" && item.manifest.layouts.includes("dashboard"))) {
      throw new Error("Dashboard template is not enabled");
    }
    const preferences = await this.get(context);
    if (!preferences.enabledTemplateIds.includes(templateId)) throw new Error("Dashboard template is not enabled for this Tenant");
    const record = await this.preferences.findOne({ tenantId });
    return record?.customCssByTemplate?.[templateId] ?? "";
  }

  async setCustomCss(context: ExecutionContext, templateId: string, css: string): Promise<string> {
    await this.#assertManager(context);
    const normalized = validateTenantCustomCss(templateId, css);
    if (!this.registry.list().some(item => item.manifest.id === templateId && item.status === "enabled" && item.manifest.layouts.includes("dashboard"))) {
      throw new Error("Dashboard template is not enabled");
    }
    const current = await this.get(context);
    if (!current.enabledTemplateIds.includes(templateId)) throw new Error("Dashboard template is not enabled for this Tenant");
    const field = "customCssByTemplate." + templateId;
    await this.preferences.updateOne(
      { tenantId: context.tenantId! },
      {
        $set: { updatedAt: new Date(), ...(normalized ? { [field]: normalized } : {}) },
        ...(!normalized ? { $unset: { [field]: "" } } : {}),
        $setOnInsert: { enabledTemplateIds: [...current.enabledTemplateIds], selectedTemplateId: current.selectedTemplateId }
      },
      { upsert: true }
    );
    return normalized;
  }

  #tenantId(context: ExecutionContext): string {
    if (!context || context.scope !== "tenant" || typeof context.tenantId !== "string" || !context.tenantId.trim()) {
      throw new Error("A verified Lite Tenant session is required");
    }
    return context.tenantId;
  }

  async #assertManager(context: ExecutionContext): Promise<void> {
    this.#tenantId(context);
    const membership = await this.memberships.resolveCurrent(context);
    if (membership.role !== "owner" && membership.role !== "admin") {
      throw new Error("Only the Lite Tenant Owner or an Admin can manage templates");
    }
  }
}
