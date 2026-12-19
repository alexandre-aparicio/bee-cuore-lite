export const CORE_COMPONENT_PROP_KEYS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  "bee-ui-app-shell": [],
  "bee-ui-topbar": [],
  "bee-ui-sidebar": [],
  "bee-ui-navigation-menu": ["items", "variant", "activeHref"],
  "bee-ui-page": [],
  "bee-ui-page-header": [],
  "bee-ui-breadcrumbs": ["items"],
  "bee-ui-page-title": [],
  "bee-ui-page-description": [],
  "bee-ui-page-identity": ["eyebrow", "title", "description", "headingLevel"],
  "bee-ui-search-field": ["label", "placeholder", "value"],
  "bee-ui-filter-select": ["label", "value", "options"],
  "bee-ui-page-actions": ["startFlex", "endFlex"],
  "bee-ui-action-button": ["label", "loadingLabel", "ariaLabel", "icon", "variant", "type", "iconOnly", "disabled", "loading"],
  "bee-ui-text-input": ["id", "type", "value", "placeholder", "autocomplete", "disabled", "required", "describedBy", "invalid"],
  "bee-ui-textarea": ["id", "rows", "value", "placeholder", "disabled", "required", "describedBy", "invalid"],
  "bee-ui-select": ["id", "value", "options", "disabled", "required", "describedBy", "invalid"],
  "bee-ui-checkbox": ["id", "checked", "disabled", "describedBy", "invalid"],
  "bee-ui-read-only-field": ["label"],
  "bee-ui-form-field": ["label", "forId", "hint", "error", "required"],
  "bee-ui-form-section": ["title", "description"],
  "bee-ui-form-actions": [],
  "bee-ui-form-layout": ["rows"],
  "bee-ui-card": [],
  "bee-ui-panel": [],
  "bee-ui-catalog": ["view"],
  "bee-ui-catalog-card": [],
  "bee-ui-catalog-table": ["columns", "rows", "emptyLabel", "rowKey"],
  "bee-ui-data-list": ["emptyLabel", "trackKey"],
  "bee-ui-tabs": ["ariaLabel", "idPrefix", "tabs", "activeId"],
  "bee-ui-avatar-stack": ["maxVisible", "ariaLabel"],
  "bee-ui-catalog-card-identity": ["title", "subtitle", "version", "hasIcon", "hasActions"],
  "bee-ui-icon": ["name", "size", "strokeWidth"],
  "bee-ui-empty-state": ["title", "description"],
  "bee-ui-loading-state": ["label"],
  "bee-ui-error-state": ["title", "description"],
  "bee-ui-notice": ["tone", "role"],
  "bee-ui-badge": ["tone"],
  "bee-ui-dialog": ["open", "labelledBy", "ariaLabel", "closeOnBackdrop", "closeOnEscape"],
  "bee-ui-pagination": ["page", "pageCount", "totalItems", "pageSize", "showSize", "showInfo", "showControls", "componentOrder", "pageSizeOptions"],
  "bee-ui-notification-center": ["emptyLabel", "maxVisible", "showAllLabel", "markAllReadLabel", "items"]
});

export interface ComponentPropsIssue {
  readonly key: string;
  readonly message: string;
}

const MAX_PROP_DEPTH = 16;
const MAX_ARRAY_ITEMS = 1000;
const MAX_OBJECT_KEYS = 100;
const MAX_STRING_LENGTH = 10000;

function isJsonValue(value: unknown, depth = 0): boolean {
  if (depth > MAX_PROP_DEPTH) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= MAX_STRING_LENGTH;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    return value.length <= MAX_ARRAY_ITEMS && value.every(item => isJsonValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.length <= MAX_OBJECT_KEYS
      && entries.every(([key, item]) => !["__proto__", "prototype", "constructor"].includes(key) && isJsonValue(item, depth + 1));
  }
  return false;
}

/** Validates allowlisted, JSON-safe structural props for shared Core renderers. */
export function validateCoreComponentProps(
  componentId: string,
  props: Readonly<Record<string, unknown>>
): readonly ComponentPropsIssue[] {
  const allowed = CORE_COMPONENT_PROP_KEYS[componentId];
  if (!allowed) return [{ key: "", message: `No props schema is registered for ${componentId}` }];
  const issues: ComponentPropsIssue[] = [];
  if (componentId === "bee-ui-navigation-menu") {
    const variant = props.variant;
    if (variant !== undefined && variant !== "sidebar" && variant !== "horizontal" && variant !== "compact") {
      issues.push({ key: "variant", message: "Navigation menu variant is not supported" });
    }
    const activeHref = props.activeHref;
    if (activeHref !== undefined && (typeof activeHref !== "string" || !activeHref.startsWith("/")
      || activeHref.startsWith("//") || activeHref.includes("\\") || /[\u0000-\u001f]/.test(activeHref))) {
      issues.push({ key: "activeHref", message: "Navigation activeHref must be a safe internal path" });
    }
    const items = props.items;
    if (items !== undefined) {
      const ids = new Set<string>();
      let total = 0;
      const validateItems = (entries: unknown[], depth: number, path: string): void => {
        if (depth > 2 || entries.length > 100) {
          issues.push({ key: "items", message: "Navigation menu nesting or item count exceeds its limit" });
          return;
        }
        entries.forEach((item, index) => {
          total += 1;
          const itemPath = path + "[" + index + "]";
          if (total > 100 || !item || typeof item !== "object" || Array.isArray(item)) {
            issues.push({ key: "items", message: "Navigation item " + itemPath + " is invalid" });
            return;
          }
          const entry = item as Record<string, unknown>;
          const children = entry.children;
          const hasChildren = Array.isArray(children) && children.length > 0;
          const hasHref = typeof entry.href === "string";
          const href = hasHref ? entry.href as string : "";
          const validHref = hasHref && href.startsWith("/") && !href.startsWith("//")
            && !href.includes("\\") && !/[\u0000-\u001f]/.test(href);
          const validId = typeof entry.id === "string" && /^[a-z][a-z0-9-]*$/.test(entry.id) && !ids.has(entry.id);
          const validLabel = typeof entry.label === "string" && Boolean(entry.label.trim()) && entry.label.length <= 120;
          const validIcon = entry.icon === undefined || (typeof entry.icon === "string" && entry.icon.length <= 32);
          const validKeys = Object.keys(entry).every(key => ["id", "label", "href", "icon", "children"].includes(key));
          if (!validId || !validLabel || !validIcon || !validKeys
            || (entry.href !== undefined && !hasHref)
            || (hasChildren ? hasHref || children.length > 30 : !validHref || children !== undefined)) {
            issues.push({ key: "items", message: "Navigation item " + itemPath + " is invalid" });
            return;
          }
          ids.add(entry.id as string);
          if (hasChildren) validateItems(children as unknown[], depth + 1, itemPath + ".children");
        });
      };
      if (!Array.isArray(items)) issues.push({ key: "items", message: "Navigation menu items must be an array" });
      else validateItems(items, 1, "items");
    }
  }
  if (componentId === "bee-ui-pagination") {
    const order = props.componentOrder;
    if (order !== undefined && (!Array.isArray(order) || order.length > 3
      || order.some(item => item !== "controls" && item !== "info" && item !== "size")
      || new Set(order).size !== order.length)) {
      issues.push({ key: "componentOrder", message: "Pagination componentOrder must contain unique controls, info and size parts" });
    }
    const sizes = props.pageSizeOptions;
    if (sizes !== undefined && (!Array.isArray(sizes) || sizes.length > 20
      || sizes.some(item => !Number.isInteger(item) || Number(item) < 1 || Number(item) > 500)
      || new Set(sizes).size !== sizes.length)) {
      issues.push({ key: "pageSizeOptions", message: "Pagination pageSizeOptions must contain unique integers between 1 and 500" });
    }
  }
  for (const [key, value] of Object.entries(props)) {
    if (!allowed.includes(key)) {
      issues.push({ key, message: `Prop is not declared by the component contract: ${key}` });
    } else if (!isJsonValue(value)) {
      issues.push({ key, message: `Prop is not a bounded JSON value: ${key}` });
    }
  }
  return issues;
}
