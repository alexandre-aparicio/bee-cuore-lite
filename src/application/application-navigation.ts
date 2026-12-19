import type { BeeApplicationNavigationItem } from "../shared/navigation.js";

/**
 * Lite application navigation is independent from template manifests and
 * mirrors the approved page contract without sharing Cuore implementation.
 */
export const LITE_APPLICATION_NAVIGATION: readonly BeeApplicationNavigationItem[] = Object.freeze([
  { id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "⌂" },
  {
    id: "settings",
    label: "Settings",
    icon: "⚙",
    children: [
      { id: "settings-general", label: "General", href: "/dashboard/settings/general" },
      { id: "settings-languages", label: "Idiomas", href: "/dashboard/settings/languages" }
    ]
  }
]);
