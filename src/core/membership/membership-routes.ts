import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { MembershipAuthority, MembershipState } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { SessionAuthority } from "../session/session-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";
import {
  createMemberCursorReference, createMemberReference, invalidateMemberReference,
  resolveMemberCursorReference, resolveMemberReference
} from "./member-reference.js";

/** Tenant-local member administration. All identity and scope comes from the bearer session. */
export function registerMemberRoutes(
  app: FastifyInstance,
  memberships: MembershipAuthority,
  sessions: SessionAuthority,
  accounts: AccountAuthority,
  tenants: TenantAuthority
): void {
  const resolveContext = async (request: {
    headers: { authorization?: string; cookie?: string };
  }) => {
    const authorization = request.headers.authorization;
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof request.headers.cookie === "string"
      ? request.headers.cookie.split(";").map(part => part.trim())
        .find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    const token = bearer || cookie;
    if (!token || token.length > 256 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    try {
      return await sessions.resolve(token, randomUUID());
    } catch {
      return null;
    }
  };

  const isSameOriginCookieMutation = (request: {
    headers: { authorization?: string; cookie?: string; origin?: string; referer?: string; host?: string };
    protocol: string;
  }): boolean => {
    const authorization = request.headers.authorization;
    if (typeof authorization === "string" && authorization.startsWith("Bearer ")) return true;
    const cookie = request.headers.cookie;
    const hasSessionCookie = typeof cookie === "string" &&
      cookie.split(";").some(part => part.trim().startsWith("bee_lite_session="));
    if (!hasSessionCookie) return true;
    const host = request.headers.host;
    const source = request.headers.origin ?? request.headers.referer;
    if (typeof host !== "string" || !host.trim() ||
        typeof source !== "string" || !source.trim() || source === "null") return false;
    try {
      return new URL(source).origin === `${request.protocol}://${host}`;
    } catch {
      return false;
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
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const context = await resolveContext(request);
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
    reply.header("Cache-Control", "no-store");
    const context = await resolveContext(request);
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
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const context = await resolveContext(request);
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
    reply.header("Cache-Control", "no-store");
    const context = await resolveContext(request);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    try {
      const rawCursor = request.query.cursor
        ? resolveMemberCursorReference(context, request.query.cursor)
        : undefined;
      if (request.query.cursor && !rawCursor) {
        return reply.code(400).send({ error: "Invalid member-list cursor" });
      }
      const page = await memberships.listPageForCurrentTenant(context, {
        limit: request.query.limit ?? 50,
        cursor: rawCursor ?? undefined
      });
      const accountsById = new Map(
        (await accounts.findManyByIds(page.items.map(item => item.userId)))
          .map(account => [account._id, {
            email: account.email,
            displayName: account.displayName,
            status: account.status
          }])
      );
      return reply.send({
        items: page.items.map(membership => {
          const account = accountsById.get(membership.userId) ?? null;
          return {
            id: createMemberReference(context, membership.userId),
            role: membership.role,
            status: membership.status,
            createdAt: membership.createdAt,
            account: account ? {
              email: account.email,
              displayName: account.displayName,
              status: account.status
            } : null
          };
        }),
        nextCursor: page.nextCursor ? createMemberCursorReference(context, page.nextCursor) : null
      });
    } catch (error) {
      if (error instanceof Error && error.name === "MembershipCursorError") {
        return reply.code(400).send({ error: "Invalid member-list cursor" });
      }
      return reply.code(403).send({ error: "Insufficient permission to list Tenant members" });
    }
  });

  app.patch<{ Params: { memberMask: string }; Body: { role: string } }>("/tenant/members/:memberMask/role", {
    schema: {
      params: {
        type: "object", required: ["memberMask"], additionalProperties: false,
        properties: { memberMask: { type: "string", minLength: 36, maxLength: 36, pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$" } }
      },
      body: {
        type: "object", required: ["role"], additionalProperties: false,
        properties: { role: { type: "string", enum: ["admin", "manager", "member", "guest"] } }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const context = await resolveContext(request);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    const targetUserId = resolveMemberReference(context, request.params.memberMask);
    if (!targetUserId) return reply.code(404).send({ error: "Member reference is invalid or expired" });
    try {
      const member = await memberships.updateMemberRole(
        context, targetUserId, request.body.role as "admin" | "manager" | "member" | "guest"
      );
      invalidateMemberReference(request.params.memberMask);
      return reply.send({ updated: true, role: member.role, status: member.status });
    } catch {
      return reply.code(403).send({ error: "Member role change was not authorized or could not be applied" });
    }
  });

  app.patch<{ Params: { memberMask: string }; Body: { status: MembershipState } }>("/tenant/members/:memberMask/status", {
    schema: {
      params: {
        type: "object", required: ["memberMask"], additionalProperties: false,
        properties: { memberMask: { type: "string", minLength: 36, maxLength: 36, pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$" } }
      },
      body: {
        type: "object", required: ["status"], additionalProperties: false,
        properties: { status: { type: "string", enum: ["active", "suspended", "revoked"] } }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const context = await resolveContext(request);
    if (!context) return reply.code(401).send({ error: "Authentication required" });
    const targetUserId = resolveMemberReference(context, request.params.memberMask);
    if (!targetUserId) return reply.code(404).send({ error: "Member reference is invalid or expired" });
    try {
      const member = await memberships.setMemberStatus(context, targetUserId, request.body.status);
      if (request.body.status !== "active" && context.tenantId) {
        await sessions.revokeForPrincipalInTenant(targetUserId, context.tenantId);
      }
      invalidateMemberReference(request.params.memberMask);
      return reply.send({ updated: true, role: member.role, status: member.status });
    } catch {
      return reply.code(403).send({ error: "Member status change was not authorized or could not be applied" });
    }
  });
}
