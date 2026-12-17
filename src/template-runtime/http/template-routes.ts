import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import type { SessionAuthority } from "../../core/session/session-authority.js";
import type { TenantTemplateAuthority } from "../registry/tenant-template-authority.js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";
import { CORE_COMPONENT_PROP_KEYS } from "../contracts/core-component-props.validator.js";
import type { TemplateRegistry } from "../registry/template-registry.js";
import { findBrowserTemplatePackage, listBrowserTemplatePackages } from "../registry/browser-package-catalog.js";
import { validateComposition } from "../composition/composition-validator.js";
import type { ComponentCompositionNode } from "../contracts/component.contract.js";
import { renderTemplateSurface } from "../rendering/surface-renderer.js";
import { renderCompositionToHtml } from "../rendering/composition-renderer.js";

/** Read-only, cacheable metadata endpoints. No tenant or authorization data is exposed. */
export function registerTemplateRoutes(
  app: FastifyInstance,
  registry: TemplateRegistry,
  sessions: SessionAuthority,
  tenantTemplates: TenantTemplateAuthority
): void {
  const isSameOriginCookieMutation = (request: { headers: { authorization?: string; cookie?: string; origin?: string; referer?: string; host?: string }; protocol: string }): boolean => {
    const authorization = request.headers.authorization;
    if (typeof authorization === "string" && authorization.startsWith("Bearer ")) return true;
    const cookie = request.headers.cookie;
    const hasSessionCookie = typeof cookie === "string" && cookie.split(";").some(part => part.trim().startsWith("bee_lite_session="));
    if (!hasSessionCookie) return true;
    const host = request.headers.host;
    const source = request.headers.origin ?? request.headers.referer;
    if (typeof host !== "string" || !host.trim() ||
        typeof source !== "string" || !source.trim() || source === "null") return false;
    try {
      return new URL(source).origin === `${request.protocol}://${host}`;
    } catch {
      return false;
    }
  };

  const resolveTenantContext = async (authorization: string | undefined, cookieHeader?: string) => {
    const bearer = typeof authorization === "string" && authorization.startsWith("Bearer ")
      ? authorization.slice(7).trim()
      : "";
    const cookie = typeof cookieHeader === "string"
      ? cookieHeader.split(";").map(part => part.trim()).find(part => part.startsWith("bee_lite_session="))?.slice("bee_lite_session=".length) ?? ""
      : "";
    const token = bearer || cookie;
    if (!token || token.length > 256 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
    try {
      const context = await sessions.resolve(token, randomUUID());
      return context.scope === "tenant" ? context : null;
    } catch {
      return null;
    }
  };

  app.get("/tenant/template-preferences", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try { return reply.send(await tenantTemplates.get(context)); }
    catch { return reply.code(403).send({ error: "Lite template preferences are unavailable" }); }
  });

  app.put<{ Body: { selectedTemplateId: string } }>("/tenant/template-preferences/selection", {
    schema: { body: { type: "object", required: ["selectedTemplateId"], additionalProperties: false,
      properties: { selectedTemplateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" } } } }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try { return reply.send(await tenantTemplates.select(context, request.body.selectedTemplateId)); }
    catch { return reply.code(403).send({ error: "Template selection was not authorized or is unavailable" }); }
  });

  app.patch<{ Params: { templateId: string }; Body: { enabled: boolean } }>("/tenant/template-preferences/:templateId", {
    schema: {
      params: { type: "object", required: ["templateId"], additionalProperties: false,
        properties: { templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" } } },
      body: { type: "object", required: ["enabled"], additionalProperties: false,
        properties: { enabled: { type: "boolean" } } }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try { return reply.send(await tenantTemplates.setEnabled(context, request.params.templateId, request.body.enabled)); }
    catch { return reply.code(403).send({ error: "Template lifecycle change was not authorized or is invalid" }); }
  });
  app.post<{ Body: { templateId: string; version: string; composition: ComponentCompositionNode } }>("/template-runtime/validate-composition", {
    bodyLimit: 262144,
    schema: {
      body: {
        type: "object",
        required: ["templateId", "version", "composition"],
        additionalProperties: false,
        properties: {
          templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" },
          version: { type: "string", minLength: 1, maxLength: 40 },
          composition: { type: "object" }
        }
      }
    }
  }, async (request, reply) => {
    const template = registry.get(request.body.templateId, request.body.version);
    if (!template) return reply.code(404).send({ valid: false, issues: [{ path: "template", message: "Template version is not registered" }] });
    const issues = validateComposition(request.body.composition, template.manifest);
    return reply.code(issues.length ? 422 : 200).send({ valid: issues.length === 0, issues });
  });

  app.get("/template-runtime/packages", async (_request, reply) => {
    reply.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return { schemaVersion: 1, items: listBrowserTemplatePackages(registry) };
  });

  app.get("/template-runtime/browser-runtime.js", async (_request, reply) => {
    const source = await readFile(
      resolve(process.cwd(), "assets", "template-runtime", "browser-runtime.js"),
      "utf8"
    );
    reply.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    return reply.type("text/javascript; charset=utf-8").send(source);
  });

  app.get<{ Params: { templateId: string; stylesheet: string }; Querystring: { v: string } }>("/assets/templates/:templateId/:stylesheet", {
    schema: {
      params: {
        type: "object",
        required: ["templateId", "stylesheet"],
        additionalProperties: false,
        properties: {
          templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" },
          stylesheet: { type: "string", minLength: 5, maxLength: 100, pattern: "^[a-z0-9][a-z0-9._-]*\\.css$" }
        }
      },
      querystring: {
        type: "object",
        required: ["v"],
        additionalProperties: false,
        properties: { v: { type: "string", minLength: 1, maxLength: 40 } }
      }
    }
  }, async (request, reply) => {
    const browserPackage = findBrowserTemplatePackage(
      registry,
      request.params.templateId,
      request.params.stylesheet,
      request.query.v
    );
    if (!browserPackage) return reply.code(404).send({ error: "Template stylesheet version is not registered" });

    try {
      const css = await readFile(
        resolve(process.cwd(), "assets", "templates", browserPackage.id, browserPackage.stylesheet),
        "utf8"
      );
      reply.header("Cache-Control", "public, max-age=31536000, immutable");
      return reply.type("text/css; charset=utf-8").send(css);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        return reply.code(404).send({ error: "Template stylesheet asset is missing" });
      }
      throw error;
    }
  });

  app.get("/template-runtime/catalog", async (_request, reply) => {
    reply.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    return { schemaVersion: 1, components: CORE_COMPONENT_CATALOG, propKeys: CORE_COMPONENT_PROP_KEYS };
  });

  app.get("/template-runtime/templates", async (_request, reply) => {
    reply.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return {
      items: registry.list().map(template => ({
        manifest: template.manifest,
        status: template.status,
        source: template.source
      }))
    };
  });


  app.get<{ Querystring: { next?: string } }>("/login", {
    schema: {
      querystring: {
        type: "object",
        additionalProperties: false,
        properties: { next: { type: "string", minLength: 1, maxLength: 512 } }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const requested = request.query.next ?? "/dashboard";
    const nextPath = requested.startsWith("/") && !requested.startsWith("//") &&
      !requested.includes("\\") && !/[\u0000-\u001f]/.test(requested)
      ? requested
      : "/dashboard";
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (context) return reply.redirect(303, nextPath);
    const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Iniciar sesión · Bee Cuore Lite</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:1.5rem;font-family:Inter,ui-sans-serif,system-ui,sans-serif;color:#20242c;background:#f8fafc}
main{width:min(100%,26rem);padding:2rem;border:1px solid #e5e7eb;border-radius:1rem;background:#fff;box-shadow:0 12px 40px #0f172a0d}
h1{margin:0 0 .5rem;font-size:1.5rem}p{margin:.25rem 0 1.5rem;color:#64748b}
label{display:grid;gap:.4rem;margin:1rem 0;font-size:.9rem;font-weight:600}
input{width:100%;min-height:2.8rem;padding:.65rem .75rem;border:1px solid #cbd5e1;border-radius:.5rem;font:inherit}
button{width:100%;min-height:2.9rem;margin-top:.75rem;border:0;border-radius:.5rem;background:#20242c;color:#fff;font:inherit;font-weight:650;cursor:pointer}
button:disabled{opacity:.6;cursor:wait}#login-error{min-height:1.25rem;color:#b42318;font-size:.9rem}
</style>
</head>
<body>
<main data-next="${nextPath.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}">
<h1>Iniciar sesión</h1>
<p>Accede a tu instalación de Bee Cuore Lite.</p>
<form id="bee-lite-login">
<label for="email">Correo electrónico<input id="email" name="email" type="email" autocomplete="username" required maxlength="254"></label>
<label for="password">Contraseña<input id="password" name="password" type="password" autocomplete="current-password" required maxlength="1024"></label>
<div id="login-error" role="status" aria-live="polite"></div>
<button id="login-submit" type="submit">Entrar</button>
</form>
</main>
<script>
const form=document.getElementById("bee-lite-login");
const error=document.getElementById("login-error");
const button=document.getElementById("login-submit");
form.addEventListener("submit",async event=>{
 event.preventDefault();error.textContent="";button.disabled=true;
 try{
  const response=await fetch("/auth/login",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({email:form.elements.email.value,password:form.elements.password.value})});
  if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload.error||"No se pudo iniciar sesión");}
  const next=document.querySelector("main").dataset.next||"/dashboard";
  window.location.assign(next);
 }catch(reason){error.textContent=reason instanceof Error?reason.message:"No se pudo iniciar sesión";button.disabled=false;}
});
</script>
</body>
</html>`;
    return reply.type("text/html; charset=utf-8").send(html);
  });

  app.get<{ Querystring: { template?: string } }>("/dashboard", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) {
      const requestedPath = request.raw.url ?? "/dashboard";
      return reply.redirect(303, `/login?next=${encodeURIComponent(requestedPath)}`);
    }
    let preferences;
    try {
      preferences = await tenantTemplates.get(context);
    } catch {
      return reply.code(503).send("Tenant template preferences are unavailable");
    }
    const templateId = preferences.selectedTemplateId;
    const registered = registry.list().find(item => item.manifest.id === templateId
      && item.manifest.layouts.includes("dashboard")
      && preferences.enabledTemplateIds.includes(item.manifest.id));
    const browserPackage = listBrowserTemplatePackages(registry).find(item => item.id === templateId);
    if (!registered || !browserPackage) return reply.code(404).send("Dashboard template not found");
    const html = renderTemplateSurface({
      surface: "dashboard",
      locale: "es",
      tenantScope: "lite",
      manifest: registered.manifest,
      stylesheet: browserPackage.stylesheet,
      title: "Dashboard · Bee Cuore Lite",
      description: "Área de trabajo de Bee Cuore Lite.",
      brand: "Bee Cuore Lite",
      templateSelector: true,
      content: renderCompositionToHtml({
        componentId: "bee-ui-page",
        slots: {
          header: [{ componentId: "bee-ui-page-header", slots: {
            default: [{ componentId: "bee-ui-page-title", props: { title: "Dashboard" } }]
          }}],
          default: [{ componentId: "bee-ui-page-description", props: { description: "Área de trabajo de la instalación." } }]
        }
      }, registered.manifest)
    });
    reply.header("Cache-Control", "no-store");
    return reply.type("text/html; charset=utf-8").send(html);
  });

  app.get("/dashboard/settings", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, `/login?next=${encodeURIComponent(request.raw.url ?? "/dashboard/settings")}`);
    let preferences;
    try {
      preferences = await tenantTemplates.get(context);
    } catch {
      return reply.code(503).send("Tenant template preferences are unavailable");
    }
    const templateId = preferences.selectedTemplateId;
    const registered = registry.list().find(item => item.manifest.id === templateId
      && item.manifest.layouts.includes("dashboard")
      && preferences.enabledTemplateIds.includes(item.manifest.id));
    const browserPackage = listBrowserTemplatePackages(registry).find(item => item.id === templateId);
    if (!registered || !browserPackage) return reply.code(404).send("Dashboard template not found");
    const escape = (value: string): string => value.replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character] ?? character);
    const templateRows = registry.list()
      .filter(item => item.manifest.layouts.includes("dashboard"))
      .map(item => {
        const enabled = preferences.enabledTemplateIds.includes(item.manifest.id);
        const selected = preferences.selectedTemplateId === item.manifest.id;
        return `<li class="bee-lite-template-row"><div><strong>${escape(item.manifest.displayName)}</strong><p>${escape(item.manifest.id)} · v${escape(item.manifest.version)}${selected ? " · Activa" : ""}</p></div><button type="button" data-template-id="${escape(item.manifest.id)}" data-enabled="${enabled ? "true" : "false"}">${enabled ? "Desactivar" : "Activar"}</button></li>`;
      }).join("");
    const content = `<main class="bee-ui-page"><header><h1>Configuración</h1><p>Gestiona las plantillas disponibles en esta instalación.</p></header><section aria-labelledby="templates-heading"><h2 id="templates-heading">Plantillas del Dashboard</h2><p>La plantilla activa se cambia desde el selector superior. Mantén al menos una plantilla habilitada.</p><ul class="bee-lite-template-list">${templateRows}</ul><p id="bee-lite-template-status" role="status" aria-live="polite"></p></section></main><style>.bee-lite-template-list{list-style:none;padding:0;display:grid;gap:.75rem;max-width:48rem}.bee-lite-template-row{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.65rem;background:var(--bee-ui-surface,#fff)}.bee-lite-template-row p{margin:.25rem 0 0;color:var(--bee-ui-muted,#64748b);font-size:.875rem}.bee-lite-template-row button{padding:.55rem .8rem;border:1px solid var(--bee-ui-border,#cbd5e1);border-radius:.45rem;background:var(--bee-ui-surface,#fff);color:inherit;cursor:pointer}</style><script>const statusNode=document.getElementById("bee-lite-template-status");document.querySelectorAll("[data-template-id]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;statusNode.textContent="Guardando…";const id=button.dataset.templateId;const enabled=button.dataset.enabled!=="true";try{const response=await fetch("/tenant/template-preferences/"+encodeURIComponent(id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({enabled})});if(!response.ok)throw new Error("No tienes permiso o no se pudo actualizar la plantilla.");window.location.reload();}catch(error){statusNode.textContent=error instanceof Error?error.message:"No se pudo actualizar la plantilla.";button.disabled=false;}}));</script>`;
    const html = renderTemplateSurface({
      surface: "dashboard",
      locale: "es",
      tenantScope: "lite",
      manifest: registered.manifest,
      stylesheet: browserPackage.stylesheet,
      title: "Configuración · Bee Cuore Lite",
      description: "Configuración de la instalación.",
      brand: "Bee Cuore Lite",
      templateSelector: true,
      content
    });
    reply.header("Cache-Control", "no-store");
    return reply.type("text/html; charset=utf-8").send(html);
  });

  app.get<{ Querystring: { template?: string } }>("/public", async (request, reply) => {
    const templateId = request.query.template ?? "aura";
    const registered = registry.list().find(item => item.manifest.id === templateId && item.manifest.layouts.includes("public"));
    const browserPackage = listBrowserTemplatePackages(registry).find(item => item.id === templateId);
    if (!registered || !browserPackage) return reply.code(404).send("Public template not found");
    const html = renderTemplateSurface({
      surface: "public",
      locale: "es",
      manifest: registered.manifest,
      stylesheet: browserPackage.stylesheet,
      title: "Bee Cuore Lite",
      description: "Sitio público de Bee Cuore Lite.",
      brand: "Bee Cuore Lite",
      canonicalUrl: `${request.protocol}://${request.hostname}/public`,
      content: renderCompositionToHtml({
        componentId: "bee-ui-page",
        slots: {
          header: [{ componentId: "bee-ui-page-header", slots: {
            default: [{ componentId: "bee-ui-page-title", props: { title: "Bee Cuore Lite" } }]
          }}],
          default: [{ componentId: "bee-ui-page-description", props: { description: "Sitio público de la instalación." } }]
        }
      }, registered.manifest)
    });
    reply.header("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return reply.type("text/html; charset=utf-8").send(html);
  });


  app.post<{ Body: { templateId: string; version: string; surface: "dashboard" | "public"; composition: ComponentCompositionNode } }>("/template-runtime/render-composition", {
    bodyLimit: 262144,
    schema: {
      body: {
        type: "object",
        required: ["templateId", "version", "surface", "composition"],
        additionalProperties: false,
        properties: {
          templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" },
          version: { type: "string", minLength: 1, maxLength: 40 },
          surface: { type: "string", enum: ["dashboard", "public"] },
          composition: { type: "object" }
        }
      }
    }
  }, async (request, reply) => {
    const template = registry.get(request.body.templateId, request.body.version);
    if (!template || !template.manifest.layouts.includes(request.body.surface)) {
      return reply.code(404).send({ rendered: false, error: "Template surface is not registered" });
    }
    const issues = validateComposition(request.body.composition, template.manifest);
    if (issues.length) return reply.code(422).send({ rendered: false, issues });
    const html = renderCompositionToHtml(request.body.composition, template.manifest);
    return reply.type("text/html; charset=utf-8").send(html);
  });

}
