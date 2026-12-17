import type { FastifyInstance } from "fastify";
import { MembershipNotFoundError } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { CredentialAuthority } from "./credential-authority.js";
import { InvalidSessionError, type IssuedSession, type SessionAuthority } from "../session/session-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";

const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;
const failures = new Map<string, { count: number; expiresAt: number }>();

interface LoginBody {
  readonly email: string;
  readonly password: string;
}

function hasSameOriginSource(request: {
  readonly headers: { readonly origin?: string; readonly referer?: string; readonly host?: string };
  readonly protocol: string;
}): boolean {
  const host = request.headers.host;
  if (typeof host !== "string" || !host.trim()) return false;
  const targetOrigin = `${request.protocol}://${host}`;
  const source = request.headers.origin ?? request.headers.referer;
  if (typeof source !== "string" || !source.trim() || source === "null") return false;
  try {
    return new URL(source).origin === targetOrigin;
  } catch {
    return false;
  }
}

export function registerAuthenticationRoutes(
  app: FastifyInstance,
  accounts: AccountAuthority,
  credentials: CredentialAuthority,
  sessions: SessionAuthority,
  tenants: TenantAuthority
): void {
  app.post("/auth/logout", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const authorization = request.headers.authorization;
    const hasBearer = typeof authorization === "string" && authorization.startsWith("Bearer ");
    const hasSessionCookie = typeof request.headers.cookie === "string" && request.headers.cookie.split(";").some(part => part.trim().startsWith("bee_lite_session="));
    if (!hasBearer && hasSessionCookie && !hasSameOriginSource(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof request.headers.cookie === "string"
      ? request.headers.cookie.split(";").map(part => part.trim())
        .find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    const token = bearer || cookie;
    if (token && token.length <= 256 && /^[A-Za-z0-9_-]+$/.test(token)) await sessions.revoke(token);
    reply.header("Set-Cookie", "bee_lite_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" +
      (request.protocol === "https" ? "; Secure" : ""));
    return reply.code(204).send();
  });

  app.post<{ Body: LoginBody }>("/auth/login", {
    schema: {
      body: {
        type: "object",
        additionalProperties: false,
        required: ["email", "password"],
        properties: {
          email: { type: "string", minLength: 3, maxLength: 254 },
          password: { type: "string", minLength: 1, maxLength: 1024 }
        }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!hasSameOriginSource(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const now = Date.now();
    for (const [key, value] of failures) {
      if (value.expiresAt <= now) failures.delete(key);
    }

    const key = request.ip;
    const attempt = failures.get(key);
    if (attempt && attempt.count >= MAX_FAILURES && attempt.expiresAt > now) {
      return reply.code(429).send({ error: "Too many login attempts. Try again later." });
    }

    const account = await accounts.findEnabledByEmail(request.body.email);
    const passwordValid = await credentials.verifyPassword(account?._id ?? null, request.body.password);
    if (!account || !passwordValid) {
      const current = failures.get(key);
      failures.set(key, {
        count: (current?.count ?? 0) + 1,
        expiresAt: current?.expiresAt && current.expiresAt > now
          ? current.expiresAt
          : now + FAILURE_WINDOW_MS
      });
      return reply.code(401).send({ error: "Invalid email or password" });
    }

    const tenant = await tenants.getInstallationTenant();
    if (!tenant || tenant.state !== "active") {
      return reply.code(503).send({ error: "Lite installation is not ready" });
    }

    let session: IssuedSession;
    try {
      session = await sessions.issue({
        principal: { kind: "human", id: account._id },
        scope: "tenant",
        tenantId: tenant._id
      });
    } catch (error) {
      if (error instanceof MembershipNotFoundError) {
        return reply.code(403).send({ error: "Account has no active access to this Tenant" });
      }
      if (error instanceof InvalidSessionError) {
        return reply.code(401).send({ error: "Invalid email or password" });
      }
      throw error;
    }
    failures.delete(key);
    const cookieMaxAge = Math.max(0, Math.floor((session.expiresAt.getTime() - Date.now()) / 1000));
    reply.header("Set-Cookie", [
      `bee_lite_session=${session.token}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${cookieMaxAge}`,
      ...(request.protocol === "https" ? ["Secure"] : [])
    ].join("; "));
    return reply.send({
      accessToken: session.token,
      tokenType: "Bearer",
      sessionId: session.sessionId,
      expiresAt: session.expiresAt
    });
  });
}
