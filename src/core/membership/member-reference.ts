import { randomUUID } from "node:crypto";
import type { ExecutionContext } from "../execution/execution-context.js";

type ReferenceKind = "member" | "cursor";
interface ReferenceRecord {
  readonly principalId: string;
  readonly tenantId: string;
  readonly kind: ReferenceKind;
  readonly value: string;
  readonly expiresAt: number;
}

const references = new Map<string, ReferenceRecord>();
const REFERENCE_TTL_MS = 10 * 60 * 1000;
const MAX_REFERENCES = 5000;

function issue(context: ExecutionContext, kind: ReferenceKind, value: string): string {
  const now = Date.now();
  for (const [key, record] of references) {
    if (record.expiresAt <= now) references.delete(key);
  }
  while (references.size >= MAX_REFERENCES) {
    const oldest = references.keys().next().value as string | undefined;
    if (!oldest) break;
    references.delete(oldest);
  }
  const reference = randomUUID();
  references.set(reference, {
    principalId: context.principal.id,
    tenantId: context.tenantId!,
    kind,
    value,
    expiresAt: now + REFERENCE_TTL_MS
  });
  return reference;
}

function resolve(context: ExecutionContext, reference: string, kind: ReferenceKind): string | null {
  if (!context.tenantId || typeof reference !== "string") return null;
  const record = references.get(reference);
  if (!record || record.expiresAt <= Date.now() ||
      record.principalId !== context.principal.id ||
      record.tenantId !== context.tenantId || record.kind !== kind) {
    if (record?.expiresAt && record.expiresAt <= Date.now()) references.delete(reference);
    return null;
  }
  return record.value;
}

export function createMemberReference(context: ExecutionContext, userId: string): string {
  return issue(context, "member", userId);
}

export function resolveMemberReference(context: ExecutionContext, reference: string): string | null {
  return resolve(context, reference, "member");
}

export function createMemberCursorReference(context: ExecutionContext, cursor: string): string {
  return issue(context, "cursor", cursor);
}

export function resolveMemberCursorReference(context: ExecutionContext, reference: string): string | null {
  return resolve(context, reference, "cursor");
}

export function invalidateMemberReference(reference: string): void {
  references.delete(reference);
}
