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
    defaultFor: ["dashboard", "public"],
    displayName: "Aura",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard", "public"],
    navigationVariant: "sidebar",
    navigation: [
      { id: "overview", label: "Resumen", href: "/dashboard", icon: "⌂" },
      { id: "tenant-members", label: "Miembros", href: "/dashboard/members", icon: "♙" },
      { id: "public-site", label: "Sitio público", href: "/dashboard/public", icon: "◉" },
      { id: "settings", label: "Configuración", href: "/dashboard/settings", icon: "⚙" }
    ],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  },
  {
    schemaVersion: 1,
    id: "aura-unstyled",
    version: "1.0.2",
    defaultMode: "light",
    displayName: "Aura Unstyled",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard", "public"],
    navigationVariant: "horizontal",
    navigation: [
      { id: "overview", label: "Resumen", href: "/dashboard", icon: "⌂" },
      { id: "tenant-members", label: "Miembros", href: "/dashboard/members", icon: "♙" },
      { id: "public-site", label: "Sitio público", href: "/dashboard/public", icon: "◉" },
      { id: "settings", label: "Configuración", href: "/dashboard/settings", icon: "⚙" }
    ],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  },
  {
    schemaVersion: 1,
    id: "obsidian",
    version: "1.0.2",
    defaultMode: "light",
    displayName: "Obsidian",
    runtimeRange: "^1.0.0",
    entrypoints: ["application"],
    layouts: ["dashboard", "public"],
    navigationVariant: "compact",
    navigation: [
      { id: "overview", label: "Resumen", href: "/dashboard", icon: "⌂" },
      { id: "tenant-members", label: "Miembros", href: "/dashboard/members", icon: "♙" },
      { id: "public-site", label: "Sitio público", href: "/dashboard/public", icon: "◉" },
      { id: "settings", label: "Configuración", href: "/dashboard/settings", icon: "⚙" }
    ],
    components: CORE_COMPONENT_CATALOG,
    slots: ["header", "navigation", "content", "overlays"]
  }
]);

export function createBuiltinTemplateRegistry(): TemplateRegistry {
  const registry = new TemplateRegistry();
  for (const manifest of BUILTIN_TEMPLATE_MANIFESTS) registry.register(manifest, "builtin");
  return registry;
}
