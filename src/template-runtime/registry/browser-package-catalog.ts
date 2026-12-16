import type { TemplateRegistry } from "./template-registry.js";

export interface TemplateBrowserPackage {
  readonly id: string;
  readonly version: string;
  readonly defaultMode: "light" | "dark";
  readonly navigationVariant: "sidebar" | "horizontal" | "compact";
  readonly stylesheet: string;
  readonly rootClass: string;
}

/**
 * Lite's browser presentation metadata is deliberately separate from the
 * shared server manifest contract. The CSS files remain local to this repo.
 */
export const BUILTIN_TEMPLATE_BROWSER_PACKAGES: readonly TemplateBrowserPackage[] = Object.freeze([
  Object.freeze({
    id: "aura",
    version: "1.0.6",
    defaultMode: "light",
    navigationVariant: "sidebar",
    stylesheet: "aura.css",
    rootClass: "bee-template-aura"
  }),
  Object.freeze({
    id: "aura-unstyled",
    version: "1.0.2",
    defaultMode: "light",
    navigationVariant: "horizontal",
    stylesheet: "aura-unstyled.css",
    rootClass: "bee-template-aura-unstyled"
  }),
  Object.freeze({
    id: "obsidian",
    version: "1.0.2",
    defaultMode: "light",
    navigationVariant: "compact",
    stylesheet: "obsidian.css",
    rootClass: "bee-template-obsidian"
  })
]);

export function listBrowserTemplatePackages(registry: TemplateRegistry): readonly TemplateBrowserPackage[] {
  return BUILTIN_TEMPLATE_BROWSER_PACKAGES.filter(browserPackage => {
    const registered = registry.get(browserPackage.id, browserPackage.version);
    return Boolean(
      registered &&
      registered.source === "builtin" &&
      registered.status !== "disabled" &&
      registered.status !== "error" &&
      (registered.manifest.defaultMode ?? "light") === browserPackage.defaultMode &&
      (registered.manifest.navigationVariant ?? "sidebar") === browserPackage.navigationVariant
    );
  });
}

export function findBrowserTemplatePackage(
  registry: TemplateRegistry,
  id: string,
  stylesheet: string,
  version: string
): TemplateBrowserPackage | undefined {
  return listBrowserTemplatePackages(registry).find(browserPackage =>
    browserPackage.id === id &&
    browserPackage.stylesheet === stylesheet &&
    browserPackage.version === version
  );
}
