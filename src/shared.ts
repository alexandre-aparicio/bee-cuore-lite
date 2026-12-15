/**
 * Public API surface for edition adapters and compatible modules.
 * Importing this entrypoint never starts the HTTP server.
 */
export {
  EditionPolicyError,
  assertPlatformProvisioningAllowed,
  assertTenantCapacity,
  getEditionProfile
} from "./core/edition/edition-profile.js";
export type { EditionId, EditionProfile } from "./core/edition/edition-profile.js";

export {
  TenantAuthority,
  TenantAlreadyExistsError
} from "./core/tenancy/tenant-authority.js";
export type {
  TenantCreationCommand,
  TenantLifecycleState,
  TenantRecord
} from "./core/tenancy/tenant-authority.js";

export { InstallationAuthority } from "./core/installation/installation-authority.js";
export {
  BootstrapCoordinator,
  BootstrapLeaseUnavailableError
} from "./core/installation/bootstrap-coordinator.js";
export type {
  BootstrapLease,
  BootstrapRecord,
  BootstrapState
} from "./core/installation/bootstrap-coordinator.js";
export { MembershipAuthority } from "./core/membership/membership-authority.js";
export type {
  MembershipRecord,
  MembershipRole,
  MembershipState
} from "./core/membership/membership-authority.js";
export { SessionAuthority } from "./core/session/session-authority.js";
export type {
  AuthenticatedPrincipal,
  SessionIssueCommand
} from "./core/session/session-authority.js";
export {
  createExecutionContext
} from "./core/execution/execution-context.js";
export type {
  ExecutionContext,
  ExecutionContextInput,
  ExecutionPrincipalKind,
  ExecutionScope
} from "./core/execution/execution-context.js";
export { loadRuntimeConfig } from "./core/config/runtime-config.js";
export type { RuntimeConfig } from "./core/config/runtime-config.js";
