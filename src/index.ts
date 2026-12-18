import Fastify from "fastify";
import { loadRuntimeConfig } from "./core/config/runtime-config.js";
import { getEditionProfile } from "./core/edition/edition-profile.js";
import { InstallationAuthority } from "./core/installation/installation-authority.js";
import { BootstrapCoordinator } from "./core/installation/bootstrap-coordinator.js";
import { TenantAuthority } from "./core/tenancy/tenant-authority.js";
import { MembershipAuthority } from "./core/membership/membership-authority.js";
import { registerMemberRoutes } from "./core/membership/membership-routes.js";
import { SessionAuthority } from "./core/session/session-authority.js";
import { AccountAuthority } from "./core/identity/account-authority.js";
import { CredentialAuthority } from "./core/authentication/credential-authority.js";
import { LoginRateLimitAuthority } from "./core/authentication/login-rate-limit-authority.js";
import {
  ensureLiteOwnerBootstrap,
  LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS
} from "./core/installation/lite-owner-bootstrap.js";
import { registerAuthenticationRoutes } from "./core/authentication/authentication-routes.js";
import { connectMongo } from "./core/persistence/mongo-connection.js";
import { registerHealthRoutes } from "./core/health/health-routes.js";
import { createBuiltinTemplateRegistry, BUILTIN_TEMPLATE_MANIFESTS } from "./template-runtime/registry/builtin-template-manifests.js";
import { LiteTemplatePackageAuthority } from "./template-runtime/registry/template-package-authority.js";
import { registerTemplateRoutes } from "./template-runtime/http/template-routes.js";
import { TenantTemplateAuthority } from "./template-runtime/registry/tenant-template-authority.js";
import { LitePublicSiteAuthority } from "./template-runtime/registry/public-site-authority.js";

async function start(): Promise<void> {
  const config = loadRuntimeConfig(process.env);
  const database = await connectMongo(config.mongoUri, config.mongoDatabase);
  const app = Fastify({
    logger: { level: config.logLevel },
    // Forwarded protocol/host/client IP are trusted only from explicitly
    // configured reverse-proxy addresses. Direct deployments trust none.
    trustProxy: config.trustedProxies.length > 0 ? [...config.trustedProxies] : false
  });
  app.addHook("onClose", async () => database.close());

  try {
    const editionProfile = getEditionProfile(config.edition);
    const installationAuthority = new InstallationAuthority(database.db, config.installationId);
    const installationId = await installationAuthority.resolveInstallationId();

    const bootstrapCoordinator = new BootstrapCoordinator(database.db, installationId, editionProfile.id);
    await bootstrapCoordinator.ensureIndexes();

    const tenantAuthority = new TenantAuthority(database.db, installationId, editionProfile);
    await tenantAuthority.ensureIndexes();

    // Lite owns its installation-local membership records and Owner lifecycle.
    const membershipAuthority = new MembershipAuthority(database.db, installationId);
    await membershipAuthority.ensureIndexes();

    const accountAuthority = new AccountAuthority(database.db);
    await accountAuthority.ensureIndexes();

    const sessionAuthority = new SessionAuthority(database.db, installationId, membershipAuthority, accountAuthority, tenantAuthority);
    await sessionAuthority.ensureIndexes();
    registerMemberRoutes(app, membershipAuthority, sessionAuthority, accountAuthority, tenantAuthority);

    const credentialAuthority = new CredentialAuthority(database.db);
    await credentialAuthority.ensureIndexes();
    await ensureLiteOwnerBootstrap({
      coordinator: bootstrapCoordinator,
      tenants: tenantAuthority,
      accounts: accountAuthority,
      credentials: credentialAuthority,
      memberships: membershipAuthority,
      ownerEmail: config.ownerEmail ?? "",
      ownerPassword: config.ownerPassword ?? ""
    });

    const loginRateLimitAuthority = new LoginRateLimitAuthority(database.db);
    await loginRateLimitAuthority.ensureIndexes();
    registerAuthenticationRoutes(app, accountAuthority, credentialAuthority, sessionAuthority, tenantAuthority, membershipAuthority, loginRateLimitAuthority);

    const templateRegistry = createBuiltinTemplateRegistry();
    const packageAuthority = new LiteTemplatePackageAuthority(database.db, templateRegistry);
    await packageAuthority.ensureIndexes();
    await packageAuthority.initializeBuiltins(BUILTIN_TEMPLATE_MANIFESTS);
    await packageAuthority.restorePackages();
    const tenantTemplateAuthority = new TenantTemplateAuthority(database.db, templateRegistry, membershipAuthority);
    await tenantTemplateAuthority.ensureIndexes();
    const publicSiteAuthority = new LitePublicSiteAuthority(database.db);
    await publicSiteAuthority.ensureIndexes();
    registerTemplateRoutes(app, templateRegistry, sessionAuthority, tenantTemplateAuthority, publicSiteAuthority, membershipAuthority, accountAuthority, packageAuthority);

    registerHealthRoutes(app, {
      async ping() {
        await database.ping();
        if (editionProfile.id !== "lite") return;
        const [tenantStatus, bootstrapStatus, tenant] = await Promise.all([
          tenantAuthority.getInstallationTenantStatus(),
          bootstrapCoordinator.getStatus(),
          tenantAuthority.getInstallationTenant()
        ]);
        if (!tenant || tenantStatus.total !== 1 || tenantStatus.active !== 1 ||
            bootstrapStatus?.state !== "completed" ||
            !LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS.every(step => bootstrapStatus.completedSteps.includes(step))) {
          throw new Error("Lite bootstrap is not complete");
        }
        const owner = await membershipAuthority.findActiveOwner(tenant._id);
        if (!owner || !(await accountAuthority.isEnabled(owner.userId)) ||
            !(await credentialAuthority.hasCredential(owner.userId))) {
          throw new Error("Lite Owner readiness invariants are not satisfied");
        }
      }
    });

    app.get("/runtime", async () => ({
      name: "bee-cuore-lite",
      edition: editionProfile.id,
      status: "running"
    }));
    app.get("/runtime/readiness", async () => {
      const [tenantStatus, bootstrapStatus, installationTenant] = await Promise.all([
        tenantAuthority.getInstallationTenantStatus(),
        bootstrapCoordinator.getStatus(),
        tenantAuthority.getInstallationTenant()
      ]);
      const bootstrapState = bootstrapStatus?.state ?? "not_started";
      const ownerMembership = installationTenant
        ? await membershipAuthority.findActiveOwner(installationTenant._id)
        : null;
      const ownerAccountReady = ownerMembership
        ? await accountAuthority.isEnabled(ownerMembership.userId) &&
          await credentialAuthority.hasCredential(ownerMembership.userId)
        : false;
      const completedSteps = new Set(bootstrapStatus?.completedSteps ?? []);
      const bootstrapStepsComplete = LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS.every(step => completedSteps.has(step));
      const liteTenantReady =
        editionProfile.id === "lite"
          ? tenantStatus.total === 1 &&
            tenantStatus.active === 1 &&
            bootstrapState === "completed" &&
            bootstrapStepsComplete &&
            ownerAccountReady
          : null;
      return {
        tenantBootstrapReady: liteTenantReady,
        bootstrap: bootstrapStatus
          ? {
              state: bootstrapStatus.state,
              completedSteps: bootstrapStatus.completedSteps,
              leaseActive: Boolean(bootstrapStatus.leaseUntil && bootstrapStatus.leaseUntil > new Date())
            }
          : { state: "not_started", completedSteps: [], leaseActive: false },
        edition: editionProfile.id,
        tenantBootstrap:
          editionProfile.id === "lite"
            ? bootstrapState === "completed" && liteTenantReady
              ? "complete"
              : bootstrapState === "completed"
                ? "recovery_required"
                : bootstrapState === "failed_terminal"
                ? "failed_terminal"
                : bootstrapState === "recovery_required" || tenantStatus.active === 1
                  ? "recovery_required"
                  : bootstrapState === "in_progress" || tenantStatus.provisioning === 1
                    ? "in_progress"
                    : "required"
            : "platform_managed",
        tenantCounts: {
          total: tenantStatus.total,
          active: tenantStatus.active,
          provisioning: tenantStatus.provisioning,
          suspended: tenantStatus.suspended
        }
      };
    });

    app.get("/runtime/edition-profile", async () => ({
      schemaVersion: editionProfile.schemaVersion,
      id: editionProfile.id,
      tenantPolicy: editionProfile.tenantPolicy,
      locationPolicy: editionProfile.locationPolicy,
      platformIdentity: editionProfile.platformIdentity,
      superOrganization: editionProfile.superOrganization,
      publicResolution: editionProfile.publicResolution
    }));

    await app.listen({ host: config.host, port: config.port });
    app.log.info(
      { host: config.host, port: config.port, edition: config.edition },
      "Bee Cuore Lite started"
    );
  } catch (error) {
    await app.close();
    throw error;
  }

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, "Graceful shutdown requested");
    await app.close();
  };
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
}

start().catch(error => {
  console.error("[FATAL] Bee Cuore Lite startup failed", error);
  process.exitCode = 1;
});
