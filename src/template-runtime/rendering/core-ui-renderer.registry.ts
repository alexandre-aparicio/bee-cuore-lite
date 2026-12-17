import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";

export interface CoreUiRendererDefinition {
  readonly id: string;
  readonly tag: string;
  readonly voidElement?: boolean;
  readonly renderer: "container" | "text" | "input" | "select" | "button" | "navigation" | "table" | "list" | "tabs" | "pagination" | "dialog" | "notifications";
}

/**
 * Lite's independent server-renderer registry. Each neutral Bee UI contract has
 * an explicit semantic HTML renderer; templates contribute CSS, never markup logic.
 */
const DEFINITIONS: readonly CoreUiRendererDefinition[] = [
  { id: "bee-ui-app-shell", tag: "div", renderer: "container" },
  { id: "bee-ui-topbar", tag: "header", renderer: "container" },
  { id: "bee-ui-sidebar", tag: "aside", renderer: "container" },
  { id: "bee-ui-navigation-menu", tag: "nav", renderer: "navigation" },
  { id: "bee-ui-page", tag: "main", renderer: "container" },
  { id: "bee-ui-page-header", tag: "header", renderer: "container" },
  { id: "bee-ui-breadcrumbs", tag: "nav", renderer: "navigation" },
  { id: "bee-ui-page-title", tag: "h1", renderer: "text" },
  { id: "bee-ui-page-description", tag: "p", renderer: "text" },
  { id: "bee-ui-page-identity", tag: "section", renderer: "container" },
  { id: "bee-ui-search-field", tag: "input", renderer: "input", voidElement: true },
  { id: "bee-ui-filter-select", tag: "select", renderer: "select" },
  { id: "bee-ui-page-actions", tag: "div", renderer: "container" },
  { id: "bee-ui-action-button", tag: "button", renderer: "button" },
  { id: "bee-ui-text-input", tag: "input", renderer: "input", voidElement: true },
  { id: "bee-ui-textarea", tag: "textarea", renderer: "input" },
  { id: "bee-ui-select", tag: "select", renderer: "select" },
  { id: "bee-ui-checkbox", tag: "input", renderer: "input", voidElement: true },
  { id: "bee-ui-read-only-field", tag: "output", renderer: "text" },
  { id: "bee-ui-form-field", tag: "label", renderer: "container" },
  { id: "bee-ui-form-section", tag: "fieldset", renderer: "container" },
  { id: "bee-ui-form-actions", tag: "div", renderer: "container" },
  { id: "bee-ui-form-layout", tag: "div", renderer: "container" },
  { id: "bee-ui-card", tag: "section", renderer: "container" },
  { id: "bee-ui-panel", tag: "section", renderer: "container" },
  { id: "bee-ui-catalog", tag: "section", renderer: "container" },
  { id: "bee-ui-catalog-card", tag: "article", renderer: "container" },
  { id: "bee-ui-catalog-card-identity", tag: "header", renderer: "text" },
  { id: "bee-ui-icon", tag: "span", renderer: "text" },
  { id: "bee-ui-catalog-table", tag: "div", renderer: "table" },
  { id: "bee-ui-data-list", tag: "ul", renderer: "list" },
  { id: "bee-ui-tabs", tag: "nav", renderer: "tabs" },
  { id: "bee-ui-avatar-stack", tag: "div", renderer: "list" },
  { id: "bee-ui-empty-state", tag: "section", renderer: "container" },
  { id: "bee-ui-loading-state", tag: "p", renderer: "text" },
  { id: "bee-ui-error-state", tag: "section", renderer: "container" },
  { id: "bee-ui-notice", tag: "aside", renderer: "container" },
  { id: "bee-ui-badge", tag: "span", renderer: "text" },
  { id: "bee-ui-dialog", tag: "dialog", renderer: "dialog" },
  { id: "bee-ui-pagination", tag: "nav", renderer: "pagination" },
  { id: "bee-ui-notification-center", tag: "section", renderer: "notifications" }
];

const catalogIds = new Set(CORE_COMPONENT_CATALOG.map(component => component.id));
const definitions = new Map(DEFINITIONS.map(definition => [definition.id, Object.freeze(definition)]));
if (definitions.size !== catalogIds.size
  || [...catalogIds].some(id => !definitions.has(id))
  || [...definitions.keys()].some(id => !catalogIds.has(id))) {
  throw new Error("Lite Bee UI renderer registry must match the canonical component catalog exactly");
}

export const CORE_UI_RENDERER_REGISTRY: ReadonlyMap<string, CoreUiRendererDefinition> = definitions;

export function getCoreUiRenderer(componentId: string): CoreUiRendererDefinition | undefined {
  return CORE_UI_RENDERER_REGISTRY.get(componentId);
}
