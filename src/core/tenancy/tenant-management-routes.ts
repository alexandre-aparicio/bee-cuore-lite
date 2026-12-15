import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { MembershipNotFoundError, type MembershipAuthority } from "../membership/membership-authority.js";
import { InvalidSessionError, type SessionAuthority } from "../session/session-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";

interface RenameTenantBody {
  readonly name: string;
}

export function registerTenantManagementRoutes(
  app: FastifyInstance,
  sessions: SessionAuthority,
  memberships: MembershipAuthority,
  tenants: TenantAuthority
): void {
  app.patch<{ Body: RenameTenantBody }>("/tenant/profile", {
    schema: {
      body: {
        type: "object",
        additionalProperties: false,
        required: ["name"],
        properties: { name: { type: "string", minLength: 1, maxLength: 100 } }
      }
    }
  }, async (request, reply) => {
    const authorization = request.headers.authorization ?? "";
    const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
    if (!match) {
      return reply.code(401).send({ error: "Authentication required" });
    }

    try {
      const context = await sessions.resolve(match[1], request.id || randomUUID());
      const membership = await memberships.resolveCurrent(context);
      if (membership.role !== "owner") {
        return reply.code(403).send({ error: "Only the Tenant Owner can change its name" });
      }
      const tenant = await tenants.renameInstallationTenant(context, request.body.name);
      return reply.send({
        tenant: { id: tenant._id, name: tenant.name, state: tenant.state, updatedAt: tenant.updatedAt }
      });
    } catch (error) {
      if (error instanceof InvalidSessionError) {
        return reply.code(401).send({ error: "Invalid or expired session" });
      }
      if (error instanceof MembershipNotFoundError) {
        return reply.code(403).send({ error: "An active Tenant membership is required" });
      }
      throw error;
    }
  });
}
