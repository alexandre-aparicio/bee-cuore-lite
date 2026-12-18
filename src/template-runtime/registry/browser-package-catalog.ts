import type { TemplateRegistry } from "./template-registry.js";
import type { LiteBrowserPackage } from "./template-package-authority.js";

export interface TemplateBrowserPackage extends LiteBrowserPackage {}

export const BUILTIN_TEMPLATE_BROWSER_PACKAGES: readonly TemplateBrowserPackage[] = Object.freeze([
  Object.freeze({ id: "aura", version: "1.0.7", defaultMode: "light", defaultFor: ["dashboard", "public"], navigationVariant: "sidebar", stylesheet: "aura.css", rootClass: "bee-template-aura" }),
  Object.freeze({ id: "aura-unstyled", version: "1.0.2", defaultMode: "light", navigationVariant: "horizontal", stylesheet: "aura-unstyled.css", rootClass: "bee-template-aura-unstyled" }),
  Object.freeze({ id: "obsidian", version: "1.0.2", defaultMode: "light", navigationVariant: "compact", stylesheet: "obsidian.css", rootClass: "bee-template-obsidian" })
]);

export function listBrowserTemplatePackages(registry: TemplateRegistry): readonly TemplateBrowserPackage[] {
  const builtins = BUILTIN_TEMPLATE_BROWSER_PACKAGES.filter(item => {
    const registered = registry.get(item.id, item.version);
    return Boolean(registered && registered.source === "builtin" && registered.status === "enabled");
  });
  const custom: TemplateBrowserPackage[] = registry.list()
    .filter(item => item.source === "package" && item.status === "enabled" && item.stylesheetUrl)
    .map(item => ({
      id: item.manifest.id,
      version: item.manifest.version,
      defaultMode: item.manifest.defaultMode ?? "light",
      defaultFor: item.manifest.defaultFor ?? [],
      navigationVariant: item.manifest.navigationVariant ?? "sidebar",
      stylesheet: `${item.manifest.id}-${item.manifest.version}.css`,
      stylesheetUrl: item.stylesheetUrl,
      stylesheetIntegrity: item.stylesheetIntegrity,
      rootClass: `bee-template-${item.manifest.id}`
    }));
  return Object.freeze([...builtins, ...custom]);
}

export function findBrowserTemplatePackage(
  registry: TemplateRegistry,
  id: string,
  stylesheet: string,
  version: string
): TemplateBrowserPackage | undefined {
  return BUILTIN_TEMPLATE_BROWSER_PACKAGES.find(item => {
    const registered = registry.get(item.id, item.version);
    return Boolean(registered && registered.source === "builtin" && registered.status === "enabled"
      && item.id === id && item.stylesheet === stylesheet && item.version === version);
  });
}
