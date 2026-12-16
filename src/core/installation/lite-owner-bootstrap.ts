import type { BootstrapCoordinator } from "./bootstrap-coordinator.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";
import type { MembershipAuthority } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { CredentialAuthority } from "../authentication/credential-authority.js";

export const LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS = [
  "tenant_created",
  "owner_account_created",
  "owner_membership_created",
  "tenant_activated"
] as const;

export interface LiteOwnerBootstrapInput {
  readonly coordinator: BootstrapCoordinator;
  readonly tenants: TenantAuthority;
  readonly accounts: AccountAuthority;
  readonly credentials: CredentialAuthority;
  readonly memberships: MembershipAuthority;
  readonly ownerEmail: string;
  readonly ownerPassword: string;
}

/**
 * First-install bootstrap for the independent Lite runtime.
 * Creates the installation Tenant named "Tenant" and its initial active Owner.
 * Existing credentials are never overwritten by environment changes.
 */
export async function ensureLiteOwnerBootstrap(input: LiteOwnerBootstrapInput): Promise<void> {
  const status = await input.coordinator.getStatus();
  if (status?.state === "completed") {
    const [tenant, tenantStatus] = await Promise.all([
      input.tenants.getInstallationTenant(),
      input.tenants.getInstallationTenantStatus()
    ]);
    const ownerMembership = tenant
      ? await input.memberships.findActiveOwner(tenant._id)
      : null;
    const ownerAccountId = ownerMembership?.userId ?? "";
    const completedSteps = new Set(status.completedSteps);
    const bootstrapStepsComplete = LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS.every(step => completedSteps.has(step));
    const ownerReady =
      tenantStatus.total === 1 &&
      tenantStatus.active === 1 &&
      Boolean(tenant && tenant.state === "active") &&
      Boolean(ownerMembership) &&
      await input.accounts.isEnabled(ownerAccountId) &&
      await input.credentials.hasCredential(ownerAccountId);
    if (!ownerReady || !bootstrapStepsComplete) {
      throw new Error("Completed Lite bootstrap has inconsistent Tenant or Owner state; operator recovery is required");
    }
    return;
  }
  if (!input.ownerEmail.trim() || !input.ownerPassword) {
    throw new Error("Initial Lite setup requires OWNER_EMAIL and OWNER_PASSWORD");
  }

  let lease = await input.coordinator.acquireLease();
  try {
    await input.coordinator.bindSubject(lease, input.ownerEmail);

    // Keep the durable lease alive across owner calls. Every checkpoint is
    // written only after renewing the same fencing token.
    lease = await input.coordinator.renewLease(lease);
    let tenant = await input.tenants.getInstallationTenant();
    if (!tenant) {
      tenant = await input.tenants.createTenant({
        name: "Tenant",
        authority: "installation-bootstrap"
      });
    }
    lease = await input.coordinator.renewLease(lease);
    await input.coordinator.recordStep(lease, "tenant_created");

    lease = await input.coordinator.renewLease(lease);
    const owner = await input.accounts.ensureInitialOwner(input.ownerEmail);
    await input.credentials.ensureInitialPassword(owner._id, input.ownerPassword);
    lease = await input.coordinator.renewLease(lease);
    await input.coordinator.recordStep(lease, "owner_account_created");

    lease = await input.coordinator.renewLease(lease);
    await input.memberships.ensureInitialOwner(owner._id, tenant._id);
    lease = await input.coordinator.renewLease(lease);
    await input.coordinator.recordStep(lease, "owner_membership_created");

    lease = await input.coordinator.renewLease(lease);
    await input.tenants.activateTenant(tenant._id);
    lease = await input.coordinator.renewLease(lease);
    await input.coordinator.recordStep(lease, "tenant_activated");

    lease = await input.coordinator.renewLease(lease);
    await input.coordinator.complete(lease, LITE_OWNER_BOOTSTRAP_REQUIRED_STEPS);
  } catch (error) {
    try {
      await input.coordinator.releaseLease(lease, "recovery_required");
    } catch {
      // Preserve the original bootstrap failure; a lost lease is recoverable on retry.
    }
    throw error;
  }
}
