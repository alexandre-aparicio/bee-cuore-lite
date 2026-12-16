import { randomUUID } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";
import type { EditionProfile } from "../edition/edition-profile.js";
import { assertTenantCapacity, EditionPolicyError } from "../edition/edition-profile.js";

export type TenantLifecycleState = "provisioning" | "active" | "suspended";

export interface TenantRecord {
  readonly _id: string;
  readonly installationId: string;
  readonly edition: "cuore" | "lite";
  readonly name: string;
  readonly state: TenantLifecycleState;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface TenantCreationCommand {
  readonly name: string;
  /** Internal owner context; never map this from an untrusted request body. */
  readonly authority: "installation-bootstrap" | "platform-tenant-admin";
}

export class TenantAlreadyExistsError extends EditionPolicyError {
  readonly code = "TENANT_ALREADY_EXISTS";

  constructor() {
    super("This installation already has its operational Tenant");
    this.name = "TenantAlreadyExistsError";
  }
}

/**
 * Installation-local Tenant Authority implementing the shared Cuore/Lite contract. The Edition Profile is injected by server bootstrap,
 * not supplied by callers. The unique Lite index is the final concurrency guard:
 * concurrent requests cannot create two tenants for the same installation.
 */
export class TenantAuthority {
  private readonly tenants: Collection<TenantRecord>;

  constructor(
    db: Db,
    private readonly installationId: string,
    private readonly profile: EditionProfile
  ) {
    if (!installationId.trim()) throw new Error("A trusted installation ID is required");
    this.tenants = db.collection<TenantRecord>("core_tenants");
  }

  async ensureIndexes(): Promise<void> {
    await this.tenants.createIndex(
      { installationId: 1 },
      {
        name: "uq_lite_installation_single_tenant",
        unique: true,
        partialFilterExpression: { edition: "lite" }
      }
    );
  }

  async getInstallationTenantStatus(): Promise<{ total: number; active: number; provisioning: number; suspended: number }> {
    const [total, active, provisioning, suspended] = await Promise.all([
      this.tenants.countDocuments({ installationId: this.installationId, edition: this.profile.id }),
      this.tenants.countDocuments({ installationId: this.installationId, edition: this.profile.id, state: "active" }),
      this.tenants.countDocuments({ installationId: this.installationId, edition: this.profile.id, state: "provisioning" }),
      this.tenants.countDocuments({ installationId: this.installationId, edition: this.profile.id, state: "suspended" })
    ]);
    return Object.freeze({ total, active, provisioning, suspended });
  }

  async getInstallationTenant(): Promise<TenantRecord | null> {
    return this.tenants.findOne({
      installationId: this.installationId,
      edition: this.profile.id
    });
  }

  async renameTenant(tenantId: string, name: string): Promise<TenantRecord> {
    if (typeof tenantId !== "string" || !tenantId.trim()) {
      throw new EditionPolicyError("A valid Tenant ID is required");
    }
    if (typeof name !== "string" || !name.trim() || name.trim().length > 120) {
      throw new EditionPolicyError("Tenant name must contain between 1 and 120 characters");
    }
    const normalizedId = tenantId.trim();
    const result = await this.tenants.updateOne(
      {
        _id: normalizedId,
        installationId: this.installationId,
        edition: this.profile.id
      },
      { $set: { name: name.trim(), updatedAt: new Date() } }
    );
    if (result.matchedCount !== 1) {
      throw new EditionPolicyError("Tenant does not belong to this Lite installation");
    }
    const tenant = await this.tenants.findOne({
      _id: normalizedId,
      installationId: this.installationId,
      edition: this.profile.id
    });
    if (!tenant) throw new Error("Renamed Tenant could not be reloaded");
    return tenant;
  }

  async activateTenant(tenantId: string): Promise<TenantRecord> {
    if (typeof tenantId !== "string" || !tenantId.trim()) {
      throw new EditionPolicyError("A valid Tenant ID is required");
    }
    const normalizedId = tenantId.trim();
    const now = new Date();
    const result = await this.tenants.updateOne(
      {
        _id: normalizedId,
        installationId: this.installationId,
        edition: this.profile.id,
        state: { $in: ["provisioning", "active"] }
      },
      { $set: { state: "active", updatedAt: now } }
    );
    if (result.matchedCount !== 1) {
      throw new EditionPolicyError("Tenant cannot be activated for this installation");
    }
    const tenant = await this.tenants.findOne({
      _id: normalizedId,
      installationId: this.installationId,
      edition: this.profile.id
    });
    if (!tenant) throw new Error("Activated Tenant could not be reloaded");
    return tenant;
  }

  async createTenant(command: TenantCreationCommand): Promise<TenantRecord> {
    if (!command || typeof command !== "object" || typeof command.name !== "string" ||
        !command.name.trim() || command.name.trim().length > 120) {
      throw new EditionPolicyError("Tenant name must contain between 1 and 120 characters");
    }

    if (this.profile.id === "lite" && command.authority !== "installation-bootstrap") {
      throw new EditionPolicyError("Lite Tenant creation is reserved for installation bootstrap");
    }
    if (this.profile.id === "cuore" && command.authority !== "platform-tenant-admin") {
      throw new EditionPolicyError("Cuore Tenant creation requires platform Tenant Authority");
    }

    // Early, useful rejection. The unique index below remains authoritative under races.
    const existing = await this.tenants.countDocuments({
      installationId: this.installationId,
      edition: this.profile.id
    });
    assertTenantCapacity(this.profile, existing);

    const now = new Date();
    const tenant: TenantRecord = {
      _id: randomUUID(),
      installationId: this.installationId,
      edition: this.profile.id,
      name: command.name.trim(),
      state: "provisioning",
      createdAt: now,
      updatedAt: now
    };

    try {
      await this.tenants.insertOne(tenant);
      return tenant;
    } catch (error) {
      if (this.profile.id === "lite" && error instanceof MongoServerError && error.code === 11000) {
        throw new TenantAlreadyExistsError();
      }
      throw error;
    }
  }
}
