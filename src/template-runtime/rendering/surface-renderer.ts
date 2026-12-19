import type { TemplateManifest } from "../contracts/manifest.contract.js";
import type { BeeApplicationNavigationItem } from "../../shared/navigation.js";
import { renderCompositionToHtml } from "./composition-renderer.js";

export interface SurfaceRenderOptions {
  readonly surface: "dashboard" | "public";
  readonly pageId?: string;
  readonly manifest: TemplateManifest;
  readonly navigation?: readonly BeeApplicationNavigationItem[];
  readonly navigationVariant?: "sidebar" | "horizontal" | "compact";
  readonly activeHref?: string;
  readonly stylesheet: string;
  readonly stylesheetIntegrity?: string;
  readonly canonicalUrl?: string;
  readonly locale?: string;
  readonly tenantScope?: string;
  readonly initialMode?: "light" | "dark";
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
  const configuredLocale = process.env.BEE_LITE_DEFAULT_LOCALE?.trim() || "es-ES";
  const localeValue = options.locale ?? configuredLocale;
  const locale = typeof localeValue === "string" && /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(localeValue)
    ? escapeHtml(localeValue)
    : "es-ES";
  const tenantScope = typeof options.tenantScope === "string" && /^[a-z][a-z0-9-]{0,39}$/.test(options.tenantScope)
    ? JSON.stringify(options.tenantScope)
    : "null";
  const canonical = options.canonicalUrl ? `<link rel="canonical" href="${escapeHtml(options.canonicalUrl)}">` : "";
  const navigationVariant = options.navigationVariant ?? manifest.navigationVariant ?? "sidebar";
  const stylesheet = options.stylesheet.startsWith("/") && !options.stylesheet.startsWith("//")
    ? options.stylesheet
    : `/assets/templates/${encodeURIComponent(manifest.id)}/${encodeURIComponent(options.stylesheet)}?v=${encodeURIComponent(manifest.version)}`;
  const navigation = renderCompositionToHtml({
    componentId: "bee-ui-navigation-menu",
    props: { items: options.navigation ?? manifest.navigation, variant: navigationVariant, activeHref: options.activeHref ?? "/" }
  }, manifest);
  const brand = escapeHtml(options.brand ?? "Bee Cuore");
  const templateSelector = options.templateSelector
    ? `<label>Plantilla <select id="bee-template-choice" aria-label="Cambiar plantilla"></select></label><button id="bee-lite-mode-toggle" class="bee-ui-action-button" type="button" aria-pressed="false" aria-label="Cambiar a modo oscuro">Tema oscuro</button><button id="bee-lite-logout" type="button">Cerrar sesión</button>`
    : "";
  const navigationRegion = navigationVariant === "horizontal"
    ? `<div class="bee-ui-horizontal-navigation">${navigation}</div>`
    : `<aside class="bee-ui-sidebar">${navigation}</aside>`;
  const initialMode = options.initialMode === "dark" ? "dark" : options.initialMode === "light" ? "light" : manifest.defaultMode ?? "light";
  const appearanceBootstrap = options.templateSelector
    ? `<script>document.documentElement.dataset.beeActiveMode="${initialMode}";</script>`
    : "";
  const shell = surface === "dashboard"
    ? `<a class="bee-skip-link" href="#bee-main-content">Saltar al contenido principal</a><header class="bee-ui-topbar"><a href="/dashboard" class="bee-ui-brand">${brand}</a>${navigationVariant === "horizontal" ? navigationRegion : ""}${templateSelector}</header><div class="bee-ui-app-shell${navigationVariant === "horizontal" ? " bee-ui-app-shell--horizontal" : ""}">${navigationVariant === "horizontal" ? "" : navigationRegion}${options.content}</div>`
      + (options.templateSelector ? `<script type="module">import { BeeLiteTemplateRuntime } from "/template-runtime/browser-runtime.js";const runtime=new BeeLiteTemplateRuntime({tenantScope:${tenantScope}});const select=document.getElementById("bee-template-choice");const modeToggle=document.getElementById("bee-lite-mode-toggle");const syncModeToggle=()=>{if(!modeToggle)return;const dark=runtime.mode==="dark";modeToggle.textContent=dark?"Tema claro":"Tema oscuro";modeToggle.setAttribute("aria-pressed",dark?"true":"false");modeToggle.setAttribute("aria-label",dark?"Cambiar a modo claro":"Cambiar a modo oscuro");};runtime.initialize({templateId:"${escapeHtml(manifest.id)}"}).then(items=>{select.replaceChildren(...items.map(item=>{const option=document.createElement("option");option.value=item.id;option.textContent=item.id;option.selected=item.id===runtime.activeTemplate;return option;}));syncModeToggle();});select.addEventListener("change",async()=>{const requested=select.value;try{await runtime.select(requested);select.value=runtime.activeTemplate;syncModeToggle();}catch{select.value=runtime.activeTemplate;syncModeToggle();}});modeToggle?.addEventListener("click",()=>{runtime.toggleDashboardMode();syncModeToggle();});const logout=document.getElementById("bee-lite-logout");logout?.addEventListener("click",async()=>{logout.disabled=true;try{const response=await fetch("/auth/logout",{method:"POST",credentials:"same-origin",headers:{Accept:"application/json"}});if(!response.ok)throw new Error("logout");window.location.assign("/login");}catch{logout.disabled=false;}});</script>` : "")
    : `${options.content}`;
  const seo = surface === "public"
    ? `<meta name="description" content="${description}"><meta name="robots" content="index,follow"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}">${canonical}`
    : '<meta name="robots" content="noindex,nofollow">';
    const integrity = options.stylesheetIntegrity ? ` integrity="${escapeHtml(options.stylesheetIntegrity)}" crossorigin="anonymous"` : "";
  return `<!doctype html><html lang="${locale}" class="bee-template-${escapeHtml(manifest.id)}" data-bee-surface="${surface}" data-bee-active-mode="${initialMode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${seo}${appearanceBootstrap}<link rel="stylesheet" href="/template-runtime/structural.css"><link rel="stylesheet" href="/template-runtime/utilities.css"><link id="bee-lite-template-styles" rel="stylesheet" href="${stylesheet}"${integrity}></head><body data-bee-surface="${surface}" data-bee-page-id="${pageId}">${shell}<script type="module" src="/template-runtime/composition-runtime.js"></script></body></html>`;
}
