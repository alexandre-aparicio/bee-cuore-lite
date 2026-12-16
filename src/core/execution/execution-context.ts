export type ExecutionPrincipalKind = "human" | "service" | "system";
export type ExecutionScope = "platform" | "tenant";

export interface ExecutionContextInput {
  readonly principal: {
    readonly kind: ExecutionPrincipalKind;
    readonly id: string;
  };
  readonly installationId: string;
  readonly scope: ExecutionScope;
  readonly tenantId?: string;
  readonly locationId?: string;
  readonly correlationId: string;
}

/**
 * Immutable server-side context. Construct this only after Session Authority
 * has authenticated the principal and the relevant scope has been authorized.
 * Never build it from request-body tenant, location, role, or edition fields.
 */
export interface ExecutionContext extends ExecutionContextInput {
  readonly tenantId?: string;
  readonly locationId?: string;
  readonly issuedAt: Date;
}

export function createExecutionContext(input: ExecutionContextInput): ExecutionContext {
  const required = [
    input.principal?.id,
    input.installationId,
    input.correlationId
  ];
  if (required.some(value => typeof value !== "string" || !value.trim())) {
    throw new Error("Execution context requires a principal, installation and correlation ID");
  }
  if (input.scope !== "platform" && input.scope !== "tenant") {
    throw new Error("Execution context scope is invalid");
  }
  if (input.principal.kind !== "human" && input.principal.kind !== "service" && input.principal.kind !== "system") {
    throw new Error("Execution context principal kind is invalid");
  }
  if (input.scope === "tenant" && !input.tenantId?.trim()) {
    throw new Error("Tenant execution context requires an authorized Tenant");
  }
  if (input.scope === "platform" && (input.tenantId || input.locationId)) {
    throw new Error("Platform execution context cannot carry Tenant or Location scope");
  }
  if (input.locationId !== undefined && !input.locationId.trim()) {
    throw new Error("Location execution context requires a valid Location ID");
  }
  if (input.locationId && input.scope !== "tenant") {
    throw new Error("Location scope requires Tenant scope");
  }

  return Object.freeze({
    principal: Object.freeze({ ...input.principal }),
    installationId: input.installationId.trim(),
    scope: input.scope,
    ...(input.tenantId ? { tenantId: input.tenantId.trim() } : {}),
    ...(input.locationId ? { locationId: input.locationId.trim() } : {}),
    correlationId: input.correlationId.trim(),
    issuedAt: new Date()
  });
}
