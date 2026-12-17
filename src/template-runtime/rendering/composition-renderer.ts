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
    role: "role"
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
  const links = items.flatMap(item => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const entry = item as Record<string, unknown>;
    const href = safeHref(entry.href);
    if (typeof entry.id !== "string" || typeof entry.label !== "string" || !href) return [];
    const icon = typeof entry.icon === "string" ? `<span aria-hidden="true">${escapeHtml(entry.icon)}</span>` : "";
    return [`<a class="bee-ui-navigation-menu__item" href="${escapeHtml(href)}" data-menu-item="${escapeHtml(entry.id)}">${icon}<span>${escapeHtml(entry.label)}</span></a>`];
  }).join("");
  const variant = ["horizontal", "compact"].includes(String(props.variant)) ? props.variant : "sidebar";
  return `<nav class="bee-ui-navigation-menu" data-bee-component="bee-ui-navigation-menu" data-navigation-variant="${variant}" aria-label="Navegación principal">${links}</nav>`;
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
    return `<tr>${columns.map(column => {
      if (!column || typeof column !== "object" || Array.isArray(column)) return "<td></td>";
      const key = (column as Record<string, unknown>).key;
      return `<td>${typeof key === "string" ? textValue(record[key]) : ""}</td>`;
    }).join("")}</tr>`;
  }).join("");
  const empty = rows.length ? "" : `<p class="bee-ui-catalog-table__empty">${textValue(props.emptyLabel ?? "No hay elementos")}</p>`;
  return `<div class="bee-ui-catalog-table"><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table>${empty}</div>`;
}

function renderDataList(props: Readonly<Record<string, unknown>>, templateChildren = ""): string {
  const items = Array.isArray(props.items) ? props.items : [];
  if (!items.length && templateChildren) return `<ul class="bee-ui-data-list">${templateChildren}</ul>`;
  if (!items.length) return `<ul class="bee-ui-data-list"><li>${textValue(props.emptyLabel ?? "No hay elementos")}</li></ul>`;
  return `<ul class="bee-ui-data-list">${items.map(item => `<li>${textValue(item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>).label ?? (item as Record<string, unknown>).value : item)}</li>`).join("")}</ul>`;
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
  if (componentId === "bee-ui-page") return `<main class="bee-ui-page" data-bee-component="bee-ui-page"${attributes}>${children}</main>`;
  if (componentId === "bee-ui-page-header") return `<header class="bee-ui-page-header" data-bee-component="bee-ui-page-header"${attributes}>${children}</header>`;
  if (componentId === "bee-ui-page-actions") return `<div class="bee-ui-page-actions" data-bee-component="bee-ui-page-actions"${attributes}>${children}</div>`;
  if (componentId === "bee-ui-form-actions") return `<div class="bee-ui-form-actions" data-bee-component="bee-ui-form-actions"${attributes}>${children}</div>`;
  if (componentId === "bee-ui-form-layout") return `<div class="bee-ui-form-layout" data-bee-component="bee-ui-form-layout"${attributes}>${children}</div>`;
  if (componentId === "bee-ui-form-field") {
    const hint = typeof props.hint === "string" ? `<small class="bee-ui-form-field__hint">${textValue(props.hint)}</small>` : "";
    const error = typeof props.error === "string" ? `<small class="bee-ui-form-field__error" role="alert">${textValue(props.error)}</small>` : "";
    const required = props.required === true ? '<span aria-hidden="true"> *</span>' : "";
    return `<div class="bee-ui-form-field" data-bee-component="bee-ui-form-field"${attributes}><label${typeof props.forId === "string" ? ` for="${escapeHtml(props.forId)}"` : ""}>${textValue(props.label)}${required}</label>${children}${hint}${error}</div>`;
  }
  if (componentId === "bee-ui-form-section") return `<fieldset class="bee-ui-form-section" data-bee-component="bee-ui-form-section"${attributes}><legend>${textValue(props.title)}</legend>${typeof props.description === "string" ? `<p>${textValue(props.description)}</p>` : ""}${children}</fieldset>`;
  if (componentId === "bee-ui-card" || componentId === "bee-ui-panel" || componentId === "bee-ui-catalog" || componentId === "bee-ui-catalog-card") {
    return `<section class="${componentId}" data-bee-component="${componentId}"${attributes}>${children}</section>`;
  }
  if (componentId === "bee-ui-page-identity") {
    return `<section class="bee-ui-page-identity" data-bee-component="bee-ui-page-identity"${attributes}>${typeof props.eyebrow === "string" ? `<p class="bee-ui-page-identity__eyebrow">${textValue(props.eyebrow)}</p>` : ""}${typeof props.title === "string" ? `<h1>${textValue(props.title)}</h1>` : ""}${typeof props.description === "string" ? `<p>${textValue(props.description)}</p>` : ""}${children}</section>`;
  }
  if (componentId === "bee-ui-catalog-card-identity") {
    return `<header class="bee-ui-catalog-card-identity" data-bee-component="bee-ui-catalog-card-identity"${attributes}><strong>${textValue(props.title)}</strong>${typeof props.subtitle === "string" ? `<span>${textValue(props.subtitle)}</span>` : ""}${typeof props.version === "string" ? `<small>${textValue(props.version)}</small>` : ""}${children}</header>`;
  }
  if (componentId === "bee-ui-read-only-field") return `<output class="bee-ui-read-only-field" data-bee-component="bee-ui-read-only-field"${attributes}>${textFor(componentId, props)}${children}</output>`;
  if (componentId === "bee-ui-badge") return `<span class="bee-ui-badge" data-bee-component="bee-ui-badge"${attributes}>${textValue(props.label ?? props.value ?? props.tone)}${children}</span>`;
  if (componentId === "bee-ui-icon") return `<span class="bee-ui-icon" data-bee-component="bee-ui-icon" role="img" aria-label="${textValue(props.ariaLabel ?? props.name)}"${attributes}>${textValue(props.name)}${children}</span>`;
  if (componentId === "bee-ui-empty-state") return `<section class="bee-ui-empty-state" data-bee-component="bee-ui-empty-state"${attributes}><h2>${textValue(props.title)}</h2><p>${textValue(props.description)}</p>${children}</section>`;
  if (componentId === "bee-ui-loading-state") return `<p class="bee-ui-loading-state" data-bee-component="bee-ui-loading-state" role="status" aria-live="polite"${attributes}>${textValue(props.label ?? "Cargando…")}${children}</p>`;
  if (componentId === "bee-ui-error-state") return `<section class="bee-ui-error-state" data-bee-component="bee-ui-error-state" role="alert"${attributes}><h2>${textValue(props.title ?? "Se ha producido un error")}</h2><p>${textValue(props.description)}</p>${children}</section>`;
  if (componentId === "bee-ui-notice") return `<aside class="bee-ui-notice" data-bee-component="bee-ui-notice" role="${escapeHtml(String(props.role ?? "status"))}"${attributes}>${textValue(props.text ?? props.label)}${children}</aside>`;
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
    return `<div class="bee-ui-avatar-stack" data-bee-component="bee-ui-avatar-stack" aria-label="${textValue(props.ariaLabel ?? "Participantes")}"${attributes}>${avatars}</div>`;
  }
  if (componentId === "bee-ui-filter-select" || componentId === "bee-ui-select") {
    const select = `<select${attributes} class="${componentId}" data-bee-component="${componentId}">${renderOptions(props.options, props.value)}${children}</select>`;
    return componentId === "bee-ui-filter-select" && typeof props.label === "string"
      ? `<label class="bee-ui-filter-select"><span>${textValue(props.label)}</span>${select}</label>`
      : select;
  }
  if (componentId === "bee-ui-tabs") {
    const items = Array.isArray(props.items) ? props.items : [];
    const buttons = items.flatMap(item => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const entry = item as Record<string, unknown>;
      if (typeof entry.id !== "string" || typeof entry.label !== "string") return [];
      const active = entry.active === true || entry.id === props.activeId;
      return [`<button type="button" role="tab" aria-selected="${active ? "true" : "false"}" tabindex="${active ? "0" : "-1"}" data-tab-id="${escapeHtml(entry.id)}">${escapeHtml(entry.label)}</button>`];
    }).join("");
    return `<nav class="bee-ui-tabs" data-bee-component="bee-ui-tabs" aria-label="${textValue(props.ariaLabel ?? "Pestañas")}"${attributes}><div role="tablist">${buttons}</div></nav>`;
  }
  if (componentId === "bee-ui-pagination") {
    const current = Number.isInteger(props.page) && Number(props.page) > 0 ? Number(props.page) : 1;
    const total = Number.isInteger(props.totalPages) && Number(props.totalPages) > 0 ? Number(props.totalPages) : 1;
    const showControls = props.showControls !== false;
    const showInfo = props.showInfo !== false;
    const showSize = props.showSize === true;
    const pageSize = Number.isInteger(props.pageSize) && Number(props.pageSize) > 0 ? Number(props.pageSize) : 10;
    const sizes = Array.isArray(props.pageSizeOptions) ? props.pageSizeOptions.filter(size => Number.isInteger(size) && Number(size) > 0 && Number(size) <= 500) : [];
    const defaults: Readonly<Record<string, string>> = {
      controls: showControls ? `<button type="button" data-page="${Math.max(1,current-1)}"${current <= 1 ? " disabled" : ""}>Anterior</button><button type="button" data-page="${Math.min(total,current+1)}"${current >= total ? " disabled" : ""}>Siguiente</button>` : "",
      info: showInfo ? `<span aria-live="polite">Página ${current} de ${total}</span>` : "",
      size: showSize ? `<label>Tamaño de página<select data-page-size>${(sizes.length ? sizes : [10,25,50]).map(value => `<option value="${value}"${value === pageSize ? " selected" : ""}>${value}</option>`).join("")}</select></label>` : ""
    };
    const order = Array.isArray(props.componentOrder)
      ? props.componentOrder.filter((part): part is string => typeof part === "string" && ["controls", "info", "size"].includes(part))
      : ["controls", "info", "size"];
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
    const empty = list ? "" : `<p class="bee-ui-notification-center__empty">${textValue(props.emptyLabel ?? "No hay notificaciones")}</p>`;
    return `<section class="bee-ui-notification-center" data-bee-component="bee-ui-notification-center" aria-label="Notificaciones"${attributes}><ul>${list}</ul>${empty}<footer><button type="button" data-notification-show-all>${textValue(props.showAllLabel ?? "Ver todas")}</button><button type="button" data-notification-mark-all>${textValue(props.markAllReadLabel ?? "Marcar todas como leídas")}</button></footer>${children}</section>`;
  }
  if (componentId === "bee-ui-dialog") {
    return `<dialog class="bee-ui-dialog" data-bee-component="bee-ui-dialog"${attributes}>${children}<button type="button" data-bee-dialog-close aria-label="Cerrar diálogo">Cerrar</button></dialog>`;
  }
  if (componentId === "bee-ui-checkbox") {
    return `<label class="bee-ui-checkbox" data-bee-component="bee-ui-checkbox"><input type="checkbox"${attributes}>${children}</label>`;
  }
  if (componentId === "bee-ui-search-field") {
    return `<label class="bee-ui-search-field"><span>${textValue(props.label ?? "Buscar")}</span><input type="search" class="bee-ui-search-field__input" data-bee-component="bee-ui-search-field"${attributes}></label>`;
  }
  if (componentId === "bee-ui-action-button") {
    const label = props.loading === true && typeof props.loadingLabel === "string" ? escapeHtml(props.loadingLabel) : textFor(componentId, props);
    return `<button class="bee-ui-action-button" data-bee-component="bee-ui-action-button"${attributes}>${label}${children}</button>`;
  }
  if (tag === "input") return `<input class="${componentId}" data-bee-component="${componentId}"${attributes}>`;
  if (tag === "textarea") return `<textarea class="${componentId}" data-bee-component="${componentId}"${attributes}>${textValue(props.value)}${children}</textarea>`;
  return null;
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
      "bee-ui-data-list": ["items"],
      "bee-ui-avatar-stack": ["items"],
      "bee-ui-notification-center": ["items"],
      "bee-ui-tabs": ["items", "activeId"],
      "bee-ui-pagination": ["page", "totalPages", "pageSize"]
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
        const input = resolvePath(renderContext.pageData, [contract.input]);
        if (!Array.isArray(input) || input.length > 1000) return "";
        const repeated = input.map((item, index) => {
          const key = item && typeof item === "object" && !Array.isArray(item)
            ? (item as Record<string, unknown>)[contract.keyProp]
            : undefined;
          const scopedData = Object.assign(Object.create(null), renderContext.pageData ?? {}, {
            [contract.keyProp]: item,
            item,
            index
          }) as Readonly<Record<string, unknown>>;
          const html = nodes.map((child, childIndex) => renderNode(child, { ...renderContext, pageData: scopedData }, `${nodePath}.slots.${slot}[${childIndex}].items[${index}]`)).join("");
          const templateTag = node.componentId === "bee-ui-data-list" ? "li" : "div";
          return `<${templateTag} data-bee-slot="${escapeHtml(slot)}" data-bee-slot-mode="template"${key === undefined ? "" : ` data-bee-key="${escapeHtml(String(key))}"`}>${html}</${templateTag}>`;
        }).join("");
        return repeated;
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
