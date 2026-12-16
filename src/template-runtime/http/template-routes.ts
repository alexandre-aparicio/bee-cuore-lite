import type { FastifyInstance } from "fastify";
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
export function registerTemplateRoutes(app: FastifyInstance, registry: TemplateRegistry): void {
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
    const templateId = request.query.template ?? "aura";
    const registered = registry.list().find(item => item.manifest.id === templateId && item.manifest.layouts.includes("dashboard"));
    const browserPackage = listBrowserTemplatePackages(registry).find(item => item.id === templateId);
    if (!registered || !browserPackage) return reply.code(404).send("Dashboard template not found");
    const html = renderTemplateSurface({
      surface: "dashboard",
      manifest: registered.manifest,
      stylesheet: browserPackage.stylesheet,
      title: "Dashboard · Bee Cuore Lite",
      description: "Área de trabajo de Bee Cuore Lite.",
      content: renderCompositionToHtml({
        componentId: "bee-ui-app-shell",
        slots: {
          header: [{ componentId: "bee-ui-topbar", slots: {
            leading: [{ componentId: "bee-ui-page-title", props: { title: "Bee Cuore Lite" } }]
          }}],
          navigation: [{ componentId: "bee-ui-sidebar", slots: {
            primary: [{ componentId: "bee-ui-navigation-menu", props: { items: registered.manifest.navigation } }]
          }}],
          content: [{ componentId: "bee-ui-page", slots: {
            header: [{ componentId: "bee-ui-page-header", slots: {
              default: [
                { componentId: "bee-ui-page-title", props: { title: "Dashboard" } },
                { componentId: "bee-ui-page-description", props: { description: "Área de trabajo de la instalación." } }
              ]
            }}]
          }}]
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
      canonicalUrl: `${request.protocol}://${request.hostname}/public`,
      content: renderCompositionToHtml({
        componentId: "bee-ui-page",
        slots: {
          header: [{ componentId: "bee-ui-page-header", slots: {
            default: [
              { componentId: "bee-ui-page-title", props: { title: "Bee Cuore Lite" } },
              { componentId: "bee-ui-page-description", props: { description: "Sitio público de la instalación." } }
            ]
          }}]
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
