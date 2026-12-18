export type EditionId = "cuore" | "lite";

export interface EditionProfile {
  readonly schemaVersion: 1;
  readonly id: EditionId;
  readonly tenantPolicy: {
    readonly minimum: 1;
    readonly maximum: number | null;
    readonly bootstrap: "platform-managed" | "single-tenant";
  };
  /** Location is not an operational scope until its physical model is approved. */
  readonly locationPolicy: "blocked-until-approved";
  readonly platformIdentity: "enabled" | "disabled";
  readonly superOrganization: "enabled" | "disabled";
  readonly publicResolution: "multi-tenant-registry" | "single-tenant-fast-path";
}

const PROFILES: Readonly<Record<EditionId, EditionProfile>> = Object.freeze({
  cuore: Object.freeze({
    schemaVersion: 1,
    id: "cuore",
    tenantPolicy: Object.freeze({ minimum: 1, maximum: null, bootstrap: "platform-managed" }),
    locationPolicy: "blocked-until-approved",
    platformIdentity: "enabled",
    superOrganization: "enabled",
    publicResolution: "multi-tenant-registry"
  }),
  lite: Object.freeze({
    schemaVersion: 1,
    id: "lite",
    tenantPolicy: Object.freeze({ minimum: 1, maximum: 1, bootstrap: "single-tenant" }),
    locationPolicy: "blocked-until-approved",
    platformIdentity: "disabled",
    superOrganization: "disabled",
    publicResolution: "single-tenant-fast-path"
  })
});

export function getEditionProfile(edition: EditionId): EditionProfile {
  return PROFILES[edition];
}

export class EditionPolicyError extends Error {
  readonly code: string = "EDITION_POLICY_VIOLATION";

  constructor(message: string) {
    super(message);
    this.name = "EditionPolicyError";
  }
}

/** Structural guard for the Tenant Authority. Call immediately before a tenant
 * creation command is committed; never rely on a UI or caller-supplied edition.
 */
export function assertTenantCapacity(profile: EditionProfile, existingTenantCount: number): void {
  if (!Number.isSafeInteger(existingTenantCount) || existingTenantCount < 0) {
    throw new EditionPolicyError("Existing tenant count must be a non-negative safe integer");
  }

  const maximum = profile.tenantPolicy.maximum;
  if (maximum !== null && existingTenantCount >= maximum) {
    throw new EditionPolicyError(`Edition '${profile.id}' allows at most ${maximum} operational tenant${maximum === 1 ? "" : "s"} per installation`);
  }
}

/** Lite bootstrap must never create a platform identity or Super Organization. */
export function assertPlatformProvisioningAllowed(profile: EditionProfile): void {
  if (profile.platformIdentity !== "enabled" || profile.superOrganization !== "enabled") {
    throw new EditionPolicyError(`Edition '${profile.id}' does not support platform identity provisioning`);
  }
}
