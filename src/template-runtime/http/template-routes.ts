import type { FastifyInstance } from "fastify";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";
import { CORE_COMPONENT_PROP_KEYS } from "../contracts/core-component-props.validator.js";
import type { TemplateRegistry } from "../registry/template-registry.js";
import { validateComposition } from "../composition/composition-validator.js";
import type { ComponentCompositionNode } from "../contracts/component.contract.js";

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
}
