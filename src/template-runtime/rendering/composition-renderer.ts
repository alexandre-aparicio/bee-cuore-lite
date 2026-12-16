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
  "bee-ui-card": "section",
  "bee-ui-panel": "section",
  "bee-ui-catalog": "section",
  "bee-ui-catalog-card": "article",
  "bee-ui-data-list": "ul",
  "bee-ui-tabs": "nav",
  "bee-ui-empty-state": "section",
  "bee-ui-loading-state": "p",
  "bee-ui-error-state": "section",
  "bee-ui-notice": "aside",
  "bee-ui-badge": "span",
  "bee-ui-dialog": "section"
});

function textFor(componentId: string, props: Readonly<Record<string, unknown>>): string {
  const preferred = componentId === "bee-ui-page-title" ? ["title", "text", "label"]
    : componentId === "bee-ui-page-description" ? ["description", "text", "label"]
      : ["text", "title", "label", "description"];
  for (const key of preferred) {
    const value = props[key];
    if (typeof value === "string") return escapeHtml(value);
  }
  return "";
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
    const text = textFor(node.componentId, props);
    if (node.componentId === "bee-ui-navigation-menu") {
      const items = Array.isArray(props.items) ? props.items : [];
      const links = items.flatMap(item => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const entry = item as Record<string, unknown>;
        if (typeof entry.id !== "string" || typeof entry.label !== "string"
          || typeof entry.href !== "string" || !entry.href.startsWith("/") || entry.href.startsWith("//")) return [];
        const icon = typeof entry.icon === "string" ? `<span aria-hidden="true">${escapeHtml(entry.icon)}</span>` : "";
        return [`<a href="${escapeHtml(entry.href)}" data-menu-item="${escapeHtml(entry.id)}">${icon}<span>${escapeHtml(entry.label)}</span></a>`];
      });
      const variant = props.variant === "horizontal" || props.variant === "compact" ? props.variant : "sidebar";
      return `<nav class="bee-ui-navigation-menu" data-bee-component="bee-ui-navigation-menu" data-navigation-variant="${variant}" aria-label="Navegación principal">${links.join("")}</nav>`;
    }
    const href = node.componentId === "bee-ui-action-button" ? safeHref(props.href) : null;
    const className = node.componentId.replace(/^bee-ui-/, "bee-ui-");
    const attributes = ` class="${className}" data-bee-component="${escapeHtml(node.componentId)}"`;
    const children = Object.entries(node.slots ?? {}).map(([slot, nodes]) => {
      if (!(component.slots ?? []).includes(slot)) return "";
      return `<div data-bee-slot="${escapeHtml(slot)}">${nodes.map(renderNode).join("")}</div>`;
    }).join("");
    if (href) return `<a${attributes} href="${escapeHtml(href)}">${text}${children}</a>`;
    if (tag === "img" || tag === "input") return `<${tag}${attributes}>`;
    return `<${tag}${attributes}>${text}${children}</${tag}>`;
  };
  return renderNode(root);
}
