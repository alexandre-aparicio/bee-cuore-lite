/**
 * Universal module manifest contract v1.
 *
 * This file validates declarations only. It never imports module code, grants
 * permissions, verifies signatures, resolves entitlements or activates modules.
 */
export type ModuleEdition = "lite" | "cuore";

export interface ModuleVersionRange {
  readonly min: string;
  readonly maxExclusive: string;
}

export interface ModuleDependency {
  readonly moduleId: string;
  readonly version: string;
  readonly optional?: boolean;
}

export interface ModulePermission {
  readonly key: string;
  readonly resource: string;
  readonly action: string;
  readonly label: string;
  readonly sensitive: boolean;
  readonly defaultGrants?: Readonly<{
    lite?: Readonly<Partial<Record<"owner" | "admin" | "member" | "guest", boolean>>>;
    cuore?: Readonly<Partial<Record<"owner" | "admin" | "manager" | "member", boolean>>>;
  }>;
}

export interface ModuleManifestV1 {
  readonly manifestVersion: 1;
  readonly moduleId: string;
  readonly publisherId: string;
  readonly version: string;
  readonly displayName: string;
  readonly description: string;
  readonly category: string;
  readonly license: Readonly<{ id: string; textFile?: string }>;
  readonly icon?: Readonly<{ asset: string; alt?: string }>;
  readonly homepage?: string;
  readonly documentation?: string;
  readonly releaseNotes?: string;
  readonly compatibility: Readonly<{
    editions: readonly ModuleEdition[];
    runtime: ModuleVersionRange;
    api: ModuleVersionRange;
    requiredCapabilities: readonly string[];
    optionalCapabilities: readonly string[];
  }>;
  readonly dependencies: readonly ModuleDependency[];
  readonly permissions: readonly ModulePermission[];
  readonly backend?: Readonly<{
    transport: "host-process";
    entrypoint: string;
    apiVersion: string;
    requiredCapabilities: readonly string[];
  }>;
  readonly frontend?: Readonly<{
    transport: "native-federation";
    remoteEntry: string;
    remoteName: string;
    exposedModule: string;
    routes: readonly Readonly<{ path: string; component: string }>[];
    assets: readonly string[];
  }>;
  readonly data?: Readonly<{
    scope: "tenant" | "platform";
    collections: readonly string[];
    settingsSchema?: Readonly<Record<string, unknown>>;
    migrations: readonly Readonly<{
      id: string;
      phase: "install" | "upgrade" | "uninstall";
      checksum: string;
      reversible: boolean;
    }>[];
  }>;
  readonly lifecycle?: Readonly<{
    activationPolicy: "manual" | "automatic";
    hooks?: Readonly<{
      install?: string;
      upgrade?: string;
      deactivate?: string;
      uninstall?: string;
    }>;
  }>;
  readonly extensions?: readonly never[];
  readonly commercial?: Readonly<{ entitlementRequired: boolean }>;
  readonly resources?: Readonly<{
    jobs?: readonly string[];
    events?: readonly string[];
    network?: readonly string[];
  }>;
}

export interface ModuleManifestValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly manifest?: ModuleManifestV1;
}

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const MODULE_ID = /^[a-z0-9]+(?:[.-][a-z0-9]+)+$/;
const PUBLISHER_ID = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const CAPABILITY_ID = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)+\.v[1-9]\d*$/;
const PERMISSION_PART = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;
const SHA256 = /^[a-f0-9]{64}$/;

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function hasOnlyKeys(value: UnknownRecord, allowed: readonly string[], path: string, errors: string[]): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`${path} contains unsupported field "${key}"`);
  }
}

function requiredRecord(value: unknown, path: string, required: readonly string[], allowed: readonly string[], errors: string[]): UnknownRecord | undefined {
  if (!isRecord(value)) {
    errors.push(`${path} must be an object`);
    return undefined;
  }
  for (const key of required) {
    if (!(key in value)) errors.push(`${path}.${key} is required`);
  }
  hasOnlyKeys(value, allowed, path, errors);
  return value;
}

function stringValue(value: unknown, path: string, errors: string[], min = 1, max = 256): value is string {
  if (typeof value !== "string" || value.trim().length < min || value.length > max) {
    errors.push(`${path} must be a string between ${min} and ${max} characters`);
    return false;
  }
  if (value !== value.trim()) errors.push(`${path} must not contain surrounding whitespace`);
  return true;
}

function uniqueStringArray(value: unknown, path: string, errors: string[], validator?: (entry: string) => boolean): value is string[] {
  if (!Array.isArray(value) || value.some(entry => typeof entry !== "string")) {
    errors.push(`${path} must be an array of strings`);
    return false;
  }
  const entries = value as string[];
  if (new Set(entries).size !== entries.length) errors.push(`${path} must not contain duplicates`);
  entries.forEach((entry, index) => {
    if (!entry || entry !== entry.trim() || (validator && !validator(entry))) {
      errors.push(`${path}[${index}] is invalid`);
    }
  });
  return true;
}

function parseVersion(value: string): readonly [number, number, number] | undefined {
  const match = SEMVER.exec(value);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : undefined;
}

function compareVersion(left: string, right: string): number {
  const leftMatch = SEMVER.exec(left)!;
  const rightMatch = SEMVER.exec(right)!;
  const a = [Number(leftMatch[1]), Number(leftMatch[2]), Number(leftMatch[3])];
  const b = [Number(rightMatch[1]), Number(rightMatch[2]), Number(rightMatch[3])];
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1;
  }
  const leftPre = leftMatch[4];
  const rightPre = rightMatch[4];
  if (leftPre === undefined && rightPre === undefined) return 0;
  if (leftPre === undefined) return 1;
  if (rightPre === undefined) return -1;
  const leftParts = leftPre.split(".");
  const rightParts = rightPre.split(".");
  for (let index = 0; index < Math.max(leftParts.length, rightParts.length); index += 1) {
    const aPart = leftParts[index];
    const bPart = rightParts[index];
    if (aPart === undefined) return -1;
    if (bPart === undefined) return 1;
    if (aPart === bPart) continue;
    const aNumeric = /^(0|[1-9]\d*)$/.test(aPart);
    const bNumeric = /^(0|[1-9]\d*)$/.test(bPart);
    if (aNumeric && bNumeric) return Number(aPart) < Number(bPart) ? -1 : 1;
    if (aNumeric !== bNumeric) return aNumeric ? -1 : 1;
    return aPart < bPart ? -1 : 1;
  }
  return 0;
}

function safeRelativePath(value: string): boolean {
  if (!value || value.startsWith("/") || value.includes("\\") || /[:%?#\u0000-\u001f]/.test(value) || /^[a-zA-Z]:/.test(value)) return false;
  const segments = value.split("/");
  return segments.every(segment => segment.length > 0 && segment !== "." && segment !== "..");
}

function validateVersionRange(value: unknown, path: string, errors: string[]): void {
  const range = requiredRecord(value, path, ["min", "maxExclusive"], ["min", "maxExclusive"], errors);
  if (!range) return;
  const minOk = stringValue(range.min, `${path}.min`, errors, 5, 64) && parseVersion(range.min as string) !== undefined;
  if (!minOk && typeof range.min === "string" && !parseVersion(range.min)) errors.push(`${path}.min must be a complete SemVer version`);
  const maxOk = stringValue(range.maxExclusive, `${path}.maxExclusive`, errors, 5, 64) && parseVersion(range.maxExclusive as string) !== undefined;
  if (!maxOk && typeof range.maxExclusive === "string" && !parseVersion(range.maxExclusive)) errors.push(`${path}.maxExclusive must be a complete SemVer version`);
  if (minOk && maxOk && compareVersion(range.min as string, range.maxExclusive as string) >= 0) {
    errors.push(`${path} must have min lower than maxExclusive`);
  }
}

function validDependencyRange(value: string): boolean {
  const exact = value.startsWith("^") || value.startsWith("~") ? value.slice(1) : value;
  if (parseVersion(exact)) return true;
  const interval = /^>=([^ ]+) <([^ ]+)$/.exec(value);
  return Boolean(interval && parseVersion(interval[1]) && parseVersion(interval[2]) && compareVersion(interval[1], interval[2]) < 0);
}

function validateDependency(value: unknown, path: string, errors: string[]): string | undefined {
  const dependency = requiredRecord(value, path, ["moduleId", "version"], ["moduleId", "version", "optional"], errors);
  if (!dependency) return undefined;
  if (!stringValue(dependency.moduleId, `${path}.moduleId`, errors) || !MODULE_ID.test(dependency.moduleId as string)) {
    errors.push(`${path}.moduleId must be a lowercase namespaced module ID`);
  }
  if (!stringValue(dependency.version, `${path}.version`, errors) || !validDependencyRange(dependency.version as string)) {
    errors.push(`${path}.version must be exact SemVer, ^SemVer, ~SemVer or ">=min <maxExclusive"`);
  }
  if (dependency.optional !== undefined && typeof dependency.optional !== "boolean") errors.push(`${path}.optional must be boolean`);
  return typeof dependency.moduleId === "string" ? dependency.moduleId : undefined;
}

function validateCapabilities(value: unknown, path: string, errors: string[]): void {
  uniqueStringArray(value, path, errors, entry => CAPABILITY_ID.test(entry));
}

function validatePermissions(value: unknown, moduleId: string, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push("permissions must be an array");
    return;
  }
  const seen = new Set<string>();
  value.forEach((entry, index) => {
    const path = `permissions[${index}]`;
    const permission = requiredRecord(entry, path, ["key", "resource", "action", "label", "sensitive"], ["key", "resource", "action", "label", "sensitive", "defaultGrants"], errors);
    if (!permission) return;
    for (const field of ["key", "resource", "action", "label"] as const) {
      stringValue(permission[field], `${path}.${field}`, errors, 1, 180);
    }
    const key = permission.key;
    if (typeof key === "string") {
      if (!key.startsWith(`${moduleId}.`) || key.split(".").some(part => !PERMISSION_PART.test(part))) {
        errors.push(`${path}.key must be namespaced under ${moduleId}`);
      }
      if (seen.has(key)) errors.push(`${path}.key is duplicated`);
      seen.add(key);
    }
    if (typeof permission.sensitive !== "boolean") errors.push(`${path}.sensitive must be boolean`);
    if (permission.defaultGrants !== undefined) {
      const grants = requiredRecord(permission.defaultGrants, `${path}.defaultGrants`, [], ["lite", "cuore"], errors);
      if (grants) {
        const roles: Record<string, readonly string[]> = {
          lite: ["owner", "admin", "member", "guest"],
          cuore: ["owner", "admin", "manager", "member"]
        };
        for (const edition of ["lite", "cuore"] as const) {
          if (grants[edition] === undefined) continue;
          const editionGrants = requiredRecord(grants[edition], `${path}.defaultGrants.${edition}`, [], roles[edition], errors);
          if (editionGrants) for (const [role, grant] of Object.entries(editionGrants)) {
            if (typeof grant !== "boolean") errors.push(`${path}.defaultGrants.${edition}.${role} must be boolean`);
          }
        }
      }
    }
  });
}

function validateBackend(value: unknown, errors: string[]): void {
  const backend = requiredRecord(value, "backend", ["transport", "entrypoint", "apiVersion", "requiredCapabilities"], ["transport", "entrypoint", "apiVersion", "requiredCapabilities"], errors);
  if (!backend) return;
  if (backend.transport !== "host-process") errors.push('backend.transport must be "host-process"');
  if (stringValue(backend.entrypoint, "backend.entrypoint", errors) && !safeRelativePath(backend.entrypoint as string)) errors.push("backend.entrypoint must be a safe relative path");
  if (stringValue(backend.apiVersion, "backend.apiVersion", errors) && !parseVersion(backend.apiVersion as string)) errors.push("backend.apiVersion must be complete SemVer");
  validateCapabilities(backend.requiredCapabilities, "backend.requiredCapabilities", errors);
}

function validateFrontend(value: unknown, errors: string[]): void {
  const frontend = requiredRecord(value, "frontend", ["transport", "remoteEntry", "remoteName", "exposedModule", "routes", "assets"], ["transport", "remoteEntry", "remoteName", "exposedModule", "routes", "assets"], errors);
  if (!frontend) return;
  if (frontend.transport !== "native-federation") errors.push('frontend.transport must be "native-federation"');
  for (const field of ["remoteEntry", "exposedModule"] as const) {
    if (stringValue(frontend[field], "frontend." + field, errors) && !safeRelativePath((frontend[field] as string).replace(/^\.\//, ""))) errors.push("frontend." + field + " must be a safe relative reference");
  }
  if (stringValue(frontend.remoteName, "frontend.remoteName", errors) && !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(frontend.remoteName as string)) errors.push("frontend.remoteName is invalid");
  if (!Array.isArray(frontend.routes)) errors.push("frontend.routes must be an array");
  else {
    const paths = new Set<string>();
    frontend.routes.forEach((entry, index) => {
      const path = `frontend.routes[${index}]`;
      const route = requiredRecord(entry, path, ["path", "component"], ["path", "component"], errors);
      if (!route) return;
      if (stringValue(route.path, path + ".path", errors) && (!(route.path as string).startsWith("/") || /[\\%?#\u0000-\u001f]/.test(route.path as string) || (route.path as string).split("/").some(segment => segment === "." || segment === "..") || (route.path as string).includes("//"))) errors.push(path + ".path must be a safe absolute-in-app path");
      if (typeof route.path === "string" && paths.has(route.path)) errors.push(`${path}.path is duplicated`);
      if (typeof route.path === "string") paths.add(route.path);
      stringValue(route.component, `${path}.component`, errors);
    });
  }
  if (uniqueStringArray(frontend.assets, "frontend.assets", errors)) {
    (frontend.assets as string[]).forEach((asset, index) => {
      if (!safeRelativePath(asset)) errors.push(`frontend.assets[${index}] must be a safe relative path`);
    });
  }
}

function validateData(value: unknown, errors: string[]): void {
  const data = requiredRecord(value, "data", ["scope", "collections", "migrations"], ["scope", "collections", "settingsSchema", "migrations"], errors);
  if (!data) return;
  if (data.scope !== "tenant" && data.scope !== "platform") errors.push('data.scope must be "tenant" or "platform"');
  uniqueStringArray(data.collections, "data.collections", errors, entry => /^[a-z][a-z0-9_]*$/.test(entry));
  if (data.settingsSchema !== undefined && !isRecord(data.settingsSchema)) errors.push("data.settingsSchema must be a JSON schema object");
  if (!Array.isArray(data.migrations)) errors.push("data.migrations must be an array");
  else {
    const ids = new Set<string>();
    data.migrations.forEach((entry, index) => {
      const path = `data.migrations[${index}]`;
      const migration = requiredRecord(entry, path, ["id", "phase", "checksum", "reversible"], ["id", "phase", "checksum", "reversible"], errors);
      if (!migration) return;
      stringValue(migration.id, `${path}.id`, errors);
      if (typeof migration.id === "string" && ids.has(migration.id)) errors.push(`${path}.id is duplicated`);
      if (typeof migration.id === "string") ids.add(migration.id);
      if (!["install", "upgrade", "uninstall"].includes(String(migration.phase))) errors.push(`${path}.phase is invalid`);
      if (typeof migration.checksum !== "string" || !SHA256.test(migration.checksum)) errors.push(`${path}.checksum must be a lowercase SHA-256 digest`);
      if (typeof migration.reversible !== "boolean") errors.push(`${path}.reversible must be boolean`);
    });
  }
}

function validateLifecycle(value: unknown, errors: string[]): void {
  const lifecycle = requiredRecord(value, "lifecycle", ["activationPolicy"], ["activationPolicy", "hooks"], errors);
  if (!lifecycle) return;
  if (!["manual", "automatic"].includes(String(lifecycle.activationPolicy))) errors.push("lifecycle.activationPolicy is invalid");
  if (lifecycle.hooks !== undefined) {
    const hooks = requiredRecord(lifecycle.hooks, "lifecycle.hooks", [], ["install", "upgrade", "deactivate", "uninstall"], errors);
    if (hooks) for (const [name, path] of Object.entries(hooks)) {
      if (stringValue(path, `lifecycle.hooks.${name}`, errors) && !safeRelativePath(path as string)) errors.push(`lifecycle.hooks.${name} must be a safe relative path`);
    }
  }
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as unknown as UnknownRecord)) deepFreeze(child);
  }
  return value;
}

/**
 * Validates a JSON-compatible module manifest without executing or importing
 * any declared entrypoint. Capability availability, signature/trust,
 * entitlement, dependency resolution and actor authorization are later gates.
 */
export function validateModuleManifestV1(input: unknown): ModuleManifestValidationResult {
  const errors: string[] = [];
  const manifest = requiredRecord(
    input,
    "manifest",
    ["manifestVersion", "moduleId", "publisherId", "version", "displayName", "description", "category", "license", "compatibility", "dependencies", "permissions"],
    ["manifestVersion", "moduleId", "publisherId", "version", "displayName", "description", "category", "license", "icon", "homepage", "documentation", "releaseNotes", "compatibility", "dependencies", "permissions", "backend", "frontend", "data", "lifecycle", "extensions", "commercial", "resources"],
    errors
  );
  if (!manifest) return Object.freeze({ valid: false, errors: Object.freeze(errors) });

  if (manifest.manifestVersion !== 1) errors.push("manifest.manifestVersion must be 1");
  if (stringValue(manifest.moduleId, "manifest.moduleId", errors) && !MODULE_ID.test(manifest.moduleId as string)) errors.push("manifest.moduleId must be lowercase and namespaced");
  if (stringValue(manifest.publisherId, "manifest.publisherId", errors) && !PUBLISHER_ID.test(manifest.publisherId as string)) errors.push("manifest.publisherId is invalid");
  if (stringValue(manifest.version, "manifest.version", errors) && !parseVersion(manifest.version as string)) errors.push("manifest.version must be complete SemVer");
  stringValue(manifest.displayName, "manifest.displayName", errors, 1, 120);
  stringValue(manifest.description, "manifest.description", errors, 1, 1000);
  if (stringValue(manifest.category, "manifest.category", errors) && !/^[a-z][a-z0-9.-]*$/.test(manifest.category as string)) errors.push("manifest.category is invalid");

  const license = requiredRecord(manifest.license, "manifest.license", ["id"], ["id", "textFile"], errors);
  if (license) {
    stringValue(license.id, "manifest.license.id", errors);
    if (license.textFile !== undefined && stringValue(license.textFile, "manifest.license.textFile", errors) && !safeRelativePath(license.textFile as string)) errors.push("manifest.license.textFile must be a safe relative path");
  }
  if (manifest.icon !== undefined) {
    const icon = requiredRecord(manifest.icon, "manifest.icon", ["asset"], ["asset", "alt"], errors);
    if (icon && stringValue(icon.asset, "manifest.icon.asset", errors) && !safeRelativePath(icon.asset as string)) errors.push("manifest.icon.asset must be a safe relative path");
    if (icon?.alt !== undefined) stringValue(icon.alt, "manifest.icon.alt", errors, 1, 200);
  }
  for (const field of ["homepage", "documentation"] as const) {
    if (manifest[field] !== undefined && stringValue(manifest[field], "manifest." + field, errors) && !/^https:\/\//i.test(manifest[field] as string)) errors.push("manifest." + field + " must use HTTPS");
  }
  if (manifest.releaseNotes !== undefined) stringValue(manifest.releaseNotes, "manifest.releaseNotes", errors, 1, 4000);

  const compatibility = requiredRecord(manifest.compatibility, "manifest.compatibility", ["editions", "runtime", "api", "requiredCapabilities", "optionalCapabilities"], ["editions", "runtime", "api", "requiredCapabilities", "optionalCapabilities"], errors);
  if (compatibility) {
    if (!Array.isArray(compatibility.editions) || compatibility.editions.length === 0 || compatibility.editions.some(value => value !== "lite" && value !== "cuore")) errors.push("manifest.compatibility.editions must contain lite and/or cuore");
    else if (new Set(compatibility.editions).size !== compatibility.editions.length) errors.push("manifest.compatibility.editions must not contain duplicates");
    validateVersionRange(compatibility.runtime, "manifest.compatibility.runtime", errors);
    validateVersionRange(compatibility.api, "manifest.compatibility.api", errors);
    validateCapabilities(compatibility.requiredCapabilities, "manifest.compatibility.requiredCapabilities", errors);
    validateCapabilities(compatibility.optionalCapabilities, "manifest.compatibility.optionalCapabilities", errors);
    if (Array.isArray(compatibility.requiredCapabilities) && Array.isArray(compatibility.optionalCapabilities)) {
      const required = new Set(compatibility.requiredCapabilities);
      if (compatibility.optionalCapabilities.some(value => required.has(value))) errors.push("a capability cannot be both required and optional");
    }
  }

  if (!Array.isArray(manifest.dependencies)) errors.push("manifest.dependencies must be an array");
  else {
    const ids = new Set<string>();
    manifest.dependencies.forEach((dependency, index) => {
      const id = validateDependency(dependency, `manifest.dependencies[${index}]`, errors);
      if (id === manifest.moduleId) errors.push("a module cannot depend on itself");
      if (id && ids.has(id)) errors.push(`manifest.dependencies[${index}].moduleId is duplicated`);
      if (id) ids.add(id);
    });
  }

  if (typeof manifest.moduleId === "string") validatePermissions(manifest.permissions, manifest.moduleId, errors);
  if (manifest.backend !== undefined) validateBackend(manifest.backend, errors);
  if (manifest.frontend !== undefined) validateFrontend(manifest.frontend, errors);
  if (manifest.backend === undefined && manifest.frontend === undefined) errors.push("manifest must declare backend, frontend or both");
  if (manifest.data !== undefined) validateData(manifest.data, errors);
  if (manifest.lifecycle !== undefined) validateLifecycle(manifest.lifecycle, errors);
  if (manifest.extensions !== undefined && (!Array.isArray(manifest.extensions) || manifest.extensions.length !== 0)) errors.push("manifest.extensions is not supported in v1; omit it or use an empty array");
  if (manifest.commercial !== undefined) {
    const commercial = requiredRecord(manifest.commercial, "manifest.commercial", ["entitlementRequired"], ["entitlementRequired"], errors);
    if (commercial && typeof commercial.entitlementRequired !== "boolean") errors.push("manifest.commercial.entitlementRequired must be boolean");
  }
  if (manifest.resources !== undefined) {
    const resources = requiredRecord(manifest.resources, "manifest.resources", [], ["jobs", "events", "network"], errors);
    if (resources) for (const field of ["jobs", "events", "network"] as const) {
      if (resources[field] !== undefined) uniqueStringArray(resources[field], `manifest.resources.${field}`, errors);
    }
  }

  if (errors.length) return Object.freeze({ valid: false, errors: Object.freeze(errors) });
  const immutable = deepFreeze(JSON.parse(JSON.stringify(input))) as ModuleManifestV1;
  return Object.freeze({ valid: true, errors: Object.freeze([]), manifest: immutable });
}
