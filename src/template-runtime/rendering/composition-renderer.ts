import type {
  ComponentCompositionNode,
  TemplateComponentContract,
} from "../contracts/component.contract.js";
import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { getCoreUiRenderer } from "./core-ui-renderer.registry.js";

export interface CompositionRenderContext {
  /** Page-owned data only. It is never inferred from request bodies or template manifests. */
  readonly pageData?: Readonly<Record<string, unknown>>;
  /** Optional stable identity for the owning page; never used as authorization. */
  readonly pageId?: string;
  /** Server-owned data for repeated/structured renderers, keyed by stable composition path. */
  readonly componentData?: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character] ?? character);
}

function safeHref(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")
    || /[\u0000-\u001f]/.test(value)) return null;
  return value;
}

function resolvePath(data: Readonly<Record<string, unknown>> | undefined, path: readonly string[]): unknown {
  let value: unknown = data;
  for (const segment of path) {
    if (!value || typeof value !== "object" || Array.isArray(value)
      || segment === "__proto__" || segment === "prototype" || segment === "constructor") return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  return value;
}

function resolveBindings(
  node: ComponentCompositionNode,
  context: CompositionRenderContext
): Readonly<Record<string, unknown>> {
  const props: Record<string, unknown> = { ...(node.props ?? {}) };
  for (const [key, binding] of Object.entries(node.bindings?.props ?? {})) {
    if (binding.kind === "literal") props[key] = binding.value;
    else {
      const resolved = resolvePath(context.pageData, binding.path);
      if (resolved !== undefined) props[key] = resolved;
      else if (binding.fallback !== undefined) props[key] = binding.fallback;
    }
  }
  return props;
}

function isSafeRenderData(value: unknown, depth = 0): boolean {
  if (depth > 12) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= 10000;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.length <= 1000 && value.every(item => isSafeRenderData(item, depth + 1));
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.length <= 100 && entries.every(([key, item]) =>
      !["__proto__", "prototype", "constructor"].includes(key) && isSafeRenderData(item, depth + 1));
  }
  return false;
}

function textValue(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? escapeHtml(String(value)) : "";
}

function textFor(componentId: string, props: Readonly<Record<string, unknown>>): string {
  const preferred: Readonly<Record<string, readonly string[]>> = {
    "bee-ui-page-title": ["title", "text", "label"],
    "bee-ui-page-description": ["description", "text", "label"],
    "bee-ui-page-identity": ["title", "description", "eyebrow"],
    "bee-ui-action-button": ["label"],
    "bee-ui-read-only-field": ["label", "value"],
    "bee-ui-form-field": ["label"],
    "bee-ui-form-section": ["title", "description"],
    "bee-ui-empty-state": ["title", "description"],
    "bee-ui-loading-state": ["label"],
    "bee-ui-error-state": ["title", "description"],
    "bee-ui-notice": ["text", "label"],
    "bee-ui-catalog-card-identity": ["title", "subtitle", "version"],
    "bee-ui-icon": ["name"]
  };
  const keys = preferred[componentId] ?? ["text", "title", "label", "description"];
  return keys.map(key => textValue(props[key])).filter(Boolean).join(" ");
}

function renderAttributes(componentId: string, props: Readonly<Record<string, unknown>>, node: ComponentCompositionNode, component: TemplateComponentContract): string {
  const attributes: string[] = [];
  const map: Readonly<Record<string, string>> = {
    id: "id", placeholder: "placeholder", value: "value", type: "type",
    rows: "rows", autocomplete: "autocomplete", describedBy: "aria-describedby",
    ariaLabel: "aria-label", labelledBy: "aria-labelledby", invalid: "aria-invalid",
  };
  for (const [key, attribute] of Object.entries(map)) {
    const value = props[key];
    if (value === undefined || value === null || typeof value === "object") continue;
    if (key === "value" && ["bee-ui-textarea", "bee-ui-select", "bee-ui-filter-select"].includes(componentId)) continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      attributes.push(`${attribute}="${escapeHtml(String(value))}"`);
    }
  }
  for (const key of ["required", "disabled", "checked", "multiple"]) {
    if (props[key] === true) attributes.push(key);
  }
  if (props.invalid === true) attributes.push('aria-invalid="true"');
  if (componentId === "bee-ui-action-button" && props.type === undefined) attributes.push('type="button"');
  if (componentId === "bee-ui-text-input" && props.type === undefined) attributes.push('type="text"');
  if (componentId === "bee-ui-checkbox" && props.type === undefined) attributes.push('type="checkbox"');
  if (componentId === "bee-ui-action-button" && props.loading === true) {
    attributes.push("disabled", 'aria-busy="true"');
  }
  if (componentId === "bee-ui-dialog") {
    if (props.open === true) attributes.push('data-bee-open="true"');
    if (props.closeOnEscape === false) attributes.push('data-bee-close-on-escape="false"');
    if (props.closeOnBackdrop === false) attributes.push('data-bee-close-on-backdrop="false"');
  }
  if (typeof props.tone === "string" && ["bee-ui-notice", "bee-ui-badge"].includes(componentId)) {
    attributes.push(`data-tone="${escapeHtml(props.tone)}"`);
  }
  const intents = Object.entries(node.bindings?.actions ?? {}).flatMap(([eventName, intent]) => {
    const event = component.events?.find(item => item.name === eventName);
    if (!event || !/^[a-z][a-z0-9-]{0,79}$/.test(intent.actionId)) return [];
    return [[eventName, {
      actionId: intent.actionId,
      payloadType: event.payloadType,
      forwardEventPayload: intent.forwardEventPayload === true
    }]];
  });
  if (intents.length) attributes.push(`data-bee-intents="${escapeHtml(JSON.stringify(Object.fromEntries(intents)))}"`);
  return attributes.length ? " " + [...new Set(attributes)].join(" ") : "";
}

function renderOptions(value: unknown, selected: unknown): string {
  if (!Array.isArray(value)) return "";
  return value.flatMap(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const option = item as Record<string, unknown>;
    if (typeof option.value !== "string" && typeof option.value !== "number") return [];
    const isSelected = String(option.value) === String(selected);
    return [`<option value="${escapeHtml(String(option.value))}"${isSelected ? " selected" : ""}${option.disabled === true ? " disabled" : ""}>${textValue(option.label ?? option.value)}</option>`];
  }).join("");
}

function renderNavigation(props: Readonly<Record<string, unknown>>): string {
  const items = Array.isArray(props.items) ? props.items : [];
  const activeHref = safeHref(props.activeHref);
  const renderItem = (item: unknown): string => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return "";
    const entry = item as Record<string, unknown>;
    if (typeof entry.id !== "string" || typeof entry.label !== "string") return "";
    const children = Array.isArray(entry.children) ? entry.children : [];
    if (children.length) {
      return '<section class="bee-ui-navigation-menu__group" aria-label="' + escapeHtml(entry.label) + '">'
        + '<div class="bee-ui-navigation-menu__group-label">' + escapeHtml(entry.label) + '</div>'
        + '<div class="bee-ui-navigation-menu__children">' + children.map(renderItem).join("") + '</div></section>';
    }
    const href = safeHref(entry.href);
    if (!href) return "";
    const icon = typeof entry.icon === "string"
      ? '<span aria-hidden="true" class="bee-ui-navigation-menu__icon">' + escapeHtml(entry.icon) + '</span>'
      : "";
    const current = activeHref === href ? ' aria-current="page"' : "";
    return '<a class="bee-ui-navigation-menu__item" href="' + escapeHtml(href) + '" data-menu-item="' + escapeHtml(entry.id) + '"' + current + '>'
      + icon + '<span>' + escapeHtml(entry.label) + '</span></a>';
  };
  const links = items.map(renderItem).join("");
  const variant = props.variant === "horizontal" || props.variant === "compact" ? props.variant : "sidebar";
  return '<nav class="bee-ui-navigation-menu" data-bee-component="bee-ui-navigation-menu" data-navigation-variant="'
    + variant + '" aria-label="Navegación principal">' + links + '</nav>';
}

function renderBreadcrumbs(props: Readonly<Record<string, unknown>>): string {
  const items = Array.isArray(props.items) ? props.items : [];
  const content = items.flatMap((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const entry = item as Record<string, unknown>;
    if (typeof entry.label !== "string") return [];
    const href = safeHref(entry.href);
    const current = entry.current === true || index === items.length - 1;
    const label = escapeHtml(entry.label);
    return [current || !href ? `<span aria-current="page">${label}</span>` : `<a href="${escapeHtml(href)}">${label}</a>`];
  }).join('<span aria-hidden="true">/</span>');
  return `<nav aria-label="Migas de pan" class="bee-ui-breadcrumbs">${content}</nav>`;
}

function renderTable(props: Readonly<Record<string, unknown>>): string {
  const columns = Array.isArray(props.columns) ? props.columns : [];
  const rows = Array.isArray(props.rows) ? props.rows : [];
  const headers = columns.flatMap(column => {
    if (!column || typeof column !== "object" || Array.isArray(column)) return [];
    const item = column as Record<string, unknown>;
    return typeof item.key === "string" ? [`<th scope="col">${textValue(item.label ?? item.key)}</th>`] : [];
  }).join("");
  const body = rows.map(row => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return "";
    const record = row as Record<string, unknown>;
    const rowKey = typeof props.rowKey === "string" ? record[props.rowKey] : undefined;
    return `<tr${rowKey === undefined ? "" : ` data-row-key="${escapeHtml(String(rowKey))}"`}>${columns.map(column => {
      if (!column || typeof column !== "object" || Array.isArray(column)) return "<td></td>";
      const key = (column as Record<string, unknown>).key;
      return `<td>${typeof key === "string" ? textValue(record[key]) : ""}</td>`;
    }).join("")}</tr>`;
  }).join("");
  const empty = rows.length ? "" : `<p class="bee-ui-catalog-table__empty" role="status" aria-live="polite">${textValue(props.emptyLabel ?? "No hay elementos")}</p>`;
  return `<div class="bee-ui-catalog-table"><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table>${empty}</div>`;
}

function renderDataList(props: Readonly<Record<string, unknown>>, templateChildren = ""): string {
  const items = Array.isArray(props.items) ? props.items : [];
  if (templateChildren) {
    const content = items.length ? templateChildren : `<li class="bee-ui-data-list__empty" role="status" aria-live="polite">${textValue(props.emptyLabel ?? "No hay elementos")}</li>`;
    return `<ul class="bee-ui-data-list">${content}</ul>`;
  }
  if (!items.length) return `<ul class="bee-ui-data-list"><li class="bee-ui-data-list__empty" role="status" aria-live="polite">${textValue(props.emptyLabel ?? "No hay elementos")}</li></ul>`;
  const trackKey = typeof props.trackKey === "string" ? props.trackKey : "";
  return `<ul class="bee-ui-data-list">${items.map(item => {
    const record = item && typeof item === "object" && !Array.isArray(item) ? item as Record<string, unknown> : undefined;
    const key = record && trackKey ? record[trackKey] : undefined;
    return `<li${key === undefined ? "" : ` data-track-key="${escapeHtml(String(key))}"`}>${textValue(record ? record.label ?? record.value : item)}</li>`;
  }).join("")}</ul>`;
}

const BEE_UI_ICON_PATHS: Readonly<Record<string, string>> = Object.freeze({
  "activity": '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  "alert-circle": '<circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/>',
  "arrow-left": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  "arrow-right": '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  "bell": '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  "calendar": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  "check": '<path d="m5 12 4 4L19 6"/>',
  "check-circle": '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
  "chevron-down": '<path d="m6 9 6 6 6-6"/>',
  "chevron-left": '<path d="m15 18-6-6 6-6"/>',
  "chevron-right": '<path d="m9 18 6-6-6-6"/>',
  "chevron-up": '<path d="m18 15-6-6-6 6"/>',
  "clock": '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  "download": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  "edit": '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  "external-link": '<path d="M15 3h6v6m-11 5L21 3"/><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/>',
  "file": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
  "filter": '<path d="M4 7h16M7 12h10m-7 5h4"/>',
  "folder": '<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  "home": '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1Z"/>',
  "info": '<circle cx="12" cy="12" r="10"/><path d="M12 11v5m0-9h.01"/>',
  "menu": '<path d="M4 6h16M4 12h16M4 18h16"/>',
  "more-horizontal": '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  "plus": '<path d="M12 5v14m-7-7h14"/>',
  "refresh-cw": '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/>',
  "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  "settings": '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z"/>',
  "trash": '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
  "upload": '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5m5-5v12"/>',
  "user": '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  "x": '<path d="m18 6-12 12M6 6l12 12"/>',
  "x-circle": '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6m0-6 6 6"/>',
  "building2": '<path d="M3 21h18M5 21V5l7-3v19m7 0V9l-7-4"/><path d="M8 8h1m-1 4h1m-1 4h1m7-3h1m-1 4h1"/>',
  "id-card": '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M5 16c.8-1.3 1.8-2 3-2s2.2.7 3 2m4-5h4m-4 3h4"/>',
  "sliders-horizontal": '<path d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M2 14h4m4-6h4m4 8h4"/>',
  "chart-no-axes-combined": '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-5 5"/>',
  "door-open": '<path d="M13 4H6a2 2 0 0 0-2 2v14h13V6a2 2 0 0 0-2-2Z"/><path d="m17 8 4 2v10h-4m-6-8h.01"/>',
  "arrow-right-from-line": '<path d="M3 5v14m7-14v14m-3-7h14m-5-5 5 5-5 5"/>',
  "circle-help": '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3m.1 4h.01"/>',
  "credit-card": '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20m-15 5h3"/>',
  "file-text": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>',
  "globe": '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  "languages": '<path d="m5 8 6 6m-7 0 6-6 2-3M2 5h12M7 2v3m8 13 3-8 3 8m-5-2h4m-8 5 3-3"/>',
  "layout-dashboard": '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="5" rx="1"/><rect x="13" y="10" width="8" height="11" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/>',
  "lock": '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  "log-out": '<path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>',
  "mail": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 7L2 7"/>',
  "moon": '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  "palette": '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.7-3.1 1.8 1.8 0 0 1 1.5-2.9H18a3 3 0 0 0 3-3c0-5-4-9-9-9Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="11" cy="7" r=".8"/><circle cx="16" cy="9" r=".8"/>',
  "plug": '<path d="M12 22v-5m-5-12v5m10-5v5M5 10h14v2a7 7 0 0 1-14 0Z"/>',
  "puzzle": '<path d="M19 13h2v7h-7v-2a2 2 0 1 0-4 0v2H3v-7h2a2 2 0 1 0 0-4H3V3h7v2a2 2 0 1 0 4 0V3h7v7h-2a2 2 0 1 0 0 4Z"/>',
  "server": '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6h.01M7 17h.01m4-11h6m-6 11h6"/>',
  "shield-check": '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  "workflow": '<rect x="3" y="3" width="6" height="6" rx="1"/><rect x="15" y="15" width="6" height="6" rx="1"/><path d="M6 9v3a3 3 0 0 0 3 3h6m0 0-2-2m2 2-2 2"/>',
  "users-round": '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  "history": '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/>',
  "clipboard-list": '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4.5V3h6v1.5M9 11h6m-6 4h6m-6 4h3"/>',
  "eye": '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  "smartphone": '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  "ellipsis": '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
});

const BEE_UI_ICON_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  "circle-user": "user", "chart-no-axes-combined": "chart-no-axes-combined", "trash-2": "trash",
  "door-open": "door-open", "arrow-right-from-line": "arrow-right-from-line",
  "log-out": "log-out", dashboard: "layout-dashboard", organization: "building2",
  company: "building2", teams: "users-round", roles: "shield-check",
  mail: "mail", notifications: "bell", plugins: "puzzle", general: "settings",
  tenants: "building2", integrations: "plug", plans: "credit-card",
  security: "lock", infrastructure: "server", localization: "languages",
  themes: "palette", domains: "globe", documentation: "file-text",
  logout: "log-out", refresh: "refresh-cw", ellipsis: "ellipsis",
  chevronDown: "chevron-down", chevronRight: "chevron-right",
  light: "sun", dark: "moon", help: "circle-help"
});

function renderIcon(props: Readonly<Record<string, unknown>>, children: string, attributes: string): string {
  const name = typeof props.name === "string" ? props.name : "";
  const size = typeof props.size === "number" && Number.isFinite(props.size)
    ? Math.max(12, Math.min(64, Math.round(props.size)))
    : 20;
  const strokeWidth = typeof props.strokeWidth === "number" && Number.isFinite(props.strokeWidth)
    ? Math.max(1, Math.min(3, props.strokeWidth))
    : 1.8;
  const paths = BEE_UI_ICON_PATHS[name] ?? BEE_UI_ICON_PATHS[BEE_UI_ICON_ALIASES[name]] ?? BEE_UI_ICON_PATHS["circle-help"];
  const graphic = paths
    ? `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
    : `<span class="bee-ui-icon__fallback" aria-hidden="true">${textValue(name.slice(0, 1) || "?")}</span>`;
  return `<span class="bee-ui-icon" data-bee-component="bee-ui-icon" role="img" aria-label="${textValue(name || "Icono")}"${attributes}>${graphic}${children}</span>`;
}

function renderSpecial(
  componentId: string,
  tag: string,
  props: Readonly<Record<string, unknown>>,
  attributes: string,
  children: string,
  slotParts: Readonly<Record<string, string>> = {}
): string | null {
  if (componentId === "bee-ui-app-shell") return `<div class="bee-ui-app-shell" data-bee-component="bee-ui-app-shell"${attributes}>${children}</div>`;
  if (componentId === "bee-ui-topbar") return `<header class="bee-ui-topbar" data-bee-component="bee-ui-topbar"${attributes}>${children}</header>`;
  if (componentId === "bee-ui-sidebar") return `<aside class="bee-ui-sidebar" data-bee-component="bee-ui-sidebar"${attributes}>${children}</aside>`;
  if (componentId === "bee-ui-page") return `<main id="bee-main-content" class="bee-ui-page" data-bee-component="bee-ui-page"${attributes}>${children}</main>`;
  if (componentId === "bee-ui-page-header") return `<header class="bee-ui-page-header" data-bee-component="bee-ui-page-header"${attributes}>${children}</header>`;
  if (componentId === "bee-ui-page-actions") {
    const justify = props.startFlex === true && props.endFlex === true ? "space-between"
      : props.endFlex === true ? "flex-end" : "flex-start";
    return `<div class="bee-ui-page-actions" data-bee-component="bee-ui-page-actions" style="justify-content:${justify}"${attributes}>${children}</div>`;
  }
  if (componentId === "bee-ui-form-actions") return `<div class="bee-ui-form-actions" data-bee-component="bee-ui-form-actions"${attributes}>${children}</div>`;
  if (componentId === "bee-ui-form-layout") {
    return `<div class="bee-ui-form-layout" data-bee-component="bee-ui-form-layout"${attributes}>${children}</div>`;
  }
  if (componentId === "bee-ui-form-field") {
    const existingControlId = children.match(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/i)?.[1];
    const requestedControlId = typeof props.forId === "string" && /^[A-Za-z][A-Za-z0-9_:.-]{0,127}$/.test(props.forId)
      ? props.forId
      : existingControlId ?? (typeof props.id === "string" && /^[A-Za-z][A-Za-z0-9_:.-]{0,120}$/.test(props.id) ? props.id + "-control" : null);
    const fieldId = requestedControlId ?? null;
    const hintId = fieldId && typeof props.hint === "string" ? fieldId + "-hint" : null;
    const errorId = fieldId && typeof props.error === "string" ? fieldId + "-error" : null;
    const describedBy = [typeof props.describedBy === "string" ? props.describedBy : "", hintId ?? "", errorId ?? ""]
      .filter(Boolean).join(" ");
    let control = children;
    if (control.startsWith('<label class="bee-ui-checkbox">') && control.endsWith("</label>")) {
      control = '<span class="bee-ui-checkbox">' + control.slice('<label class="bee-ui-checkbox">'.length, -8) + "</span>";
    }
    if (fieldId) {
      control = control.replace(/<(input|select|textarea)\b([^>]*)>/i, (_match, tag, rawAttributes) => {
        let nextAttributes = rawAttributes;
        if (/\bid="[^"]*"/.test(nextAttributes)) nextAttributes = nextAttributes.replace(/\bid="[^"]*"/, `id="${escapeHtml(fieldId)}"`); else nextAttributes += ` id="${escapeHtml(fieldId)}"`;
        if (describedBy) { const current = nextAttributes.match(/\baria-describedby="([^"]*)"/)?.[1] ?? ""; const merged = [...new Set((current + " " + describedBy).trim().split(/\s+/).filter(Boolean))].join(" "); if (/\baria-describedby=/.test(nextAttributes)) nextAttributes = nextAttributes.replace(/\baria-describedby="[^"]*"/, `aria-describedby="${escapeHtml(merged)}"`); else nextAttributes += ` aria-describedby="${escapeHtml(merged)}"`; }
        if (props.invalid === true || typeof props.error === "string") {
          if (/\baria-invalid=/.test(nextAttributes)) nextAttributes = nextAttributes.replace(/\baria-invalid="[^"]*"/, 'aria-invalid="true"');
          else nextAttributes += ' aria-invalid="true"';
        }
        return `<${tag}${nextAttributes}>`;
      });
    }
    const hint = typeof props.hint === "string" ? `<small${hintId ? ` id="${escapeHtml(hintId)}"` : ""} class="bee-ui-form-field__hint">${textValue(props.hint)}</small>` : "";
    const error = typeof props.error === "string" ? `<small${errorId ? ` id="${escapeHtml(errorId)}"` : ""} class="bee-ui-form-field__error" role="alert" aria-live="assertive">${textValue(props.error)}</small>` : "";
    const required = props.required === true ? '<span aria-hidden="true"> *</span>' : "";
    const labelFor = fieldId ? ` for="${escapeHtml(fieldId)}"` : "";
    return `<div class="bee-ui-form-field" data-bee-component="bee-ui-form-field"${attributes}><label${labelFor}>${textValue(props.label)}${required}</label>${control}${hint}${error}</div>`;
  }
  if (componentId === "bee-ui-form-section") return `<fieldset class="bee-ui-form-section" data-bee-component="bee-ui-form-section"${attributes}><legend>${textValue(props.title)}</legend>${typeof props.description === "string" ? `<p>${textValue(props.description)}</p>` : ""}${children}</fieldset>`;
  if (componentId === "bee-ui-card" || componentId === "bee-ui-panel" || componentId === "bee-ui-catalog" || componentId === "bee-ui-catalog-card") {
    const view = componentId === "bee-ui-catalog" && ["grid", "list", "table"].includes(String(props.view)) ? String(props.view) : "";
    return `<section class="${componentId}${view ? ` ${componentId}--${view}` : ""}" data-bee-component="${componentId}"${view ? ` data-view="${view}"` : ""}${attributes}>${children}</section>`;
  }
  if (componentId === "bee-ui-page-identity") {
    const level = Number.isInteger(props.headingLevel) ? Math.max(1, Math.min(6, Number(props.headingLevel))) : 1;
    return `<section class="bee-ui-page-identity" data-bee-component="bee-ui-page-identity"${attributes}>${typeof props.eyebrow === "string" ? `<p class="bee-ui-page-identity__eyebrow">${textValue(props.eyebrow)}</p>` : ""}${typeof props.title === "string" ? `<h${level}>${textValue(props.title)}</h${level}>` : ""}${typeof props.description === "string" ? `<p>${textValue(props.description)}</p>` : ""}${children}</section>`;
  }
  if (componentId === "bee-ui-catalog-card-identity") {
    return `<header class="bee-ui-catalog-card-identity" data-bee-component="bee-ui-catalog-card-identity" data-has-icon="${props.hasIcon === true}" data-has-actions="${props.hasActions === true}"${attributes}><strong>${textValue(props.title)}</strong>${typeof props.subtitle === "string" ? `<span>${textValue(props.subtitle)}</span>` : ""}${typeof props.version === "string" ? `<small>${textValue(props.version)}</small>` : ""}${children}</header>`;
  }
  if (componentId === "bee-ui-read-only-field") return `<output class="bee-ui-read-only-field" data-bee-component="bee-ui-read-only-field"${attributes}>${textFor(componentId, props)}${children}</output>`;
  if (componentId === "bee-ui-badge") return `<span class="bee-ui-badge" data-bee-component="bee-ui-badge"${attributes}>${textValue(props.label ?? props.value ?? props.tone)}${children}</span>`;
  if (componentId === "bee-ui-icon") return renderIcon(props, children, attributes);
  if (componentId === "bee-ui-empty-state") return `<section class="bee-ui-empty-state" data-bee-component="bee-ui-empty-state" role="status" aria-live="polite"${attributes}><h2>${textValue(props.title)}</h2><p>${textValue(props.description)}</p>${children}</section>`;
  if (componentId === "bee-ui-loading-state") return `<p class="bee-ui-loading-state" data-bee-component="bee-ui-loading-state" role="status" aria-live="polite"${attributes}>${textValue(props.label ?? "Cargando…")}${children}</p>`;
  if (componentId === "bee-ui-error-state") return `<section class="bee-ui-error-state" data-bee-component="bee-ui-error-state" role="alert"${attributes}><h2>${textValue(props.title ?? "Se ha producido un error")}</h2><p>${textValue(props.description)}</p>${children}</section>`;
  if (componentId === "bee-ui-notice") { const role = props.role === "alert" ? "alert" : props.role === "note" ? "note" : "status"; const live = role === "alert" ? "assertive" : role === "status" ? "polite" : "off"; return `<aside class="bee-ui-notice" data-bee-component="bee-ui-notice" role="${role}" aria-live="${live}"${attributes}>${textValue(props.text ?? props.label)}${children}</aside>`; }
  if (componentId === "bee-ui-navigation-menu") return renderNavigation(props);
  if (componentId === "bee-ui-breadcrumbs") return renderBreadcrumbs(props);
  if (componentId === "bee-ui-catalog-table") return renderTable(props);
  if (componentId === "bee-ui-data-list") return renderDataList(props, children);
  if (componentId === "bee-ui-avatar-stack") {
    const items = Array.isArray(props.items) ? props.items : [];
    const limit = Number.isInteger(props.maxVisible) && Number(props.maxVisible) > 0 ? Number(props.maxVisible) : 5;
    const avatars = items.slice(0, limit).flatMap(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const entry = item as Record<string, unknown>;
      const label = typeof entry.label === "string" ? entry.label : typeof entry.name === "string" ? entry.name : "";
      if (!label) return [];
      const initials = label.trim().split(/\\s+/).slice(0, 2).map(part => part[0] ?? "").join("").toUpperCase();
      return [`<span class="bee-ui-avatar-stack__avatar" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${escapeHtml(initials)}</span>`];
    }).join("");
    return `<div class="bee-ui-avatar-stack" data-bee-component="bee-ui-avatar-stack" role="group" aria-label="${textValue(props.ariaLabel ?? "Participantes")}"${attributes}>${avatars}</div>`;
  }
  if (componentId === "bee-ui-filter-select" || componentId === "bee-ui-select") {
    const select = `<select${attributes} class="${componentId}" data-bee-component="${componentId}">${renderOptions(props.options, props.value)}${children}</select>`;
    return componentId === "bee-ui-filter-select" && typeof props.label === "string"
      ? `<label class="bee-ui-filter-select"><span>${textValue(props.label)}</span>${select}</label>`
      : select;
  }
  if (componentId === "bee-ui-tabs") {
    const items = Array.isArray(props.tabs) ? props.tabs : Array.isArray(props.items) ? props.items : [];
    const buttons = items.flatMap(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const entry = item as Record<string, unknown>;
      if (typeof entry.id !== "string" || typeof entry.label !== "string") return [];
      const active = entry.active === true || entry.id === props.activeId;
      const prefix = typeof props.idPrefix === "string" && /^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(props.idPrefix) ? props.idPrefix : "bee-tab";
      return [`<button type="button" id="${escapeHtml(prefix)}-${escapeHtml(entry.id)}" role="tab" aria-selected="${active ? "true" : "false"}" tabindex="${active ? "0" : "-1"}" data-tab-id="${escapeHtml(entry.id)}">${escapeHtml(entry.label)}</button>`];
    }).join("");
    return `<nav class="bee-ui-tabs" data-bee-component="bee-ui-tabs" aria-label="${textValue(props.ariaLabel ?? "Pestañas")}"${attributes}><div role="tablist" data-tab-prefix="${escapeHtml(String(props.idPrefix ?? "bee-tab"))}">${buttons}</div></nav>`;
  }
  if (componentId === "bee-ui-pagination") {
    const current = Number.isInteger(props.page) ? Number(props.page) : 1;
    const pageCount = props.pageCount ?? props.totalPages;
    const total = Number.isInteger(pageCount) ? Number(pageCount) : 1;
    const showControls = props.showControls !== false;
    const showInfo = props.showInfo !== false;
    const showSize = props.showSize !== false;
    const pageSize = Number.isInteger(props.pageSize) ? Number(props.pageSize) : 10;
    const totalItems = Number.isInteger(props.totalItems) && Number(props.totalItems) >= 0 ? Number(props.totalItems) : 0;
    const firstItem = totalItems === 0 ? 0 : (current - 1) * pageSize + 1;
    const lastItem = Math.min(current * pageSize, totalItems);
    const sizes = Array.isArray(props.pageSizeOptions)
      ? props.pageSizeOptions.filter(size => Number.isInteger(size) && Number(size) > 0 && Number(size) <= 500)
      : [10, 25, 50, 100];
    const defaults: Readonly<Record<string, string>> = {
      controls: showControls ? `<button type="button" data-page="${Math.max(1,current-1)}"${current <= 1 ? " disabled" : ""}>Anterior</button><span>${current} / ${total}</span><button type="button" data-page="${Math.min(total,current+1)}"${current >= total ? " disabled" : ""}>Siguiente</button>` : "",
      info: showInfo ? `<span aria-live="polite">${firstItem}–${lastItem} de ${totalItems}</span>` : "",
      size: showSize ? `<label>Tamaño de página<select data-page-size>${sizes.map(value => `<option value="${value}"${value === pageSize ? " selected" : ""}>${value}</option>`).join("")}</select></label>` : ""
    };
    const order = Array.isArray(props.componentOrder)
      ? props.componentOrder.filter((part, index, all): part is string => typeof part === "string" && ["controls", "info", "size"].includes(part) && all.indexOf(part) === index)
      : ["size", "info", "controls"];
    const renderedParts = order.map(part => slotParts[part] ?? defaults[part]).join("");
    return `<nav class="bee-ui-pagination" data-bee-component="bee-ui-pagination" aria-label="Paginación"${attributes}>${renderedParts}</nav>`;
  }
  if (componentId === "bee-ui-notification-center") {
    const items = Array.isArray(props.items) ? props.items : [];
    const limit = Number.isInteger(props.maxVisible) && Number(props.maxVisible) > 0 ? Number(props.maxVisible) : 10;
    const list = items.slice(0, limit).map(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return "";
      const entry = item as Record<string, unknown>;
      const id = typeof entry.id === "string" || typeof entry.id === "number" ? String(entry.id) : "";
      if (!id) return "";
      return `<li data-notification-id="${escapeHtml(id)}"><div><strong>${textValue(entry.title)}</strong><p>${textValue(entry.description)}</p></div><button type="button" data-notification-id="${escapeHtml(id)}" aria-label="Abrir notificación">${textValue(entry.actionLabel ?? "Ver")}</button><button type="button" data-notification-id="${escapeHtml(id)}" aria-label="Marcar notificación como leída">${textValue(entry.markReadLabel ?? "Marcar leída")}</button></li>`;
    }).join("");
    const empty = list ? "" : `<p class="bee-ui-notification-center__empty" role="status" aria-live="polite">${textValue(props.emptyLabel ?? "No hay notificaciones")}</p>`;
    return `<section class="bee-ui-notification-center" data-bee-component="bee-ui-notification-center" role="region" aria-label="Notificaciones"${attributes}><ul>${list}</ul>${empty}<footer><button type="button" data-notification-show-all>${textValue(props.showAllLabel ?? "Ver todas")}</button><button type="button" data-notification-mark-all>${textValue(props.markAllReadLabel ?? "Marcar todas como leídas")}</button></footer>${children}</section>`;
  }
  if (componentId === "bee-ui-dialog") {
    return `<dialog class="bee-ui-dialog" data-bee-component="bee-ui-dialog"${attributes}>${children}<button type="button" data-bee-dialog-close aria-label="Cerrar diálogo">Cerrar</button></dialog>`;
  }
  if (componentId === "bee-ui-checkbox") {
    return `<label class="bee-ui-checkbox"><input data-bee-component="bee-ui-checkbox"${attributes}>${children}</label>`;
  }
  if (componentId === "bee-ui-search-field") {
    return `<label class="bee-ui-search-field"><span>${textValue(props.label ?? "Buscar")}</span><input type="search" class="bee-ui-search-field__input" data-bee-component="bee-ui-search-field"${attributes}></label>`;
  }
  if (componentId === "bee-ui-action-button") {
    const label = props.loading === true && typeof props.loadingLabel === "string" ? escapeHtml(props.loadingLabel) : textFor(componentId, props);
    const variant = ["primary", "secondary", "tertiary", "danger", "ghost"].includes(String(props.variant)) ? String(props.variant) : "primary";
    const icon = typeof props.icon === "string" ? renderIcon({ name: props.icon, size: 16 }, "", "") : "";
    const content = `${icon}<span${props.iconOnly === true ? ' class="bee-ui-visually-hidden"' : ' class="bee-ui-action-button__label"'}>${label}</span>${children}`;
    return `<button class="bee-ui-action-button bee-ui-action-button--${variant} tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-md tw:px-3 tw:py-2 tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2" data-bee-component="bee-ui-action-button"${attributes}>${content}</button>`;
  }
  if (tag === "input") return `<input class="${componentId}" data-bee-component="${componentId}"${attributes}>`;
  if (tag === "textarea") return `<textarea class="${componentId}" data-bee-component="${componentId}"${attributes}>${textValue(props.value)}${children}</textarea>`;
  return null;
}

/**
 * Accessible, local fallback used when a validated composition cannot be rendered.
 * The message is intentionally fixed: internal exceptions and stacks never reach HTML.
 */
export function renderCompositionFallbackToHtml(): string {
  return '<section class="bee-ui-error-state" data-bee-composition-fallback role="alert" tabindex="-1">'
    + '<h2>No se pudo mostrar esta sección</h2>'
    + '<p>La composición no está disponible en este momento. Puedes volver a intentarlo.</p>'
    + '<button type="button" data-bee-fallback-retry>Reintentar</button>'
    + '</section>';
}

export function renderCompositionToHtml(
  root: ComponentCompositionNode,
  manifest: TemplateManifest,
  context: CompositionRenderContext = {}
): string {
  const components = new Map<string, TemplateComponentContract>(manifest.components.map(item => [item.id, item]));

  const renderNode = (node: ComponentCompositionNode, renderContext: CompositionRenderContext, nodePath: string): string => {
    const component = components.get(node.componentId);
    const renderer = getCoreUiRenderer(node.componentId);
    if (!component || !renderer) return "";
    const supplementalKeys: Readonly<Record<string, readonly string[]>> = {
      "bee-ui-catalog-table": ["columns", "rows"],
      "bee-ui-form-layout": ["rows"],
      "bee-ui-data-list": ["items"],
      "bee-ui-avatar-stack": ["items"],
      "bee-ui-notification-center": ["items"],
      "bee-ui-tabs": ["tabs", "items", "activeId"],
      "bee-ui-pagination": ["page", "pageCount", "totalPages", "totalItems", "pageSize", "pageSizeOptions", "componentOrder", "showSize", "showInfo", "showControls"]
    };
    const supplemental = renderContext.componentData?.[nodePath] ?? {};
    const allowedSupplemental = new Set(supplementalKeys[node.componentId] ?? []);
    const safeSupplemental = Object.fromEntries(Object.entries(supplemental)
      .filter(([key, value]) => allowedSupplemental.has(key) && isSafeRenderData(value)));
    const props = { ...resolveBindings(node, renderContext), ...safeSupplemental };
    const attributes = renderAttributes(node.componentId, props, node, component);
    const slots = Object.entries(node.slots ?? {});
    const slotParts: Record<string, string> = {};
    const children = slots.map(([slot, nodes]) => {
      const contract = component.slotContracts?.find(item => item.name === slot);
      if (!contract || !Array.isArray(nodes)) return "";
      if (contract.mode === "projection") {
        const projected = nodes.map((child, index) => renderNode(child, renderContext, `${nodePath}.slots.${slot}[${index}]`)).join("");
        return `<div data-bee-slot="${escapeHtml(slot)}" data-bee-slot-mode="projection">${projected}</div>`;
      }
      if (contract.mode === "template") {
        if (node.componentId === "bee-ui-form-layout" && contract.input === "templates") {
          const rows = Array.isArray(props.rows) ? props.rows.slice(0, 1000) : [];
          return rows.map((row, rowIndex) => {
            if (!row || typeof row !== "object" || Array.isArray(row)) return "";
            const record = row as Record<string, unknown>;
            const fields = Array.isArray(record.fields) ? record.fields : [];
            const columns = Number.isInteger(record.columns) && Number(record.columns) >= 1 && Number(record.columns) <= 4
              ? Number(record.columns) : 1;
            const renderedFields = fields.map((field, fieldIndex) => {
              if (typeof field !== "string") return "";
              const templateIndex = nodes.findIndex(child => child.slotKey === field);
              if (templateIndex < 0) return "";
              return renderNode(nodes[templateIndex], renderContext,
                `${nodePath}.slots.${slot}[${templateIndex}].rows[${rowIndex}].fields[${fieldIndex}]`);
            }).join("");
            const rowId = typeof record.id === "string" ? ` data-row-id="${escapeHtml(record.id)}"` : "";
            return `<div class="bee-ui-form-layout__row" data-bee-slot="${escapeHtml(slot)}" data-bee-slot-mode="template"${rowId} style="grid-template-columns:repeat(${columns},minmax(0,1fr))">${renderedFields}</div>`;
          }).join("");
        }
        if (node.componentId === "bee-ui-data-list" && contract.input === "itemTemplate") {
          const items = Array.isArray(props.items) ? props.items.slice(0, 1000) : [];
          const template = nodes[0];
          if (!template) return "";
          const trackKey = typeof props[contract.keyProp] === "string" ? String(props[contract.keyProp]) : "";
          return items.map((item, index) => {
            const record = item && typeof item === "object" && !Array.isArray(item)
              ? item as Record<string, unknown> : undefined;
            const key = record && trackKey ? record[trackKey] : undefined;
            const scopedData = Object.assign(Object.create(null), renderContext.pageData ?? {}, { item, index })
              as Readonly<Record<string, unknown>>;
            const html = renderNode(template, { ...renderContext, pageData: scopedData },
              `${nodePath}.slots.${slot}[0].items[${index}]`);
            const keyAttribute = key === undefined ? "" : ` data-track-key="${escapeHtml(String(key))}"`;
            return `<li data-bee-slot="${escapeHtml(slot)}" data-bee-slot-mode="template"${keyAttribute}>${html}</li>`;
          }).join("");
        }
        return "";
      }
      const order = resolvePath(renderContext.pageData, [contract.input])
        ?? resolvePath(props, [contract.input]);
      const enabled = Array.isArray(order) ? order.includes(contract.value) : order === contract.value;
      if (!enabled) return "";
      const part = nodes.map((child, index) => renderNode(child, renderContext, `${nodePath}.slots.${slot}[${index}]`)).join("");
      const renderedPart = `<div data-bee-slot="${escapeHtml(slot)}" data-bee-slot-mode="part" data-bee-part="${escapeHtml(contract.value)}">${part}</div>`;
      slotParts[contract.value] = renderedPart;
      return renderedPart;
    }).join("");
    const special = renderSpecial(node.componentId, renderer.tag, props, attributes, children, slotParts);
    if (special !== null) return special;
    const text = textFor(node.componentId, props);
    if (renderer.voidElement) return `<${renderer.tag} class="${node.componentId}" data-bee-component="${escapeHtml(node.componentId)}"${attributes}>`;
    return `<${renderer.tag} class="${node.componentId}" data-bee-component="${escapeHtml(node.componentId)}"${attributes}>${text}${children}</${renderer.tag}>`;
  };

  return renderNode(root, context, "root");
}
