import { randomUUID } from "node:crypto";
import { MongoServerError, type Collection, type Db } from "mongodb";
import type { ExecutionContext } from "../execution/execution-context.js";

export type MembershipRole = "owner" | "admin" | "manager" | "member" | "guest" | "custom";
export type MembershipState = "active" | "suspended" | "revoked";

export interface MembershipRecord {
  readonly id: string;
  readonly userId: string;
  readonly tenantId: string;
  readonly role: MembershipRole;
  readonly customRoleId?: string;
  readonly restrictionRoleIds: readonly string[];
  readonly status: MembershipState;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}


export class MembershipCursorError extends Error {
  readonly code = "MEMBERSHIP_CURSOR_INVALID";
  constructor() {
    super("The member-list cursor is invalid");
    this.name = "MembershipCursorError";
  }
}

export class MembershipNotFoundError extends Error {
  readonly code = "MEMBERSHIP_NOT_FOUND";

  constructor() {
    super("The authenticated principal has no active membership in this Tenant");
    this.name = "MembershipNotFoundError";
  }
}

/**
 * Owns account-to-Tenant membership reads and invariants.
 * Organization/Party memberships are a separate domain and are not stored here.
 */
export class MembershipAuthority {
  private readonly memberships: Collection<MembershipRecord>;

  constructor(db: Db, private readonly installationId: string) {
    if (!installationId.trim()) throw new Error("A trusted installation ID is required");
    this.memberships = db.collection<MembershipRecord>("memberships");
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.memberships.createIndex(
        { userId: 1, tenantId: 1 },
        { unique: true, name: "uq_membership_account_tenant" }
      ),
      this.memberships.createIndex(
        { tenantId: 1, status: 1, userId: 1 },
        { name: "ix_membership_tenant_status_account" }
      ),
      this.memberships.createIndex(
        { tenantId: 1, createdAt: 1, id: 1 },
        { name: "ix_membership_tenant_created_id" }
      ),
      this.memberships.createIndex(
        { tenantId: 1 },
        {
          unique: true,
          name: "uq_lite_membership_single_owner_per_tenant",
          partialFilterExpression: { role: "owner" }
        }
      )
    ]);
  }

  async ensureInitialOwner(userId: string, tenantId: string): Promise<MembershipRecord> {
    if (
      typeof userId !== "string" || !userId.trim() ||
      typeof tenantId !== "string" || !tenantId.trim()
    ) {
      throw new Error("Initial Owner membership requires a valid account and Tenant");
    }
    const normalizedUserId = userId.trim();
    const normalizedTenantId = tenantId.trim();
    const now = new Date();
    try {
      await this.memberships.updateOne(
        { userId: normalizedUserId, tenantId: normalizedTenantId },
        {
          $setOnInsert: {
            id: randomUUID(),
            userId: normalizedUserId,
            tenantId: normalizedTenantId,
            role: "owner",
            restrictionRoleIds: [],
            status: "active",
            createdAt: now,
            updatedAt: now
          }
        },
        { upsert: true }
      );
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        const concurrentOwner = await this.memberships.findOne({
          userId: normalizedUserId,
          tenantId: normalizedTenantId
        });
        if (concurrentOwner?.role === "owner" && concurrentOwner.status === "active") {
          return concurrentOwner;
        }
        throw new Error("The Tenant already has a different initial Owner");
      }
      throw error;
    }
    const membership = await this.memberships.findOne({
      userId: normalizedUserId,
      tenantId: normalizedTenantId
    });
    if (!membership || membership.role !== "owner" || membership.status !== "active") {
      throw new Error("Existing membership conflicts with initial Owner bootstrap");
    }
    return membership;
  }

  async findActiveOwner(tenantId: string): Promise<MembershipRecord | null> {
    if (typeof tenantId !== "string" || !tenantId.trim()) {
      throw new Error("A valid Tenant ID is required");
    }
    return this.memberships.findOne({
      tenantId: tenantId.trim(),
      role: "owner",
      status: "active"
    });
  }

  async resolveCurrent(context: ExecutionContext): Promise<MembershipRecord> {
    if (context.installationId !== this.installationId) {
      throw new Error("Execution context belongs to a different installation");
    }
    if (context.scope !== "tenant" || !context.tenantId) {
      throw new Error("An authorized Tenant execution context is required");
    }
    if (context.principal.kind !== "human") {
      throw new MembershipNotFoundError();
    }

    const membership = await this.memberships.findOne({
      userId: context.principal.id,
      tenantId: context.tenantId,
      status: "active"
    });
    if (!membership) throw new MembershipNotFoundError();
    return membership;
  }


  /**
   * Returns a bounded tenant-local membership view for administrative screens.
   * Account details remain owned by the account authority.
   */
  async listForCurrentTenant(context: ExecutionContext): Promise<MembershipRecord[]> {
    const actor = await this.resolveCurrent(context);
    if (actor.role !== "owner" && actor.role !== "admin") {
      throw new Error("Only the Tenant Owner or an authorized Admin can list members");
    }
    return this.memberships.find({ tenantId: context.tenantId! })
      .sort({ createdAt: 1, id: 1 })
      .limit(200)
      .toArray();
  }


  /** Stable keyset pagination keeps large Tenant member lists bounded. */
  async listPageForCurrentTenant(
    context: ExecutionContext,
    options: { limit: number; cursor?: string }
  ): Promise<{ items: MembershipRecord[]; nextCursor: string | null }> {
    const actor = await this.resolveCurrent(context);
    if (actor.role !== "owner" && actor.role !== "admin") {
      throw new Error("Only the Tenant Owner or an authorized Admin can list members");
    }
    const limit = Number.isInteger(options.limit) ? Math.min(100, Math.max(1, options.limit)) : 50;
    let after: { createdAt: Date; id: string } | null = null;
    if (options.cursor) {
      try {
        const decoded = Buffer.from(options.cursor, "base64url").toString("utf8");
        const value = JSON.parse(decoded) as { createdAt?: unknown; id?: unknown; tenantId?: unknown };
        const createdAt = typeof value.createdAt === "string" ? new Date(value.createdAt) : new Date(NaN);
        if (!value || value.tenantId !== context.tenantId || typeof value.id !== "string" || !value.id.trim() ||
            value.id.length > 128 || !Number.isFinite(createdAt.getTime()) ||
            createdAt.toISOString() !== value.createdAt) throw new Error("Invalid cursor");
        after = { createdAt, id: value.id };
      } catch {
        throw new MembershipCursorError();
      }
    }
    const filter = after
      ? {
          tenantId: context.tenantId!,
          $or: [
            { createdAt: { $gt: after.createdAt } },
            { createdAt: after.createdAt, id: { $gt: after.id } }
          ]
        }
      : { tenantId: context.tenantId! };
    const rows = await this.memberships.find(filter).sort({ createdAt: 1, id: 1 }).limit(limit + 1).toArray();
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const last = items[items.length - 1];
    const nextCursor = hasMore && last
      ? Buffer.from(JSON.stringify({ tenantId: context.tenantId, createdAt: last.createdAt.toISOString(), id: last.id }), "utf8").toString("base64url")
      : null;
    return { items, nextCursor };
  }

  /**
   * Changes a non-Owner membership. Owner assignment is deliberately excluded:
   * it requires a dedicated, auditable ownership-transfer workflow.
   */
  async updateMemberRole(
    context: ExecutionContext,
    targetUserId: string,
    role: "admin" | "manager" | "member" | "guest"
  ): Promise<MembershipRecord> {
    const actor = await this.resolveCurrent(context);
    if (actor.role !== "owner" && actor.role !== "admin") {
      throw new Error("Only the Tenant Owner or an authorized Admin can change member roles");
    }
    if (typeof targetUserId !== "string" || !targetUserId.trim()) {
      throw new Error("A valid target account ID is required");
    }
    const allowedRoles = ["admin", "manager", "member", "guest"] as const;
    if (!allowedRoles.includes(role)) {
      throw new Error("The requested role is not assignable in this edition");
    }
    const targetId = targetUserId.trim();
    if (targetId === actor.userId) {
      throw new Error("Administrators cannot change their own membership role");
    }
    const target = await this.memberships.findOne({
      userId: targetId,
      tenantId: context.tenantId!
    });
    if (!target || target.role === "owner") {
      throw new Error("Target membership does not exist or is protected");
    }
    if (actor.role === "admin" &&
        (!["manager", "member", "guest"].includes(target.role as never) ||
         !["manager", "member", "guest"].includes(role as never))) {
      throw new Error("Admins may manage only non-administrative member roles");
    }
    const targetRoleFilter = actor.role === "admin"
      ? { $in: ["manager", "member", "guest"] }
      : { $ne: "owner" };
    const result = await this.memberships.updateOne(
      {
        userId: targetId,
        tenantId: context.tenantId!,
        role: targetRoleFilter
      },
      {
        $set: { role, updatedAt: new Date() },
        $unset: { customRoleId: "" }
      }
    );
    if (result.matchedCount !== 1) {
      throw new Error("Membership no longer matches the requested change; reload and retry");
    }
    const updated = await this.memberships.findOne({
      userId: targetId,
      tenantId: context.tenantId!
    });
    if (!updated) throw new Error("Updated membership could not be reloaded");
    return updated;
  }

  /**
   * Suspends, reactivates or revokes a non-Owner membership. The Owner cannot
   * be removed through this operation; transfer is a separate workflow.
   */
  async setMemberStatus(
    context: ExecutionContext,
    targetUserId: string,
    status: MembershipState
  ): Promise<MembershipRecord> {
    const actor = await this.resolveCurrent(context);
    if (actor.role !== "owner" && actor.role !== "admin") {
      throw new Error("Only the Tenant Owner or an authorized Admin can manage members");
    }
    if (typeof targetUserId !== "string" || !targetUserId.trim()) {
      throw new Error("A valid target account ID is required");
    }
    if (status !== "active" && status !== "suspended" && status !== "revoked") {
      throw new Error("Membership status is invalid");
    }
    const targetId = targetUserId.trim();
    if (targetId === actor.userId) {
      throw new Error("Administrators cannot suspend or revoke their own membership");
    }
    const target = await this.memberships.findOne({
      userId: targetId,
      tenantId: context.tenantId!
    });
    if (!target || target.role === "owner") {
      throw new Error("Target membership does not exist or is protected");
    }
    if (actor.role === "admin" && !["manager", "member", "guest"].includes(target.role as never)) {
      throw new Error("Admins may manage only non-administrative member memberships");
    }
    const targetRoleFilter = actor.role === "admin"
      ? { $in: ["manager", "member", "guest"] }
      : { $ne: "owner" };
    const result = await this.memberships.updateOne(
      {
        userId: targetId,
        tenantId: context.tenantId!,
        role: targetRoleFilter
      },
      { $set: { status, updatedAt: new Date() } }
    );
    if (result.matchedCount !== 1) {
      throw new Error("Membership no longer matches the requested change; reload and retry");
    }
    const updated = await this.memberships.findOne({
      userId: targetId,
      tenantId: context.tenantId!
    });
    if (!updated) throw new Error("Updated membership could not be reloaded");
    return updated;
  }

  async isActive(context: ExecutionContext): Promise<boolean> {
    try {
      await this.resolveCurrent(context);
      return true;
    } catch (error) {
      if (error instanceof MembershipNotFoundError) return false;
      throw error;
    }
  }
}
