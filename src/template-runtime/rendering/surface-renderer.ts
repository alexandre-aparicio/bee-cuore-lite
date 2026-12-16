import type { TemplateManifest } from "../contracts/manifest.contract.js";

export interface SurfaceRenderOptions {
  readonly surface: "dashboard" | "public";
  readonly manifest: TemplateManifest;
  readonly stylesheet: string;
  readonly canonicalUrl?: string;
  readonly title: string;
  readonly description: string;
  readonly content: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character] ?? character);
}

function safePath(value: string): string {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export function renderTemplateSurface(options: SurfaceRenderOptions): string {
  const { surface, manifest } = options;
  if (!manifest.layouts.includes(surface)) throw new Error(`Template ${manifest.id} does not support ${surface}`);
  const title = escapeHtml(options.title);
  const description = escapeHtml(options.description);
  const canonical = options.canonicalUrl ? `<link rel="canonical" href="${escapeHtml(options.canonicalUrl)}">` : "";
  const stylesheet = `/assets/templates/${encodeURIComponent(manifest.id)}/${encodeURIComponent(options.stylesheet)}?v=${encodeURIComponent(manifest.version)}`;
  const navigation = manifest.navigation.map(item =>
    `<a class="bee-ui-navigation-menu__item" href="${escapeHtml(safePath(item.href))}" data-menu-item="${escapeHtml(item.id)}">${item.icon ? `<span aria-hidden="true">${escapeHtml(item.icon)}</span>` : ""}<span>${escapeHtml(item.label)}</span></a>`
  ).join("");
  const shell = surface === "dashboard"
    ? `<header class="bee-ui-topbar"><a href="/dashboard" class="bee-ui-brand">Bee Cuore Lite</a><label>Plantilla <select id="bee-template-choice" aria-label="Cambiar plantilla"></select></label></header><div class="bee-ui-app-shell"><aside class="bee-ui-sidebar"><nav class="bee-ui-navigation-menu" aria-label="Navegación principal">${navigation}</nav></aside><main id="bee-ui-content" class="bee-ui-content">${options.content}</main></div><script type="module">import { BeeLiteTemplateRuntime } from "/template-runtime/browser-runtime.js";const runtime=new BeeLiteTemplateRuntime();const select=document.getElementById("bee-template-choice");runtime.initialize({templateId:"${escapeHtml(manifest.id)}"}).then(items=>{select.replaceChildren(...items.map(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.id;option.selected=item.id==="${escapeHtml(manifest.id)}";return option;}));});select.addEventListener("change",()=>runtime.activate(select.value));</script>`
    : `<main id="bee-public-content" class="bee-ui-public-content">${options.content}</main>`;
  const seo = surface === "public"
    ? `<meta name="description" content="${description}"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">${canonical}`
    : '<meta name="robots" content="noindex,nofollow">';
  return `<!doctype html><html lang="es" class="bee-template-${escapeHtml(manifest.id)}" data-bee-surface="${surface}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${seo}<link rel="stylesheet" href="${stylesheet}"></head><body data-bee-surface="${surface}">${shell}</body></html>`;
}
