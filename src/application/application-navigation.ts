import type { BeeApplicationNavigationItem } from "../shared/navigation.js";

export const LITE_APPLICATION_PAGES = Object.freeze({
  dashboard: { id: "dashboard", path: "/dashboard", label: "Dashboard" },
  settings: { id: "settings", path: "/dashboard/settings", label: "Settings" },
  settingsGeneral: { id: "settings-general", path: "/dashboard/settings/general", label: "General" },
  settingsLanguages: { id: "settings-languages", path: "/dashboard/settings/languages", label: "Idiomas" },
  legacyTemplateSettings: { path: "/dashboard/settings/templates" }
});

/**
 * Lite application navigation is independent from template manifests and
 * mirrors the approved page contract without sharing Cuore implementation.
 */
export const LITE_APPLICATION_NAVIGATION: readonly BeeApplicationNavigationItem[] = Object.freeze([
  {
    id: LITE_APPLICATION_PAGES.dashboard.id,
    label: LITE_APPLICATION_PAGES.dashboard.label,
    href: LITE_APPLICATION_PAGES.dashboard.path,
    icon: "⌂"
  },
  {
    id: LITE_APPLICATION_PAGES.settings.id,
    label: LITE_APPLICATION_PAGES.settings.label,
    icon: "⚙",
    children: [
      {
        id: LITE_APPLICATION_PAGES.settingsGeneral.id,
        label: LITE_APPLICATION_PAGES.settingsGeneral.label,
        href: LITE_APPLICATION_PAGES.settingsGeneral.path
      },
      {
        id: LITE_APPLICATION_PAGES.settingsLanguages.id,
        label: LITE_APPLICATION_PAGES.settingsLanguages.label,
        href: LITE_APPLICATION_PAGES.settingsLanguages.path
      }
    ]
  }
]);
