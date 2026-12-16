import type { ComponentCompositionNode, TemplateComponentContract } from "../contracts/component.contract.js";
import type { TemplateManifest } from "../contracts/manifest.contract.js";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character] ?? character);
}

function safeHref(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

const ELEMENTS: Readonly<Record<string, string>> = Object.freeze({
  "bee-ui-app-shell": "div",
  "bee-ui-topbar": "header",
  "bee-ui-sidebar": "aside",
  "bee-ui-navigation-menu": "nav",
  "bee-ui-page": "main",
  "bee-ui-page-header": "header",
  "bee-ui-breadcrumbs": "nav",
  "bee-ui-page-title": "h1",
  "bee-ui-page-description": "p",
  "bee-ui-page-identity": "section",
  "bee-ui-search-field": "label",
  "bee-ui-filter-select": "label",
  "bee-ui-page-actions": "div",
  "bee-ui-action-button": "button",
  "bee-ui-text-input": "input",
  "bee-ui-textarea": "textarea",
  "bee-ui-select": "select",
  "bee-ui-checkbox": "input",
  "bee-ui-read-only-field": "output",
  "bee-ui-form-field": "label",
  "bee-ui-form-section": "fieldset",
  "bee-ui-form-actions": "div",
  "bee-ui-form-layout": "div",
  "bee-ui-card": "section",
  "bee-ui-panel": "section",
  "bee-ui-catalog": "section",
  "bee-ui-catalog-card": "article",
  "bee-ui-catalog-table": "div",
  "bee-ui-data-list": "ul",
  "bee-ui-tabs": "nav",
  "bee-ui-avatar-stack": "div",
  "bee-ui-catalog-card-identity": "header",
  "bee-ui-icon": "span",
  "bee-ui-empty-state": "section",
  "bee-ui-loading-state": "p",
  "bee-ui-error-state": "section",
  "bee-ui-notice": "aside",
  "bee-ui-badge": "span",
  "bee-ui-dialog": "section",
  "bee-ui-pagination": "nav",
  "bee-ui-notification-center": "section"
});

function textFor(componentId: string, props: Readonly<Record<string, unknown>>): string {
  const preferred: Readonly<Record<string, readonly string[]>> = {
    "bee-ui-page-title": ["title", "text", "label"],
    "bee-ui-page-description": ["description", "text", "label"],
    "bee-ui-page-identity": ["title", "description", "eyebrow"],
    "bee-ui-action-button": ["label"],
    "bee-ui-read-only-field": ["label"],
    "bee-ui-form-field": ["label"],
    "bee-ui-form-section": ["title", "description"],
    "bee-ui-empty-state": ["title", "description"],
    "bee-ui-loading-state": ["label"],
    "bee-ui-error-state": ["title", "description"],
    "bee-ui-notice": ["text", "label"],
    "bee-ui-catalog-card-identity": ["title", "subtitle"],
    "bee-ui-icon": ["name"]
  };
  const keys = preferred[componentId] ?? ["text", "title", "label", "description"];
  return keys.flatMap(key => typeof props[key] === "string" && props[key] ? [escapeHtml(props[key] as string)] : []).join(" ");
}

function renderAttributes(componentId: string, props: Readonly<Record<string, unknown>>): string {
  const attributes: string[] = [];
  const map: Readonly<Record<string, string>> = {
    id: "id", placeholder: "placeholder", value: "value", type: "type",
    rows: "rows", required: "required", disabled: "disabled",
    autocomplete: "autocomplete", describedBy: "aria-describedby",
    ariaLabel: "aria-label", labelledBy: "aria-labelledby",
    invalid: "aria-invalid", role: "role"
  };
  for (const [key, attribute] of Object.entries(map)) {
    const value = props[key];
    if (value === undefined || value === null || value === false) continue;
    if (typeof value === "string" || typeof value === "number") {
      attributes.push(`${attribute}="${escapeHtml(String(value))}"`);
    } else if (value === true && ["required", "disabled"].includes(key)) {
      attributes.push(attribute);
    }
  }
  if (componentId === "bee-ui-checkbox" && props.checked === true) attributes.push("checked");
  if (componentId === "bee-ui-action-button" && props.disabled === true) attributes.push("disabled");
  if (componentId === "bee-ui-action-button" && props.type === undefined) attributes.push('type="button"');
  if (componentId === "bee-ui-notice" && typeof props.tone === "string") {
    attributes.push(`data-tone="${escapeHtml(props.tone)}"`);
  }
  if (componentId === "bee-ui-badge" && typeof props.tone === "string") {
    attributes.push(`data-tone="${escapeHtml(props.tone)}"`);
  }
  return attributes.length ? ` ${attributes.join(" ")}` : "";
}

export function renderCompositionToHtml(
  root: ComponentCompositionNode,
  manifest: TemplateManifest
): string {
  const components = new Map<string, TemplateComponentContract>(manifest.components.map(item => [item.id, item]));

  const renderNode = (node: ComponentCompositionNode): string => {
    const component = components.get(node.componentId);
    if (!component) return "";
    const tag = ELEMENTS[node.componentId] ?? "div";
    const props = node.props ?? {};

    if (node.componentId === "bee-ui-navigation-menu") {
      const items = Array.isArray(props.items) ? props.items : [];
      const links = items.flatMap(item => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const entry = item as Record<string, unknown>;
        const href = safeHref(entry.href);
        if (typeof entry.id !== "string" || typeof entry.label !== "string" || !href) return [];
        const icon = typeof entry.icon === "string"
          ? `<span aria-hidden="true">${escapeHtml(entry.icon)}</span>`
          : "";
        return [`<a href="${escapeHtml(href)}" data-menu-item="${escapeHtml(entry.id)}">${icon}<span>${escapeHtml(entry.label)}</span></a>`];
      });
      const variant = props.variant === "horizontal" || props.variant === "compact" ? props.variant : "sidebar";
      return `<nav class="bee-ui-navigation-menu" data-bee-component="bee-ui-navigation-menu" data-navigation-variant="${variant}" aria-label="Navegación principal">${links.join("")}</nav>`;
    }

    const className = node.componentId;
    const attributes = ` class="${className}" data-bee-component="${escapeHtml(node.componentId)}"${renderAttributes(node.componentId, props)}`;
    const children = Object.entries(node.slots ?? {}).map(([slot, nodes]) => {
      if (!(component.slots ?? []).includes(slot)) return "";
      const slotNodes = Array.isArray(nodes) ? nodes.map(renderNode).join("") : "";
      return `<div data-bee-slot="${escapeHtml(slot)}">${slotNodes}</div>`;
    }).join("");
    const text = textFor(node.componentId, props);
    if (tag === "input") return `<input${attributes}>`;
    if (tag === "textarea" || tag === "select") return `<${tag}${attributes}>${children}</${tag}>`;
    if (node.componentId === "bee-ui-action-button") {
      return `<button${attributes}>${text}${children}</button>`;
    }
    return `<${tag}${attributes}>${text}${children}</${tag}>`;
  };

  return renderNode(root);
}
