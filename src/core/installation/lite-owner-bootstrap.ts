import type { BootstrapCoordinator } from "./bootstrap-coordinator.js";
import type { TenantAuthority } from "../tenancy/tenant-authority.js";
import type { MembershipAuthority } from "../membership/membership-authority.js";
import type { AccountAuthority } from "../identity/account-authority.js";
import type { CredentialAuthority } from "../authentication/credential-authority.js";

const REQUIRED_STEPS = [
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
  if (status?.state === "completed") return;
  if (!input.ownerEmail.trim() || !input.ownerPassword) {
    throw new Error("Initial Lite setup requires OWNER_EMAIL and OWNER_PASSWORD");
  }

  const lease = await input.coordinator.acquireLease();
  try {
    await input.coordinator.bindSubject(lease, input.ownerEmail);
    let tenant = await input.tenants.getInstallationTenant();
    if (!tenant) {
      tenant = await input.tenants.createTenant({
        name: "Tenant",
        authority: "installation-bootstrap"
      });
    }
    await input.coordinator.recordStep(lease, "tenant_created");

    const owner = await input.accounts.ensureInitialOwner(input.ownerEmail);
    await input.credentials.ensureInitialPassword(owner._id, input.ownerPassword);
    await input.coordinator.recordStep(lease, "owner_account_created");

    await input.memberships.ensureInitialOwner(owner._id, tenant._id);
    await input.coordinator.recordStep(lease, "owner_membership_created");

    await input.tenants.activateTenant(tenant._id);
    await input.coordinator.recordStep(lease, "tenant_activated");

    await input.coordinator.complete(lease, REQUIRED_STEPS);
  } catch (error) {
    try {
      await input.coordinator.releaseLease(lease, "recovery_required");
    } catch {
      // Preserve the original bootstrap failure; a lost lease is recoverable on retry.
    }
    throw error;
  }
}
