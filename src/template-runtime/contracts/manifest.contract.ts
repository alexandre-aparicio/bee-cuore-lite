import type { TemplateComponentContract } from "./component.contract.js";

export interface TemplateNavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon?: string;
}

export interface TemplateManifest {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly version: string;
  readonly displayName: string;
  readonly runtimeRange: string;
  readonly defaultMode?: "light" | "dark";
  readonly defaultFor?: readonly ("dashboard" | "public")[];
  readonly entrypoints: readonly string[];
  readonly layouts: readonly ("dashboard" | "public")[];
  /** Legacy package metadata only; application navigation is defined outside templates. */
  readonly navigation: readonly TemplateNavigationItem[];
  readonly navigationVariant?: "sidebar" | "horizontal" | "compact";
  readonly components: readonly TemplateComponentContract[];
  readonly slots: readonly string[];
  readonly tokens?: readonly string[];
  readonly stylesheets?: readonly string[];
  readonly assets?: readonly string[];
}

export interface RegisteredTemplate {
  readonly manifest: TemplateManifest;
  readonly status: "installed" | "enabled" | "disabled" | "error" | "uninstalled";
  readonly source: "builtin" | "package";
  readonly stylesheetUrl?: string;
  readonly stylesheetIntegrity?: string;
}
