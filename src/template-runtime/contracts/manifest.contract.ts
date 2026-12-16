import type { TemplateComponentContract } from "./component.contract.js";

export interface TemplateManifest {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly version: string;
  readonly displayName: string;
  readonly runtimeRange: string;
  readonly defaultMode?: "light" | "dark";
  /** Single versioned CSS skin served for the dashboard surface. */
  readonly stylesheet?: string;
  /** Root class applied by the independent Lite browser runtime. */
  readonly rootClass?: string;
  readonly entrypoints: readonly string[];
  readonly layouts: readonly string[];
  readonly components: readonly TemplateComponentContract[];
  readonly slots: readonly string[];
  readonly tokens?: readonly string[];
  readonly stylesheets?: readonly string[];
  readonly assets?: readonly string[];
}

export interface RegisteredTemplate {
  readonly manifest: TemplateManifest;
  readonly status: "installed" | "enabled" | "disabled" | "error";
  readonly source: "builtin" | "package";
}
