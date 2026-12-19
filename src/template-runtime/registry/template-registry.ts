import type { TemplateManifest, RegisteredTemplate } from "../contracts/manifest.contract.js";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";
import { CORE_COMPONENT_PROP_KEYS, validateCoreComponentProps } from "../contracts/core-component-props.validator.js";
import { isSemanticVersion, LITE_TEMPLATE_RUNTIME_VERSION, satisfiesRuntimeRange } from "./runtime-compatibility.js";

const CORE_COMPONENTS = new Map(CORE_COMPONENT_CATALOG.map(component => [component.id, component]));

function freezeDeep<T>(value: T): T {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child);
  return value;
}

export class TemplateRegistry {
  readonly #templates = new Map<string, RegisteredTemplate>();

  register(
    manifest: TemplateManifest,
    source: RegisteredTemplate["source"] = "package",
    metadata: { stylesheetUrl?: string; stylesheetIntegrity?: string; status?: RegisteredTemplate["status"] } = {}
  ): void {
    this.#validate(manifest);
    const key = `${manifest.id}@${manifest.version}`;
    if (this.#templates.has(key)) throw new Error(`Template already registered: ${key}`);
    this.#templates.set(key, Object.freeze({
      manifest: freezeDeep(structuredClone(manifest)),
      status: metadata.status ?? "installed",
      source,
      ...(metadata.stylesheetUrl ? { stylesheetUrl: metadata.stylesheetUrl } : {}),
      ...(metadata.stylesheetIntegrity ? { stylesheetIntegrity: metadata.stylesheetIntegrity } : {})
    }));
  }

  get(id: string, version: string): RegisteredTemplate | undefined {
    return this.#templates.get(`${id}@${version}`);
  }

  list(): readonly RegisteredTemplate[] {
    return [...this.#templates.values()];
  }

  setStatus(id: string, version: string, status: RegisteredTemplate["status"]): void {
    const key = `${id}@${version}`;
    const current = this.#templates.get(key);
    if (!current) throw new Error(`Template is not registered: ${key}`);
    this.#templates.set(key, Object.freeze({ ...current, status }));
  }

  remove(id: string, version: string): void {
    const key = `${id}@${version}`;
    const current = this.#templates.get(key);
    if (current?.source === "builtin") throw new Error("Built-in templates cannot be uninstalled");
    this.#templates.delete(key);
  }

  validateManifest(manifest: TemplateManifest): void {
    this.#validate(manifest);
  }

  #validate(manifest: TemplateManifest): void {
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
      throw new Error("Template manifest must be an object");
    }
    const allowedManifestKeys = new Set(["schemaVersion", "id", "version", "displayName", "runtimeRange", "defaultMode", "defaultFor", "entrypoints", "layouts", "navigation", "navigationVariant", "components", "slots", "tokens", "stylesheets", "assets"]);
    if (Object.keys(manifest).some(key => !allowedManifestKeys.has(key))) throw new Error("Template manifest contains unsupported fields");
    if (manifest.schemaVersion !== 1) throw new Error("Unsupported template manifest schema");
    if (typeof manifest.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(manifest.id)) throw new Error("Invalid template id");
    if (typeof manifest.version !== "string" || !isSemanticVersion(manifest.version) || typeof manifest.displayName !== "string" || !manifest.displayName.trim()) {
      throw new Error("Template version and displayName are required");
    }
    if (typeof manifest.runtimeRange !== "string" || !satisfiesRuntimeRange(LITE_TEMPLATE_RUNTIME_VERSION, manifest.runtimeRange)) {
      throw new Error("Template runtime range is incompatible with this Lite installation");
    }
    if (manifest.defaultFor !== undefined && (!Array.isArray(manifest.defaultFor)
      || manifest.defaultFor.length === 0
      || manifest.defaultFor.some(surface => surface !== "dashboard" && surface !== "public")
      || new Set(manifest.defaultFor).size !== manifest.defaultFor.length)) {
      throw new Error("Template defaultFor must contain unique supported surfaces");
    }
    if (manifest.defaultMode !== undefined && manifest.defaultMode !== "light" && manifest.defaultMode !== "dark") {
      throw new Error("Template defaultMode must be light or dark");
    }
    if (manifest.navigationVariant !== undefined && !["sidebar", "horizontal", "compact"].includes(manifest.navigationVariant)) {
      throw new Error("Template navigationVariant is not supported");
    }
    const isUniqueNonEmptyStringArray = (value: unknown): value is readonly string[] =>
      Array.isArray(value) &&
      value.length > 0 &&
      value.every(item => typeof item === "string" && item.trim().length > 0) &&
      new Set(value).size === value.length;
    if (!isUniqueNonEmptyStringArray(manifest.entrypoints) || !isUniqueNonEmptyStringArray(manifest.layouts)) {
      throw new Error("Template entrypoints and layouts must be non-empty arrays of unique strings");
    }
    if (manifest.layouts.some(layout => layout !== "dashboard" && layout !== "public")) {
      throw new Error("Template layouts must use supported dashboard or public surfaces");
    }
    if (manifest.defaultFor?.some(surface => !manifest.layouts.includes(surface))) {
      throw new Error("Template defaultFor must be a subset of declared layouts");
    }
    if (!Array.isArray(manifest.navigation) || manifest.navigation.length > 100) {
      throw new Error("Template navigation must be a bounded array");
    }
    const navigationIds = new Set<string>();
    for (const item of manifest.navigation) {
      if (!item || typeof item.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(item.id)
        || navigationIds.has(item.id) || typeof item.label !== "string" || !item.label.trim()
        || typeof item.href !== "string" || !item.href.startsWith("/") || item.href.startsWith("//")
        || (item.icon !== undefined && typeof item.icon !== "string")) {
        throw new Error("Template navigation contains an invalid or duplicate item");
      }
      navigationIds.add(item.id);
    }
    if (!Array.isArray(manifest.components) || !manifest.components.length) {
      throw new Error("Template must declare at least one component");
    }
    if (!Array.isArray(manifest.slots) || manifest.slots.some(slot => typeof slot !== "string" || !slot.trim()) || new Set(manifest.slots).size !== manifest.slots.length) {
      throw new Error("Template slots must be an array without duplicates");
    }
    const validateOptionalStringList = (value: unknown, field: string): void => {
      if (value === undefined) return;
      if (!Array.isArray(value) || value.some(item => typeof item !== "string" || !item.trim())
        || new Set(value).size !== value.length) {
        throw new Error(`Template ${field} must be an array of non-empty unique strings`);
      }
    };
    validateOptionalStringList(manifest.tokens, "tokens");
    validateOptionalStringList(manifest.stylesheets, "stylesheets");
    validateOptionalStringList(manifest.assets, "assets");
    const ids = new Set<string>();
    for (const component of manifest.components) {
      if (!component || typeof component !== "object" || Array.isArray(component)) {
        throw new Error("Template component declaration must be an object");
      }
      if (typeof component.id !== "string" || !/^[a-z][a-z0-9-]*$/.test(component.id)) throw new Error(`Invalid component id: ${component.id}`);
      if (ids.has(component.id)) throw new Error(`Duplicate component id: ${component.id}`);
      ids.add(component.id);
      if (component.contractVersion !== 1 && component.contractVersion !== 2) throw new Error(`Unsupported component contract: ${component.id}`);
      if (component.bindingProps !== undefined) {
        if (!Array.isArray(component.bindingProps)
          || component.bindingProps.some(key => typeof key !== "string" || !/^[A-Za-z][A-Za-z0-9_]*$/.test(key))
          || new Set(component.bindingProps).size !== component.bindingProps.length) {
          throw new Error(`Invalid binding prop allowlist: ${component.id}`);
        }
        if (component.id.startsWith("bee-ui-")
          && component.bindingProps.some(key => !(CORE_COMPONENT_PROP_KEYS[component.id] ?? []).includes(key))) {
          throw new Error(`Core UI binding prop is not declared by its props schema: ${component.id}`);
        }
      }
      if (component.events !== undefined) {
        if (!Array.isArray(component.events)) throw new Error(`Invalid component events: ${component.id}`);
        const eventNames = new Set<string>();
        for (const event of component.events) {
          if (!event || typeof event.name !== "string" || !/^[a-z][A-Za-z0-9]*$/.test(event.name)
            || eventNames.has(event.name)
            || !["none", "string", "number", "boolean"].includes(event.payloadType)) {
            throw new Error(`Invalid or duplicate component event: ${component.id}`);
          }
          eventNames.add(event.name);
        }
      }
      if (component.accessibility && (typeof component.accessibility.keyboard !== "boolean" || typeof component.accessibility.semantic !== "boolean")) {
        throw new Error(`Invalid accessibility declaration: ${component.id}`);
      }
      if (typeof component.propsSchema !== "string" || !component.propsSchema.trim()) throw new Error(`Missing props schema: ${component.id}`);
      if (component.slots && (!Array.isArray(component.slots) || component.slots.some(slot => typeof slot !== "string" || !slot.trim()) || new Set(component.slots).size !== component.slots.length)) {
        throw new Error(`Duplicate component slots: ${component.id}`);
      }
      if ((component.slots?.length ?? 0) > 0 && component.slotContracts === undefined) {
        throw new Error(`Typed slot contracts are required for every declared slot: ${component.id}`);
      }
      if (component.slotContracts !== undefined) {
        if (!Array.isArray(component.slotContracts)) throw new Error(`Invalid typed slot contracts: ${component.id}`);
        const slotNames = new Set<string>();
        for (const slot of component.slotContracts) {
          if (!slot || typeof slot !== "object" || !component.slots?.includes(slot.name) || slotNames.has(slot.name)) {
            throw new Error(`Invalid or duplicate typed slot: ${component.id}`);
          }
          slotNames.add(slot.name);
          if (slot.cardinality !== "one" && slot.cardinality !== "many") {
            throw new Error(`Invalid slot cardinality: ${component.id}/${slot.name}`);
          }
          if (slot.mode === "projection") {
            if (typeof slot.selector !== "string" || !slot.selector.trim()) {
              throw new Error(`Projection slot requires a selector: ${component.id}/${slot.name}`);
            }
          } else if (slot.mode === "template") {
            if (slot.cardinality !== "many" || typeof slot.input !== "string" || !slot.input.trim()
              || typeof slot.keyProp !== "string" || !slot.keyProp.trim()) {
              throw new Error(`Invalid template slot contract: ${component.id}/${slot.name}`);
            }
          } else if (slot.mode === "part") {
            if (slot.cardinality !== "one" || typeof slot.input !== "string" || !slot.input.trim()
              || typeof slot.value !== "string" || !slot.value.trim()) {
              throw new Error(`Invalid internal part contract: ${component.id}/${slot.name}`);
            }
          } else {
            throw new Error(`Unsupported slot mode: ${component.id}/${slot.name}`);
          }
        }
        if (slotNames.size !== (component.slots?.length ?? 0)) {
          throw new Error(`Typed slot contract must describe every declared slot: ${component.id}`);
        }
      }
      if (component.id.startsWith("bee-ui-")) {
        const canonical = CORE_COMPONENTS.get(component.id);
        if (!canonical) throw new Error(`Unknown shared Core UI component: ${component.id}`);
        if (validateCoreComponentProps(component.id, {}).length) {
          throw new Error(`Missing Core UI props schema: ${component.id}`);
        }
        if (canonical.contractVersion !== component.contractVersion) throw new Error(`Core UI contract version mismatch: ${component.id}`);
        if (canonical.kind !== component.kind) throw new Error(`Core UI kind mismatch: ${component.id}`);
        if (canonical.propsSchema !== component.propsSchema) {
          throw new Error(`Core UI props schema mismatch: ${component.id}`);
        }
        const actualSlots = [...(component.slots ?? [])].sort();
        const expectedSlots = [...(canonical.slots ?? [])].sort();
        if (actualSlots.length !== expectedSlots.length || actualSlots.some((slot, index) => slot !== expectedSlots[index])) {
          throw new Error(`Core UI slot contract mismatch: ${component.id}`);
        }
        const normalizeSlotContracts = (slots: typeof component.slotContracts): string => JSON.stringify(
          [...(slots ?? [])].map(slot => slot.mode === "projection"
            ? [slot.name, slot.mode, slot.selector, slot.cardinality]
            : slot.mode === "template"
              ? [slot.name, slot.mode, slot.input, slot.keyProp, slot.cardinality]
              : [slot.name, slot.mode, slot.input, slot.value, slot.cardinality]
          ).sort((left, right) => String(left[0]).localeCompare(String(right[0])))
        );
        if (normalizeSlotContracts(component.slotContracts) !== normalizeSlotContracts(canonical.slotContracts)) {
          throw new Error(`Core UI typed slot contract mismatch: ${component.id}`);
        }
        const normalizeEvents = (items: typeof component.events): string => JSON.stringify(
          [...(items ?? [])].map(event => [event.name, event.payloadType]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))
        );
        if (normalizeEvents(component.events) !== normalizeEvents(canonical.events)) {
          throw new Error(`Core UI event contract mismatch: ${component.id}`);
        }
      }
    }
  }
}
