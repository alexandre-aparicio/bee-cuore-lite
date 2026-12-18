import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Collection, Db } from "mongodb";
import { createExecutionContext, type ExecutionContext } from "../execution/execution-context.js";
import { MembershipNotFoundError, type MembershipAuthority } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";

export interface AuthenticatedPrincipal {
  readonly kind: "human" | "service" | "system";
  readonly id: string;
}

export interface SessionIssueCommand {
  /** Supplied only after the upstream authenticator has verified credentials. */
  readonly principal: AuthenticatedPrincipal;
  readonly scope: "platform" | "tenant";
  readonly tenantId?: string;
  readonly locationId?: string;
  readonly lifetimeSeconds?: number;
}

interface SessionRecord {
  readonly id: string;
  readonly tokenHash: string;
  readonly principal: AuthenticatedPrincipal;
  readonly scope: "platform" | "tenant";
  readonly tenantId?: string;
  readonly locationId?: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
  revokedAt: Date | null;
}

export interface IssuedSession {
  readonly token: string;
  readonly sessionId: string;
  readonly expiresAt: Date;
}

export class InvalidSessionError extends Error {
  readonly code = "INVALID_SESSION";

  constructor() {
    super("The session is invalid, expired or revoked");
    this.name = "InvalidSessionError";
  }
}

/**
 * Persists opaque bearer sessions. This authority does not authenticate
 * passwords/OAuth credentials; only a trusted authentication adapter may call
 * issue() after successful authentication.
 */
export class SessionAuthority {
  private readonly sessions: Collection<SessionRecord>;

  constructor(
    db: Db,
    private readonly installationId: string,
    private readonly memberships: MembershipAuthority,
    private readonly accounts: AccountAuthority,
    private readonly tenants: TenantAuthority
  ) {
    if (!installationId.trim()) throw new Error("A trusted installation ID is required");
    this.sessions = db.collection<SessionRecord>("core_sessions");
    this.accounts.setSessionRevoker(accountId => this.revokeForPrincipal({ kind: "human", id: accountId }));
  }

  async ensureIndexes(): Promise<void> {
    await Promise.all([
      this.sessions.createIndex(
        { tokenHash: 1 },
        { unique: true, name: "uq_core_session_token_hash" }
      ),
      this.sessions.createIndex(
        { "principal.id": 1, revokedAt: 1 },
        { name: "ix_core_session_principal_revocation" }
      ),
      this.sessions.createIndex(
        { tenantId: 1, scope: 1, revokedAt: 1 },
        { name: "ix_core_session_tenant_revocation" }
      ),
      this.sessions.createIndex(
        { expiresAt: 1 },
        { expireAfterSeconds: 0, name: "ttl_core_sessions_expiry" }
      )
    ]);
  }

  async issue(command: SessionIssueCommand): Promise<IssuedSession> {
    if (
      !command.principal ||
      typeof command.principal !== "object" ||
      typeof command.principal.id !== "string" ||
      !command.principal.id.trim() ||
      !["human", "service", "system"].includes(command.principal.kind)
    ) {
      throw new Error("An authenticated principal is required");
    }
    if (command.scope !== "platform" && command.scope !== "tenant") {
      throw new Error("Session scope is invalid");
    }
    const principal: AuthenticatedPrincipal = Object.freeze({
      kind: command.principal.kind,
      id: command.principal.id.trim()
    });
    if (command.tenantId !== undefined && (typeof command.tenantId !== "string" || !command.tenantId.trim())) {
      throw new Error("A valid Tenant ID is required");
    }
    if (command.locationId !== undefined && (typeof command.locationId !== "string" || !command.locationId.trim())) {
      throw new Error("A valid Location ID is required");
    }
    // Lite has no Platform Identity or PlatformMembership. Do not mint platform
    // sessions until a distinct platform authority exists (it is not part of Lite).
    if (command.scope === "platform") throw new InvalidSessionError();
    // No service/system tenant authenticator is installed in Lite yet. Until
    // one can prove tenant authorization, only human memberships may mint sessions.
    if (command.principal.kind !== "human") throw new InvalidSessionError();
    if (command.scope === "tenant" && !command.tenantId?.trim()) {
      throw new Error("Tenant sessions require an authorized Tenant");
    }
    // Lite has no Location Authority yet. A caller-supplied Location ID is
    // not proof of membership in that Location, so do not mint scoped sessions.
    if (command.locationId !== undefined) throw new InvalidSessionError();

    const lifetimeSeconds = command.lifetimeSeconds ?? 3600;
    if (!Number.isInteger(lifetimeSeconds) || lifetimeSeconds < 60 || lifetimeSeconds > 86400) {
      throw new Error("Session lifetime must be between 60 and 86400 seconds");
    }

    if (command.scope === "tenant" && command.tenantId) {
      const tenant = await this.tenants.getInstallationTenant();
      if (!tenant || tenant._id !== command.tenantId || tenant.state !== "active") {
        throw new InvalidSessionError();
      }
    }

    if (!(await this.accounts.isEnabled(command.principal.id))) {
      throw new InvalidSessionError();
    }
    if (command.scope === "tenant" && command.tenantId) {
      const authorizationContext = createExecutionContext({
        principal,
        installationId: this.installationId,
        scope: "tenant",
        tenantId: command.tenantId,
        correlationId: randomUUID()
      });
      try {
        await this.memberships.resolveCurrent(authorizationContext);
      } catch (error) {
        if (error instanceof MembershipNotFoundError) throw new InvalidSessionError();
        throw error;
      }
    }

    const token = randomBytes(32).toString("base64url");
    const now = new Date();
    const expiresAt = new Date(now.getTime() + lifetimeSeconds * 1000);
    const record: SessionRecord = {
      id: randomUUID(),
      tokenHash: createHash("sha256").update(token).digest("hex"),
      principal,
      scope: command.scope,
      ...(command.tenantId ? { tenantId: command.tenantId.trim() } : {}),
      ...(command.locationId ? { locationId: command.locationId.trim() } : {}),
      createdAt: now,
      expiresAt,
      revokedAt: null
    };
    await this.sessions.insertOne(record);
    // Close the race where an account is disabled after the pre-issue check
    // but before the new session is persisted.
    if (principal.kind === "human" && !(await this.accounts.isEnabled(principal.id))) {
      await this.revoke(token);
      throw new InvalidSessionError();
    }
    return Object.freeze({ token, sessionId: record.id, expiresAt });
  }

  async resolve(token: string, correlationId: string): Promise<ExecutionContext> {
    if (typeof token !== "string" || !token || token.length > 256) throw new InvalidSessionError();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const now = new Date();
    const session = await this.sessions.findOne({
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: now }
    });
    if (!session) throw new InvalidSessionError();
    // Reject and retire any legacy or manually persisted platform session.
    // Lite cannot resolve PlatformUserContext or PlatformMembership.
    if (
      session.scope !== "tenant" ||
      !session.principal ||
      typeof session.principal.id !== "string" ||
      !session.principal.id.trim() ||
      session.principal.kind !== "human" ||
      typeof session.tenantId !== "string" || !session.tenantId.trim() ||
      session.locationId !== undefined
    ) {
      // Retire legacy Location-scoped sessions too: Lite cannot validate their
      // Location membership until a Location Authority is implemented.
      await this.revoke(token);
      throw new InvalidSessionError();
    }

    const context = createExecutionContext({
      principal: session.principal,
      installationId: this.installationId,
      scope: session.scope,
      ...(session.tenantId ? { tenantId: session.tenantId } : {}),
      ...(session.locationId ? { locationId: session.locationId } : {}),
      correlationId
    });

    if (context.scope === "tenant") {
      const tenant = await this.tenants.getInstallationTenant();
      if (!tenant || tenant._id !== context.tenantId || tenant.state !== "active") {
        await this.revokeForTenant(context.tenantId!);
        throw new InvalidSessionError();
      }
    }

    if (!(await this.accounts.isEnabled(context.principal.id))) {
      await this.revokeForPrincipal(context.principal);
      throw new InvalidSessionError();
    }
    if (context.scope === "tenant") {
      try {
        await this.memberships.resolveCurrent(context);
      } catch (error) {
        if (error instanceof MembershipNotFoundError) {
          await this.revokeForPrincipalInTenant(context.principal.id, context.tenantId!);
          throw new InvalidSessionError();
        }
        throw error;
      }
    }
    return context;
  }

  async revoke(token: string): Promise<boolean> {
    if (!token || token.length > 256) return false;
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const result = await this.sessions.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount === 1;
  }

  async revokeForPrincipal(principal: AuthenticatedPrincipal): Promise<number> {
    if (!principal.id.trim()) return 0;
    const result = await this.sessions.updateMany(
      {
        "principal.kind": principal.kind,
        "principal.id": principal.id.trim(),
        revokedAt: null
      },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount;
  }

  async revokeForPrincipalInTenant(principalId: string, tenantId: string): Promise<number> {
    if (!principalId.trim() || !tenantId.trim()) return 0;
    const result = await this.sessions.updateMany(
      {
        "principal.kind": "human",
        "principal.id": principalId.trim(),
        scope: "tenant",
        tenantId: tenantId.trim(),
        revokedAt: null
      },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount;
  }

  async revokeForTenant(tenantId: string): Promise<number> {
    if (!tenantId.trim()) return 0;
    const result = await this.sessions.updateMany(
      { scope: "tenant", tenantId: tenantId.trim(), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    return result.modifiedCount;
  }
}
