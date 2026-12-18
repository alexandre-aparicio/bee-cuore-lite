export const LITE_TEMPLATE_RUNTIME_VERSION = "1.0.0";

export function isSemanticVersion(value: string): boolean {
  return parseVersion(value) !== null;
}

function parseVersion(value: string): readonly [number, number, number] | null {
  const match = /^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$/.exec(value);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compare(left: readonly number[], right: readonly number[]): number {
  for (let index = 0; index < 3; index++) {
    if (left[index] !== right[index]) return left[index]! < right[index]! ? -1 : 1;
  }
  return 0;
}

/** Supports exact, caret and tilde SemVer ranges; unsupported syntax fails closed. */
export function satisfiesRuntimeRange(runtimeVersion: string, range: string): boolean {
  const runtime = parseVersion(runtimeVersion);
  if (!runtime || typeof range !== "string" || !range.trim()) return false;
  const value = range.trim();
  if (value.startsWith("^") || value.startsWith("~")) {
    const target = parseVersion(value.slice(1));
    if (!target || compare(runtime, target) < 0) return false;
    if (value.startsWith("~")) return runtime[0] === target[0] && runtime[1] === target[1];
    if (target[0] > 0) return runtime[0] === target[0];
    if (target[1] > 0) return runtime[0] === 0 && runtime[1] === target[1];
    return runtime[0] === 0 && runtime[1] === 0 && runtime[2] === target[2];
  }
  const exact = parseVersion(value);
  return Boolean(exact && compare(runtime, exact) === 0);
}
