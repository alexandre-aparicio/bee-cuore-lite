import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";
import { TemplateRegistry } from "./template-registry.js";

/**
 * Built-in server-side package descriptors. Visual skins remain in their
 * frontend packages; the Core registry only publishes shared capabilities.
 */
export const BUILTIN_TEMPLATE_MANIFESTS: readonly TemplateManifest[] = Object.freeze([
  {
    schemaVersion: 1,
    id: "aura",
    version: "1.0.6",
    defaultMode: "light",
    stylesheet: "aura.css",
    rootClass: "bee-template-aura",
    displayName: "Aura",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard"],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  },
  {
    schemaVersion: 1,
    id: "aura-unstyled",
    version: "1.0.2",
    defaultMode: "light",
    stylesheet: "aura-unstyled.css",
    rootClass: "bee-template-aura-unstyled",
    displayName: "Aura Unstyled",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard"],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  },
  {
    schemaVersion: 1,
    id: "obsidian",
    version: "1.0.2",
    defaultMode: "light",
    stylesheet: "obsidian.css",
    rootClass: "bee-template-obsidian",
    displayName: "Obsidian",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard"],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  }
]);

export function createBuiltinTemplateRegistry(): TemplateRegistry {
  const registry = new TemplateRegistry();
  for (const manifest of BUILTIN_TEMPLATE_MANIFESTS) registry.register(manifest, "builtin");
  return registry;
}
