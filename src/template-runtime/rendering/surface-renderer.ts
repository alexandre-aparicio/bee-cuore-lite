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
    ? `<header class="bee-ui-topbar"><a href="/dashboard" class="bee-ui-brand">Bee Cuore Lite</a><label>Plantilla <select id="bee-template-choice" aria-label="Cambiar plantilla"></select></label></header><div class="bee-ui-app-shell"><aside class="bee-ui-sidebar"><nav class="bee-ui-navigation-menu" aria-label="Navegación principal">${navigation}</nav></aside><main id="bee-ui-content" class="bee-ui-content">${options.content}</main></div><script type="module">import { BeeLiteTemplateRuntime } from "/template-runtime/browser-runtime.js";const runtime=new BeeLiteTemplateRuntime();const select=document.getElementById("bee-template-choice");const nav=document.querySelector(".bee-ui-navigation-menu");const renderMenu=(items)=>{nav.replaceChildren(...items.map(item=>{const link=document.createElement("a");link.className="bee-ui-navigation-menu__item";link.href=item.href;link.dataset.menuItem=item.id;if(item.icon){const icon=document.createElement("span");icon.setAttribute("aria-hidden","true");icon.textContent=item.icon;link.append(icon);}const label=document.createElement("span");label.textContent=item.label;link.append(label);return link;}));};fetch("/template-runtime/templates").then(response=>response.json()).then(payload=>{const manifests=new Map(payload.items.map(item=>[item.manifest.id,item.manifest]));runtime.initialize({templateId:"${escapeHtml(manifest.id)}"}).then(items=>{select.replaceChildren(...items.map(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.id;option.selected=item.id==="${escapeHtml(manifest.id)}";return option;}));});select.addEventListener("change",()=>{runtime.activate(select.value);renderMenu(manifests.get(select.value)?.navigation??[]);});});</script>`
    : `<main id="bee-public-content" class="bee-ui-public-content">${options.content}</main>`;
  const seo = surface === "public"
    ? `<meta name="description" content="${description}"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">${canonical}`
    : '<meta name="robots" content="noindex,nofollow">';
  const structuralStyles = "<style>*,*::before,*::after{box-sizing:border-box}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:var(--bee-ui-text,#20242c);background:var(--bee-ui-page,#f8fafc)}.bee-ui-topbar{min-height:4rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.75rem 1.25rem;border-bottom:1px solid var(--bee-ui-border,#e5e7eb);background:var(--bee-ui-surface,#fff)}.bee-ui-brand{font-weight:650;color:inherit;text-decoration:none}.bee-ui-app-shell{display:grid;grid-template-columns:16rem minmax(0,1fr);min-height:calc(100vh - 4rem)}.bee-ui-sidebar{padding:1rem;border-right:1px solid var(--bee-ui-border,#e5e7eb);background:var(--bee-ui-surface,#fff)}.bee-ui-navigation-menu{display:grid;gap:.35rem}.bee-ui-navigation-menu__item{display:flex;gap:.65rem;padding:.65rem .75rem;border-radius:.5rem;color:inherit;text-decoration:none}.bee-ui-navigation-menu__item:hover{background:var(--bee-ui-hover,#f1f5f9)}.bee-ui-content,.bee-ui-public-content{min-width:0;padding:2rem}.bee-ui-content h1,.bee-ui-public-content h1{margin-top:0;font-size:1.75rem}@media(max-width:760px){.bee-ui-app-shell{grid-template-columns:minmax(0,1fr)}.bee-ui-sidebar{border-right:0;border-bottom:1px solid var(--bee-ui-border,#e5e7eb)}.bee-ui-content,.bee-ui-public-content{padding:1rem}}</style>";
  return `<!doctype html><html lang="es" class="bee-template-${escapeHtml(manifest.id)}" data-bee-surface="${surface}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${seo}${structuralStyles}<link rel="stylesheet" href="${stylesheet}"></head><body data-bee-surface="${surface}">${shell}</body></html>`;
}
