import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { MembershipNotFoundError, type MembershipAuthority } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { CredentialAuthority } from "./credential-authority.js";
import type { LoginRateLimitAuthority } from "./login-rate-limit-authority.js";
import { InvalidSessionError, type IssuedSession, type SessionAuthority } from "../session/session-authority.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";
import type { ExecutionContext } from "../execution/execution-context.js";

const MAX_FAILURES = 10;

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
  tenants: TenantAuthority,
  memberships: MembershipAuthority,
  loginRateLimits: LoginRateLimitAuthority
): void {

  app.get("/auth/session", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const authorization = request.headers.authorization;
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof request.headers.cookie === "string"
      ? request.headers.cookie.split(";").map(part => part.trim())
        .find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    const token = bearer || cookie;
    if (!token || token.length > 256 || !/^[A-Za-z0-9_-]+$/.test(token)) {
      return reply.send({ authenticated: false });
    }

    let context: ExecutionContext;
    try {
      context = await sessions.resolve(token, randomUUID());
    } catch (error) {
      if (error instanceof InvalidSessionError || error instanceof MembershipNotFoundError) {
        return reply.send({ authenticated: false });
      }
      throw error;
    }
    if (context.scope !== "tenant" || context.principal.kind !== "human" || !context.tenantId) {
      return reply.send({ authenticated: false });
    }

    const [account, tenant] = await Promise.all([
      accounts.findManyByIds([context.principal.id]),
      tenants.getInstallationTenant()
    ]);
    const activeAccount = account.find(item => item._id === context.principal.id && item.status === "active");
    if (!activeAccount || !tenant || tenant._id !== context.tenantId || tenant.state !== "active") {
      return reply.send({ authenticated: false });
    }
    let membership: Awaited<ReturnType<MembershipAuthority["resolveCurrent"]>>;
    try {
      membership = await memberships.resolveCurrent(context);
    } catch (error) {
      if (error instanceof MembershipNotFoundError) return reply.send({ authenticated: false });
      throw error;
    }
    return reply.send({
      authenticated: true,
      account: {
        id: activeAccount._id,
        email: activeAccount.email,
        displayName: activeAccount.displayName
      },
      tenant: {
        id: tenant._id,
        name: tenant.name
      },
      membership: {
        role: membership.role,
        status: membership.status
      }
    });
  });


  app.post<{ Body: { currentPassword: string; newPassword: string } }>("/auth/password", {
    schema: {
      body: {
        type: "object",
        additionalProperties: false,
        required: ["currentPassword", "newPassword"],
        properties: {
          currentPassword: { type: "string", minLength: 1, maxLength: 1024 },
          newPassword: { type: "string", minLength: 12, maxLength: 1024 }
        }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const authorization = request.headers.authorization;
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof request.headers.cookie === "string"
      ? request.headers.cookie.split(";").map(part => part.trim())
        .find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    if (!bearer && cookie && !hasSameOriginSource(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const token = bearer || cookie;
    if (!token || token.length > 256 || !/^[A-Za-z0-9_-]+$/.test(token)) {
      return reply.code(401).send({ error: "Authentication required" });
    }
    let context: ExecutionContext;
    try {
      context = await sessions.resolve(token, randomUUID());
    } catch (error) {
      if (error instanceof InvalidSessionError || error instanceof MembershipNotFoundError) {
        return reply.code(401).send({ error: "Authentication required" });
      }
      throw error;
    }
    if (context.principal.kind !== "human" || context.scope !== "tenant") {
      return reply.code(403).send({ error: "Password change is not available for this principal" });
    }
    const passwordAttempt = await loginRateLimits.recordAttempt(request.ip, "password");
    if (passwordAttempt.count > MAX_FAILURES) {
      return reply.code(429).send({ error: "Too many password attempts. Try again later." });
    }
    try {
      await credentials.setPassword(context.principal.id, request.body.currentPassword, request.body.newPassword);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message === "Current password is invalid") {
        return reply.code(400).send({ error: "Current password is invalid" });
      }
      if (message === "New password must contain between 12 and 1024 characters" ||
          message === "New password must differ from the current password") {
        return reply.code(400).send({ error: message });
      }
      if (message.includes("changed concurrently")) {
        return reply.code(409).send({ error: "Credential changed concurrently; authenticate again and retry" });
      }
      throw error;
    }
    await loginRateLimits.clear(request.ip, "password");
    await sessions.revokeForPrincipal(context.principal);
    if (cookie) {
      reply.header("Set-Cookie", "bee_lite_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" +
        (request.protocol === "https" ? "; Secure" : ""));
    }
    return reply.code(204).send();
  });


  app.post("/auth/logout-all", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const authorization = request.headers.authorization;
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof request.headers.cookie === "string"
      ? request.headers.cookie.split(";").map(part => part.trim())
        .find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    if (!bearer && cookie && !hasSameOriginSource(request)) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const token = bearer || cookie;
    if (!token || token.length > 256 || !/^[A-Za-z0-9_-]+$/.test(token)) {
      return reply.code(401).send({ error: "Authentication required" });
    }
    let context: ExecutionContext;
    try {
      context = await sessions.resolve(token, randomUUID());
    } catch (error) {
      if (error instanceof InvalidSessionError || error instanceof MembershipNotFoundError) {
        return reply.code(401).send({ error: "Authentication required" });
      }
      throw error;
    }
    if (context.principal.kind !== "human") {
      return reply.code(403).send({ error: "Session revocation is not available for this principal" });
    }
    await sessions.revokeForPrincipal(context.principal);
    reply.header("Set-Cookie", "bee_lite_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" +
      (request.protocol === "https" ? "; Secure" : ""));
    return reply.code(204).send();
  });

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
    const bearerTransport = request.headers["x-bee-session-transport"] === "bearer";
    const hasOriginHeader = typeof request.headers.origin === "string" ||
      typeof request.headers.referer === "string";
    if ((!bearerTransport && !hasSameOriginSource(request)) ||
        (bearerTransport && hasOriginHeader && !hasSameOriginSource(request))) {
      return reply.code(403).send({ error: "Same-origin request required" });
    }
    const attempt = await loginRateLimits.recordAttempt(request.ip);
    if (attempt.count > MAX_FAILURES) {
      return reply.code(429).send({ error: "Too many login attempts. Try again later." });
    }

    const account = await accounts.findEnabledByEmail(request.body.email);
    const passwordValid = await credentials.verifyPassword(account?._id ?? null, request.body.password);
    if (!account || !passwordValid) {
      return reply.code(401).send({ error: "Invalid email or password" });
    }
    await loginRateLimits.clear(request.ip);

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
    const sessionResponse = {
      sessionId: session.sessionId,
      expiresAt: session.expiresAt,
      ...(request.headers["x-bee-session-transport"] === "bearer"
        ? { accessToken: session.token, tokenType: "Bearer" }
        : {})
    };
    return reply.send(sessionResponse);
  });
}
