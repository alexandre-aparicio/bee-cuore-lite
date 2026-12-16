import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { MembershipAuthority, MembershipState } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { SessionAuthority } from "../session/session-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";

/** Tenant-local member administration. All identity and scope comes from the bearer session. */
export function registerMemberRoutes(
  app: FastifyInstance,
  memberships: MembershipAuthority,
  sessions: SessionAuthority,
  accounts: AccountAuthority,
  tenants: TenantAuthority
): void {
  const resolveContext = async (authorization: string | undefined) => {
    if (typeof authorization !== "string" || !authorization.startsWith("Bearer ")) return null;
    const token = authorization.slice(7).trim();
    if (!token || token.length > 256) return null;
    try {
      return await sessions.resolve(token, randomUUID());
    } catch {
      return null;
    }
  };

  app.patch<{ Body: { displayName: string } }>("/account/profile", {
    schema: {
      body: {
        type: "object",
        required: ["displayName"],
        additionalProperties: false,
        properties: { displayName: { type: "string", minLength: 1, maxLength: 120 } }
      }
    }
  }, async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context || context.principal.kind !== "human") {
      return reply.code(401).send({ error: "Authentication required" });
    }
    try {
      const account = await accounts.updateDisplayName(
        context.principal.id,
        request.body.displayName
      );
      return reply.send({
        account: {
          id: account._id,
          email: account.email,
          displayName: account.displayName,
          status: account.status
        }
      });
    } catch {
      return reply.code(400).send({ error: "Account profile could not be updated" });
    }
  });

  app.get("/tenant/profile", async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context || context.scope !== "tenant" || !context.tenantId) {
      return reply.code(401).send({ error: "Authentication required" });
    }
    try {
      const membership = await memberships.resolveCurrent(context);
      const tenant = await tenants.getInstallationTenant();
      if (!tenant || tenant._id !== context.tenantId) {
        return reply.code(404).send({ error: "Tenant not found" });
      }
      return reply.send({
        tenant: {
          id: tenant._id,
          name: tenant.name,
          state: tenant.state,
          role: membership.role
        }
      });
    } catch {
      return reply.code(403).send({ error: "Tenant access is not authorized" });
    }
  });

  app.patch<{ Body: { name: string } }>("/tenant/profile", {
    schema: {
      body: {
        type: "object",
        required: ["name"],
        additionalProperties: false,
        properties: { name: { type: "string", minLength: 1, maxLength: 120 } }
      }
    }
  }, async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context || context.scope !== "tenant" || !context.tenantId) {
      return reply.code(401).send({ error: "Authentication required" });
    }
    try {
      const membership = await memberships.resolveCurrent(context);
      if (membership.role !== "owner") {
        return reply.code(403).send({ error: "Only the Tenant Owner can rename this Tenant" });
      }
      const tenant = await tenants.renameTenant(context.tenantId, request.body.name);
      return reply.send({
        tenant: { id: tenant._id, name: tenant.name, state: tenant.state }
      });
    } catch {
      return reply.code(400).send({ error: "Tenant profile could not be updated" });
    }
  });

  app.get<{ Querystring: { limit?: number; cursor?: string } }>("/tenant/members", {
    schema: {
      querystring: {
        type: "object", additionalProperties: false,
        properties: {
          limit: { type: "integer", minimum: 1, maximum: 100 },
          cursor: { type: "string", minLength: 1, maxLength: 512 }
        }
      }
    }
  }, async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    try {
      const page = await memberships.listPageForCurrentTenant(context, {
        limit: request.query.limit ?? 50,
        cursor: request.query.cursor
      });
      const accountsById = new Map(
        (await accounts.findManyByIds(page.items.map(item => item.userId)))
          .map(account => [account._id, {
            id: account._id,
            email: account.email,
            displayName: account.displayName,
            status: account.status
          }])
      );
      return reply.send({
        items: page.items.map(membership => ({
          membership,
          account: accountsById.get(membership.userId) ?? null
        })),
        nextCursor: page.nextCursor
      });
    } catch (error) {
      if (error instanceof Error && error.name === "MembershipCursorError") {
        return reply.code(400).send({ error: "Invalid member-list cursor" });
      }
      return reply.code(403).send({ error: "Insufficient permission to list Tenant members" });
    }
  });

  app.patch<{ Params: { userId: string }; Body: { role: string } }>("/tenant/members/:userId/role", {
    schema: {
      params: {
        type: "object", required: ["userId"], additionalProperties: false,
        properties: { userId: { type: "string", minLength: 1, maxLength: 128 } }
      },
      body: {
        type: "object", required: ["role"], additionalProperties: false,
        properties: { role: { type: "string", enum: ["admin", "member", "guest"] } }
      }
    }
  }, async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    try {
      const member = await memberships.updateMemberRole(
        context, request.params.userId, request.body.role as "admin" | "member" | "guest"
      );
      return reply.send({ member });
    } catch {
      return reply.code(403).send({ error: "Member role change was not authorized or could not be applied" });
    }
  });

  app.patch<{ Params: { userId: string }; Body: { status: MembershipState } }>("/tenant/members/:userId/status", {
    schema: {
      params: {
        type: "object", required: ["userId"], additionalProperties: false,
        properties: { userId: { type: "string", minLength: 1, maxLength: 128 } }
      },
      body: {
        type: "object", required: ["status"], additionalProperties: false,
        properties: { status: { type: "string", enum: ["active", "suspended", "revoked"] } }
      }
    }
  }, async (request, reply) => {
    const context = await resolveContext(request.headers.authorization);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    try {
      const member = await memberships.setMemberStatus(context, request.params.userId, request.body.status);
      return reply.send({ member });
    } catch {
      return reply.code(403).send({ error: "Member status change was not authorized or could not be applied" });
    }
  });
}
