import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { renderCompositionToHtml } from "./composition-renderer.js";

export interface SurfaceRenderOptions {
  readonly surface: "dashboard" | "public";
  readonly pageId?: string;
  readonly manifest: TemplateManifest;
  readonly stylesheet: string;
  readonly stylesheetIntegrity?: string;
  readonly canonicalUrl?: string;
  readonly locale?: string;
  readonly tenantScope?: string;
  readonly title: string;
  readonly description: string;
  readonly content: string;
  readonly brand?: string;
  readonly templateSelector?: boolean;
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
  const pageId = typeof options.pageId === "string" && /^[a-z][a-z0-9-]{0,79}$/.test(options.pageId) ? options.pageId : surface;
  if (!manifest.layouts.includes(surface)) throw new Error(`Template ${manifest.id} does not support ${surface}`);
  const title = escapeHtml(options.title);
  const description = escapeHtml(options.description);
  const locale = typeof options.locale === "string" && /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(options.locale)
    ? escapeHtml(options.locale)
    : "es";
  const tenantScope = typeof options.tenantScope === "string" && /^[a-z][a-z0-9-]{0,39}$/.test(options.tenantScope)
    ? JSON.stringify(options.tenantScope)
    : "null";
  const canonical = options.canonicalUrl ? `<link rel="canonical" href="${escapeHtml(options.canonicalUrl)}">` : "";
  const navigationVariant = manifest.navigationVariant ?? "sidebar";
  const stylesheet = options.stylesheet.startsWith("/") && !options.stylesheet.startsWith("//")
    ? options.stylesheet
    : `/assets/templates/${encodeURIComponent(manifest.id)}/${encodeURIComponent(options.stylesheet)}?v=${encodeURIComponent(manifest.version)}`;
  const navigation = renderCompositionToHtml({
    componentId: "bee-ui-navigation-menu",
    props: { items: manifest.navigation, variant: navigationVariant }
  }, manifest);
  const brand = escapeHtml(options.brand ?? "Bee Cuore");
  const templateSelector = options.templateSelector
    ? `<label>Plantilla <select id="bee-template-choice" aria-label="Cambiar plantilla"></select></label><button id="bee-lite-logout" type="button">Cerrar sesión</button>`
    : "";
  const navigationRegion = navigationVariant === "horizontal"
    ? `<div class="bee-ui-horizontal-navigation">${navigation}</div>`
    : `<aside class="bee-ui-sidebar">${navigation}</aside>`;
  const shell = surface === "dashboard"
    ? `<header class="bee-ui-topbar"><a href="/dashboard" class="bee-ui-brand">${brand}</a>${navigationVariant === "horizontal" ? navigationRegion : ""}${templateSelector}</header><div class="bee-ui-app-shell${navigationVariant === "horizontal" ? " bee-ui-app-shell--horizontal" : ""}">${navigationVariant === "horizontal" ? "" : navigationRegion}${options.content}</div>`
      + (options.templateSelector ? `<script type="module">import { BeeLiteTemplateRuntime } from "/template-runtime/browser-runtime.js";const runtime=new BeeLiteTemplateRuntime({tenantScope:${tenantScope}});const select=document.getElementById("bee-template-choice");runtime.initialize({templateId:"${escapeHtml(manifest.id)}"}).then(items=>{select.replaceChildren(...items.map(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.id;option.selected=item.id===runtime.activeTemplate;return option;}));});select.addEventListener("change",async()=>{const requested=select.value;try{await runtime.select(requested);select.value=runtime.activeTemplate;}catch{select.value=runtime.activeTemplate;}});const logout=document.getElementById("bee-lite-logout");logout?.addEventListener("click",async()=>{logout.disabled=true;try{const response=await fetch("/auth/logout",{method:"POST",credentials:"same-origin",headers:{Accept:"application/json"}});if(!response.ok)throw new Error("logout");window.location.assign("/login");}catch{logout.disabled=false;}});</script>` : "")
    : `${options.content}`;
  const seo = surface === "public"
    ? `<meta name="description" content="${description}"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">${canonical}`
    : '<meta name="robots" content="noindex,nofollow">';
  const structuralStyles = "<style>*,*::before,*::after{box-sizing:border-box}body{margin:0;font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:var(--bee-ui-text,#20242c);background:var(--bee-ui-page,#f8fafc)}.bee-ui-topbar{min-height:4rem;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.75rem 1.25rem;border-bottom:1px solid var(--bee-ui-border,#e5e7eb);background:var(--bee-ui-surface,#fff)}.bee-ui-brand{font-weight:650;color:inherit;text-decoration:none}.bee-ui-app-shell{display:grid;grid-template-columns:16rem minmax(0,1fr);min-height:calc(100vh - 4rem)}.bee-ui-app-shell--horizontal{grid-template-columns:minmax(0,1fr)}.bee-ui-horizontal-navigation{min-width:0;display:flex;align-items:center}.bee-ui-sidebar{padding:1rem;border-right:1px solid var(--bee-ui-border,#e5e7eb);background:var(--bee-ui-surface,#fff)}.bee-ui-navigation-menu{display:grid;gap:.35rem}.bee-ui-navigation-menu[data-navigation-variant="horizontal"]{display:flex;flex-wrap:wrap}.bee-ui-horizontal-navigation .bee-ui-navigation-menu{align-items:center}.bee-ui-navigation-menu[data-navigation-variant="compact"] .bee-ui-navigation-menu__item{padding:.4rem .5rem;font-size:.875rem}.bee-ui-navigation-menu__item{display:flex;gap:.65rem;padding:.65rem .75rem;border-radius:.5rem;color:inherit;text-decoration:none}.bee-ui-navigation-menu__item:hover{background:var(--bee-ui-hover,#f1f5f9)}.bee-ui-page{min-width:0;padding:2rem}.bee-ui-content,.bee-ui-public-content{min-width:0;padding:2rem}.bee-ui-content h1,.bee-ui-public-content h1{margin-top:0;font-size:1.75rem}.bee-ui-page-header{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}.bee-ui-page-actions,.bee-ui-form-actions{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}.bee-ui-form-layout{display:grid;gap:1rem}.bee-ui-form-layout__row{display:grid;gap:1rem}.bee-ui-form-field{display:grid;gap:.4rem;min-width:0}.bee-ui-form-field__hint{color:var(--bee-ui-muted,#64748b)}.bee-ui-form-field__error{color:var(--bee-ui-danger,#b42318)}.bee-ui-form-section{display:grid;gap:1rem;min-width:0;padding:1rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.7rem}.bee-ui-card,.bee-ui-panel,.bee-ui-catalog-card,.bee-ui-catalog{min-width:0;padding:1rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.75rem;background:var(--bee-ui-surface,#fff)}.bee-ui-catalog-table{max-width:100%;overflow:auto}.bee-ui-catalog-table table{width:100%;border-collapse:collapse}.bee-ui-catalog-table th,.bee-ui-catalog-table td{padding:.65rem .8rem;border-bottom:1px solid var(--bee-ui-border,#e5e7eb);text-align:left}.bee-ui-data-list{display:grid;gap:.6rem;padding-left:1.25rem}.bee-ui-tabs [role=tablist]{display:flex;gap:.4rem;flex-wrap:wrap;border-bottom:1px solid var(--bee-ui-border,#e5e7eb)}.bee-ui-tabs [role=tab]{padding:.6rem .8rem;border:0;border-bottom:2px solid transparent;background:transparent;color:inherit;cursor:pointer}.bee-ui-tabs [role=tab][aria-selected=true]{border-bottom-color:var(--bee-ui-accent,#334155);font-weight:650}.bee-ui-pagination{display:flex;align-items:center;gap:.65rem;flex-wrap:wrap}.bee-ui-pagination label{display:flex;align-items:center;gap:.4rem}.bee-ui-dialog{max-width:min(42rem,calc(100vw - 2rem));max-height:calc(100dvh - 2rem);padding:1.5rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.85rem;background:var(--bee-ui-surface,#fff);color:inherit}.bee-ui-dialog::backdrop{background:rgb(15 23 42 / .45)}.bee-ui-notification-center{display:grid;gap:.75rem}.bee-ui-notification-center ul{display:grid;gap:.6rem;padding:0;list-style:none}.bee-ui-notification-center li{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.75rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.6rem}.bee-ui-notification-center li p{margin:.25rem 0 0;color:var(--bee-ui-muted,#64748b)}.bee-ui-icon{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;line-height:1}.bee-ui-icon svg{display:block;flex:none}.bee-ui-icon__fallback{display:inline-grid;place-items:center;min-width:1em;min-height:1em;font-weight:700}.bee-ui-visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.bee-ui-action-button{display:inline-flex;align-items:center;justify-content:center;gap:.5rem}.bee-ui-action-button:disabled{cursor:not-allowed;opacity:.65}.bee-ui-badge{display:inline-flex;align-items:center;padding:.15rem .5rem;border-radius:999px;background:var(--bee-ui-hover,#f1f5f9)}.bee-ui-avatar-stack{display:flex;align-items:center}.bee-ui-avatar-stack__avatar{display:grid;place-items:center;width:2.2rem;height:2.2rem;margin-left:-.35rem;border:2px solid var(--bee-ui-surface,#fff);border-radius:50%;background:var(--bee-ui-hover,#e2e8f0);font-size:.75rem;font-weight:650}.bee-ui-empty-state,.bee-ui-error-state{padding:1.25rem;border:1px dashed var(--bee-ui-border,#cbd5e1);border-radius:.75rem}.bee-ui-error-state{border-color:var(--bee-ui-danger,#b42318)}.bee-ui-loading-state{color:var(--bee-ui-muted,#64748b)}.bee-ui-notice{padding:.8rem 1rem;border-left:3px solid var(--bee-ui-accent,#64748b);background:var(--bee-ui-hover,#f8fafc)}.bee-ui-action-button:focus-visible,.bee-ui-pagination button:focus-visible,.bee-ui-tabs button:focus-visible{outline:2px solid var(--bee-ui-accent,#334155);outline-offset:2px}@media(max-width:720px){.bee-ui-form-layout__row{grid-template-columns:minmax(0,1fr)!important}}@media(max-width:760px){.bee-ui-app-shell{grid-template-columns:minmax(0,1fr)}.bee-ui-sidebar{border-right:0;border-bottom:1px solid var(--bee-ui-border,#e5e7eb)}.bee-ui-page,.bee-ui-content,.bee-ui-public-content{padding:1rem}}</style>";
  const integrity = options.stylesheetIntegrity ? ` integrity="${escapeHtml(options.stylesheetIntegrity)}" crossorigin="anonymous"` : "";
  return `<!doctype html><html lang="${locale}" class="bee-template-${escapeHtml(manifest.id)}" data-bee-surface="${surface}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${seo}${structuralStyles}<link rel="stylesheet" href="${stylesheet}"${integrity}></head><body data-bee-surface="${surface}" data-bee-page-id="${pageId}">${shell}<script type="module" src="/template-runtime/composition-runtime.js"></script></body></html>`;
}
