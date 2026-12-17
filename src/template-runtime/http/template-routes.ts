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

  app.get<{ Querystring: { template?: string } }>("/dashboard", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send("Tenant authentication required");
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

  app.get<{ Querystring: { template?: string } }>("/public", async (request, reply) => {
    const templateId = request.query.template ?? "aura";
    const registered = registry.list().find(item => item.manifest.id === templateId && item.manifest.layouts.includes("public"));
    const browserPackage = listBrowserTemplatePackages(registry).find(item => item.id === templateId);
    if (!registered || !browserPackage) return reply.code(404).send("Public template not found");
    const html = renderTemplateSurface({
      surface: "public",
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
