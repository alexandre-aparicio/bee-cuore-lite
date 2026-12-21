import { randomUUID } from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { SessionAuthority } from "../../core/session/session-authority.js";
import type { TenantTemplateAuthority } from "../registry/tenant-template-authority.js";
import type { LitePublicSiteAuthority } from "../registry/public-site-authority.js";
import type { MembershipAuthority } from "../../core/membership/membership-authority.js";
import type { AccountAuthority } from "../../core/identity/account-authority.js";
import type { LiteTemplatePackageAuthority } from "../registry/template-package-authority.js";
import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { parseLiteTemplateZip } from "../packages/template-package-zip.parser.js";
import { createMemberCursorReference, createMemberReference } from "../../core/membership/member-reference.js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { CORE_COMPONENT_CATALOG } from "../catalog/core-components.js";
import { CORE_COMPONENT_PROP_KEYS } from "../contracts/core-component-props.validator.js";
import type { TemplateRegistry } from "../registry/template-registry.js";
import { findBrowserTemplatePackage } from "../registry/browser-package-catalog.js";
import { validateComposition } from "../composition/composition-validator.js";
import type { ComponentCompositionNode } from "../contracts/component.contract.js";
import { renderTemplateSurface } from "../rendering/surface-renderer.js";
import { LITE_APPLICATION_NAVIGATION, LITE_APPLICATION_PAGES } from "../../application/application-navigation.js";
import { renderCompositionFallbackToHtml, renderCompositionToHtml } from "../rendering/composition-renderer.js";

/** Read-only, cacheable metadata endpoints. No tenant or authorization data is exposed. */
export function registerTemplateRoutes(
  app: FastifyInstance,
  registry: TemplateRegistry,
  sessions: SessionAuthority,
  tenantTemplates: TenantTemplateAuthority,
  publicSite: LitePublicSiteAuthority,
  memberships: MembershipAuthority,
  accounts: AccountAuthority,
  packages: LiteTemplatePackageAuthority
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

  const resolveDashboardTemplate = async (selectedTemplateId: string, enabledTemplateIds: readonly string[]) => {
    const browserPackages = await packages.listBrowserPackages();
    const candidates = registry.list()
      .filter(item => item.status === "enabled" && item.manifest.layouts.includes("dashboard")
        && enabledTemplateIds.includes(item.manifest.id))
      .sort((left, right) =>
        Number(Boolean(right.manifest.defaultFor?.includes("dashboard"))) - Number(Boolean(left.manifest.defaultFor?.includes("dashboard")))
        || left.manifest.id.localeCompare(right.manifest.id)
      );
    const selected = candidates.find(item => item.manifest.id === selectedTemplateId
      && browserPackages.some(asset => asset.id === item.manifest.id && asset.version === item.manifest.version));
    const template = selected ?? candidates.find(item =>
      browserPackages.some(asset => asset.id === item.manifest.id && asset.version === item.manifest.version)
    );
    const browserPackage = template
      ? browserPackages.find(item => item.id === template.manifest.id && item.version === template.manifest.version)
      : undefined;
    return { template, browserPackage };
  };

  const registerBlankSettingsPage = (path: string, pageId: string, pageTitle: string): void => {
    app.get(path, async (request, reply) => {
      const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
      if (!context) return reply.redirect(303, "/login?next=" + encodeURIComponent(request.raw.url ?? path));
      let preferences;
      try {
        preferences = await tenantTemplates.get(context);
      } catch {
        return reply.code(503).header("Cache-Control", "no-store").send("Tenant template preferences are unavailable");
      }
      const appearanceMode = await tenantTemplates.getAppearanceMode(context);
      const resolvedTemplate = await resolveDashboardTemplate(preferences.selectedTemplateId, preferences.enabledTemplateIds);
      const registered = resolvedTemplate.template;
      const browserPackage = resolvedTemplate.browserPackage;
      if (!registered || !browserPackage) {
        return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");
      }
      const composition: ComponentCompositionNode = { componentId: "bee-ui-page" };
      const issues = validateComposition(composition, registered.manifest);
      if (issues.length) return reply.code(500).header("Cache-Control", "no-store").send({ error: "Settings page composition is invalid" });
      let content: string;
      try {
        content = renderCompositionToHtml(composition, registered.manifest, { pageId });
      } catch {
        return reply.code(500).header("Cache-Control", "no-store").send({ error: "Settings page composition could not be rendered" });
      }
      let html: string;
      try {
        html = renderTemplateSurface({
          surface: "dashboard",
          pageId,
          navigation: LITE_APPLICATION_NAVIGATION,
          navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard",
          tenantScope: "lite",
          initialMode: appearanceMode,
          manifest: registered.manifest,
          stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
          stylesheetIntegrity: browserPackage.stylesheetIntegrity,
          title: pageTitle + " · Bee Cuore Lite",
          description: pageTitle,
          brand: "Bee Cuore Lite",
          templateSelector: true,
          content
        });
      } catch {
        return reply.code(500).header("Cache-Control", "no-store").send({ error: "Settings page surface is unavailable" });
      }
      reply.header("Cache-Control", "no-store");
      return reply.type("text/html; charset=utf-8").send(html);
    });
  };

  registerBlankSettingsPage(LITE_APPLICATION_PAGES.settingsGeneral.path, LITE_APPLICATION_PAGES.settingsGeneral.id, LITE_APPLICATION_PAGES.settingsGeneral.label);
  registerBlankSettingsPage(LITE_APPLICATION_PAGES.settingsLanguages.path, LITE_APPLICATION_PAGES.settingsLanguages.id, LITE_APPLICATION_PAGES.settingsLanguages.label);

  app.get("/tenant/template-preferences", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try { return reply.send(await tenantTemplates.get(context)); }
    catch { return reply.code(403).send({ error: "Lite template preferences are unavailable" }); }
  });


  app.get("/tenant/appearance-preference", async (request, reply) => {
    reply.header("Cache-Control", "private, no-store");
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      return reply.send({ mode: await tenantTemplates.getAppearanceMode(context) });
    } catch {
      return reply.code(403).send({ error: "Lite appearance preference is unavailable" });
    }
  });

  app.put<{ Body: { mode: "light" | "dark" } }>("/tenant/appearance-preference", {
    schema: {
      body: {
        type: "object",
        required: ["mode"],
        additionalProperties: false,
        properties: { mode: { type: "string", enum: ["light", "dark"] } }
      }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "private, no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      const mode = await tenantTemplates.setAppearanceMode(context, request.body.mode);
      return reply.send({ mode, saved: true });
    } catch {
      return reply.code(422).send({ error: "Lite appearance preference could not be saved" });
    }
  });

  app.get<{ Params: { templateId: string } }>("/tenant/template-preferences/:templateId/custom.css", {
    schema: { params: { type: "object", required: ["templateId"], additionalProperties: false,
      properties: { templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" } } } }
  }, async (request, reply) => {
    reply.header("Cache-Control", "private, no-store");
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      const css = await tenantTemplates.getCustomCss(context, request.params.templateId);
      reply.header("Content-Type", "text/css; charset=utf-8");
      reply.header("X-Content-Type-Options", "nosniff");
      return reply.send(css);
    } catch {
      return reply.code(404).send({ error: "Tenant custom CSS is unavailable" });
    }
  });

  app.put<{ Params: { templateId: string }; Body: { css: string } }>("/tenant/template-preferences/:templateId/custom.css", {
    bodyLimit: 65536,
    schema: {
      params: { type: "object", required: ["templateId"], additionalProperties: false,
        properties: { templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" } } },
      body: { type: "object", required: ["css"], additionalProperties: false,
        properties: { css: { type: "string", maxLength: 32768 } } }
    }
  }, async (request, reply) => {
    reply.header("Cache-Control", "private, no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      const css = await tenantTemplates.setCustomCss(context, request.params.templateId, request.body.css);
      return reply.send({ templateId: request.params.templateId, css, saved: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Tenant custom CSS could not be saved";
      return reply.code(422).send({ error: message });
    }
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
    if (!template || template.status !== "enabled") return reply.code(404).send({ valid: false, issues: [{ path: "template", message: "Template version is not registered" }] });
    const issues = validateComposition(request.body.composition, template.manifest);
    return reply.code(issues.length ? 422 : 200).send({ valid: issues.length === 0, issues });
  });


  app.get("/tenant/template-packages", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      await tenantTemplates.assertCanManage(context);
      return reply.send({ items: await packages.listInventory() });
    } catch {
      return reply.code(403).send({ error: "Only the Lite Tenant Owner or an Admin can inspect installed packages" });
    }
  });

  app.post<{ Body: { manifest: TemplateManifest; css: string } }>("/tenant/template-packages", {
    bodyLimit: 1100000,
    schema: { body: { type: "object", required: ["manifest", "css"], additionalProperties: false,
      properties: { manifest: { type: "object" }, css: { type: "string", minLength: 1, maxLength: 1048576 } } } }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      await tenantTemplates.assertCanManage(context);
      const installed = await packages.install(request.body.manifest, request.body.css);
      return reply.code(201).send(installed);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Template package could not be installed";
      return reply.code(message.includes("already has different content") ? 409 : 422).send({ error: message });
    }
  });

  app.post<{ Body: { archiveBase64: string } }>("/tenant/template-packages/install-zip", {
    bodyLimit: 11 * 1024 * 1024,
    schema: { body: { type: "object", required: ["archiveBase64"], additionalProperties: false,
      properties: { archiveBase64: { type: "string", minLength: 1, maxLength: 11 * 1024 * 1024 } } } }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
    try {
      await tenantTemplates.assertCanManage(context);
      const encoded = request.body.archiveBase64;
      if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
        return reply.code(400).send({ error: "Template ZIP must be valid base64" });
      }
      const archive = Buffer.from(encoded, "base64");
      if (archive.toString("base64") !== encoded) return reply.code(400).send({ error: "Template ZIP base64 is not canonical" });
      const parsed = parseLiteTemplateZip(archive);
      const installed = await packages.install(parsed.manifest, parsed.css, parsed.archiveSha256);
      return reply.code(201).send(installed);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Template ZIP could not be installed";
      return reply.code(message.includes("already has different content") ? 409 : 422).send({ error: message });
    }
  });

  app.patch<{ Params: { templateId: string; version: string }; Body: { status: "enabled" | "disabled" | "error" } }>(
    "/tenant/template-packages/:templateId/:version/status",
    { schema: {
      params: { type: "object", required: ["templateId", "version"], additionalProperties: false,
        properties: { templateId: { type: "string", pattern: "^[a-z][a-z0-9-]*$", maxLength: 80 }, version: { type: "string", minLength: 1, maxLength: 40 } } },
      body: { type: "object", required: ["status"], additionalProperties: false,
        properties: { status: { type: "string", enum: ["enabled", "disabled", "error"] } } }
    } }, async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
      const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
      if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
      try {
        await tenantTemplates.assertCanManage(context);
        await packages.setStatus(request.params.templateId, request.params.version, request.body.status);
        return reply.send({ id: request.params.templateId, version: request.params.version, status: request.body.status });
      } catch {
        return reply.code(422).send({ error: "Template lifecycle transition is invalid" });
      }
    }
  );

  app.delete<{ Params: { templateId: string; version: string } }>(
    "/tenant/template-packages/:templateId/:version",
    { schema: { params: { type: "object", required: ["templateId", "version"], additionalProperties: false,
      properties: { templateId: { type: "string", pattern: "^[a-z][a-z0-9-]*$", maxLength: 80 }, version: { type: "string", minLength: 1, maxLength: 40 } } } } },
    async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
      const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
      if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
      try {
        await tenantTemplates.assertCanManage(context);
        await packages.uninstall(request.params.templateId, request.params.version);
        return reply.code(204).send();
      } catch {
        return reply.code(422).send({ error: "Template package cannot be uninstalled" });
      }
    }
  );

  app.post<{ Params: { templateId: string; version: string } }>(
    "/tenant/template-packages/:templateId/:version/rollback",
    { schema: { params: { type: "object", required: ["templateId", "version"], additionalProperties: false,
      properties: { templateId: { type: "string", pattern: "^[a-z][a-z0-9-]*$", maxLength: 80 }, version: { type: "string", minLength: 1, maxLength: 40 } } } } },
    async (request, reply) => {
      reply.header("Cache-Control", "no-store");
      if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
      const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
      if (!context) return reply.code(401).send({ error: "Lite Tenant authentication required" });
      try {
        await tenantTemplates.assertCanManage(context);
        await packages.rollback(request.params.templateId, request.params.version);
        return reply.send({ id: request.params.templateId, version: request.params.version, status: "enabled" });
      } catch {
        return reply.code(422).send({ error: "Rollback artifact is unavailable or invalid" });
      }
    }
  );

  app.get<{ Params: { templateId: string; version: string } }>(
    "/template-runtime/packages/:templateId/:version/styles.css",
    { schema: { params: { type: "object", required: ["templateId", "version"], additionalProperties: false,
      properties: { templateId: { type: "string", pattern: "^[a-z][a-z0-9-]*$", maxLength: 80 }, version: { type: "string", minLength: 1, maxLength: 40 } } } } },
    async (request, reply) => {
      const artifact = await packages.getStylesheet(request.params.templateId, request.params.version);
      if (!artifact) return reply.code(404).send({ error: "Active template stylesheet is unavailable" });
      reply.header("Cache-Control", "public, max-age=31536000, immutable");
      reply.header("ETag", "\"" + artifact.sha256 + "\"");
      reply.header("X-Content-Type-Options", "nosniff");
      return reply.type("text/css; charset=utf-8").send(artifact.css);
    }
  );

  app.get("/template-runtime/packages", async (_request, reply) => {
    reply.header("Cache-Control", "no-store");
    return { schemaVersion: 1, items: await packages.listBrowserPackages() };
  });

  app.get("/template-runtime/utilities.css", async (_request, reply) => {
    const source = await readFile(
      resolve(process.cwd(), "dist", "template-runtime-utilities.css"),
      "utf8"
    );
    reply.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    return reply.type("text/css; charset=utf-8").send(source);
  });

  app.get("/template-runtime/structural.css", async (_request, reply) => {
    const source = await readFile(
      resolve(process.cwd(), "assets", "template-runtime", "structural.css"),
      "utf8"
    );
    reply.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    return reply.type("text/css; charset=utf-8").send(source);
  });

  app.get("/template-runtime/browser-runtime.js", async (_request, reply) => {
    const source = await readFile(
      resolve(process.cwd(), "assets", "template-runtime", "browser-runtime.js"),
      "utf8"
    );
    reply.header("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    return reply.type("text/javascript; charset=utf-8").send(source);
  });

  app.get("/template-runtime/composition-runtime.js", async (_request, reply) => {
    const source = await readFile(
      resolve(process.cwd(), "assets", "template-runtime", "composition-runtime.js"),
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
    reply.header("Cache-Control", "no-store");
    return {
      items: registry.list().filter(template => template.status === "enabled").map(template => ({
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
    const configuredLocale = process.env.BEE_LITE_DEFAULT_LOCALE?.trim() || "es-ES";
    const loginLocale = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(configuredLocale) ? configuredLocale : "es-ES";
    const html = `<!doctype html>
<html lang="${loginLocale}">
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
    const appearanceMode = await tenantTemplates.getAppearanceMode(context);
    const templateId = preferences.selectedTemplateId;
    const resolvedTemplate = await resolveDashboardTemplate(templateId, preferences.enabledTemplateIds);
    const registered = resolvedTemplate.template;
    const browserPackage = resolvedTemplate.browserPackage;
    if (!registered || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");
    const dashboardComposition: ComponentCompositionNode = { componentId: "bee-ui-page" };
    const dashboardIssues = validateComposition(dashboardComposition, registered.manifest);
    let dashboardFailed = dashboardIssues.length > 0;
    let dashboardContent = renderCompositionFallbackToHtml();
    if (!dashboardFailed) {
      try {
        dashboardContent = renderCompositionToHtml(dashboardComposition, registered.manifest, {
          pageId: "dashboard"
        });
      } catch {
        dashboardFailed = true;
      }
    }
    let html: string;
    try {
      html = renderTemplateSurface({
        surface: "dashboard",
        navigation: LITE_APPLICATION_NAVIGATION,
        navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard",
        pageId: "dashboard",
        initialMode: appearanceMode,
                tenantScope: "lite",
        manifest: registered.manifest,
        stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
        stylesheetIntegrity: browserPackage.stylesheetIntegrity,
        title: "Dashboard · Bee Cuore Lite",
        description: "Área de trabajo de Bee Cuore Lite.",
        brand: "Bee Cuore Lite",
        templateSelector: true,
        content: dashboardContent
      });
    } catch {
      return reply.code(500).header("Cache-Control", "no-store")
        .send({ error: "Dashboard surface is unavailable" });
    }
    reply.header("Cache-Control", "no-store");
    return reply.code(dashboardFailed ? 500 : 200).type("text/html; charset=utf-8").send(html);
  });

  app.get("/dashboard/members", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, `/login?next=${encodeURIComponent(request.raw.url ?? "/dashboard/members")}`);
    const preferences = await tenantTemplates.get(context);
    const appearanceMode = await tenantTemplates.getAppearanceMode(context);
    const resolvedTemplate = await resolveDashboardTemplate(preferences.selectedTemplateId, preferences.enabledTemplateIds);
    const template = resolvedTemplate.template;
    const browserPackage = resolvedTemplate.browserPackage;
    if (!template || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");

    let rows: Readonly<Record<string, unknown>>[] = [];
    let memberOptions: Readonly<Record<string, unknown>>[] = [];
    let nextCursorMask: string | null = null;
    let accessDenied = false;
    try {
      const actor = await memberships.resolveCurrent(context);
      if (actor.role !== "owner" && actor.role !== "admin") {
        accessDenied = true;
      } else {
        const page = await memberships.listPageForCurrentTenant(context, { limit: 100 });
        nextCursorMask = page.nextCursor ? createMemberCursorReference(context, page.nextCursor) : null;
        const accountsById = new Map((await accounts.findManyByIds(page.items.map(item => item.userId)))
          .map(account => [account._id, account]));
        rows = page.items.map(member => {
          const account = accountsById.get(member.userId);
          const displayName = account?.displayName?.trim() || account?.email || "Miembro";
          return {
            name: displayName,
            email: account?.email ?? "—",
            role: member.role === "owner" ? "Owner" : member.role === "custom" ? "Personalizado" : member.role,
            status: member.status === "active" ? "Activo" : member.status === "suspended" ? "Suspendido" : "Revocado"
          };
        });
        memberOptions = page.items.map(member => {
          const account = accountsById.get(member.userId);
          const displayName = account?.displayName?.trim() || account?.email || "Miembro";
          const label = account?.email && account.displayName
            ? `${displayName} · ${account.email}` : displayName;
          return {
            value: createMemberReference(context, member.userId),
            label,
            disabled: member.role === "owner" || member.role === "custom"
          };
        });
      }
    } catch {
      accessDenied = true;
    }

    const composition: ComponentCompositionNode = accessDenied
      ? {
          componentId: "bee-ui-page",
          slots: {
            header: [{ componentId: "bee-ui-page-header", slots: {
              default: [{ componentId: "bee-ui-page-identity", props: {
                title: "Miembros", description: "Administración de miembros del Tenant."
              }}]
            }}],
            default: [{ componentId: "bee-ui-error-state", props: {
              title: "Acceso restringido",
              description: "Solo el Owner o un Admin del Tenant pueden consultar y administrar sus miembros."
            }}]
          }
        }
      : {
          componentId: "bee-ui-page",
          slots: {
            header: [{ componentId: "bee-ui-page-header", slots: {
              default: [{ componentId: "bee-ui-page-identity", props: {
                title: "Miembros", description: "Consulta las cuentas y administra sus roles y estados."
              }}]
            }}],
            default: [
              { componentId: "bee-ui-form-section", props: {
                title: "Administrar miembro", description: "Owner y roles personalizados están protegidos. Los cambios se validan de nuevo en el servidor.",
              }, slots: { default: [
                { componentId: "bee-ui-form-field", props: { label: "Miembro", forId: "bee-member-target" }, slots: {
                  default: [{ componentId: "bee-ui-select", props: {
                    id: "bee-member-target",
                    options: [{ value: "", label: "Selecciona un miembro" }, ...memberOptions]
                  }, bindings: { actions: {
                    valueChange: { kind: "intent", actionId: "member-selected", forwardEventPayload: true }
                  }} }]
                }},
                { componentId: "bee-ui-form-field", props: { label: "Nuevo rol", forId: "bee-member-role" }, slots: {
                  default: [{ componentId: "bee-ui-select", props: {
                    id: "bee-member-role", disabled: true,
                    options: [
                      { value: "", label: "Selecciona un rol" },
                      { value: "admin", label: "Admin" },
                      { value: "manager", label: "Manager" },
                      { value: "member", label: "Miembro" },
                      { value: "guest", label: "Invitado" }
                    ]
                  }}]
                }},
                { componentId: "bee-ui-form-field", props: { label: "Nuevo estado", forId: "bee-member-status" }, slots: {
                  default: [{ componentId: "bee-ui-select", props: {
                    id: "bee-member-status", disabled: true,
                    options: [{ value: "", label: "Selecciona un estado" }, { value: "active", label: "Activo" }, { value: "suspended", label: "Suspendido" }]
                  }}]
                }},
                { componentId: "bee-ui-form-actions", slots: { end: [
                  { componentId: "bee-ui-action-button", props: { label: "Guardar rol", disabled: true }, bindings: { actions: {
                    requested: { kind: "intent", actionId: "update-member-role" }
                  }}},
                  { componentId: "bee-ui-action-button", props: { label: "Guardar estado", disabled: true }, bindings: { actions: {
                    requested: { kind: "intent", actionId: "update-member-status" }
                  }}}
                ]}}
              ]}},
              { componentId: "bee-ui-catalog-table", props: {
                columns: [
                  { key: "name", label: "Miembro" },
                  { key: "email", label: "Correo" },
                  { key: "role", label: "Rol" },
                  { key: "status", label: "Estado" }
                ],
                rows,
                emptyLabel: "Todavía no hay miembros registrados."
              }},
              { componentId: "bee-ui-action-button", props: {
                label: "Cargar más", disabled: !nextCursorMask
              }, bindings: { actions: {
                requested: { kind: "intent", actionId: "load-more-members" }
              }}}
            ]
          }
        };
    const issues = validateComposition(composition, template.manifest);
    let failed = issues.length > 0;
    let content = renderCompositionFallbackToHtml();
    if (!failed) {
      try {
        content = renderCompositionToHtml(composition, template.manifest, { pageId: "dashboard-members" })
          + (accessDenied ? "" : `<p id="bee-members-status" class="bee-ui-notice" role="status" aria-live="polite" data-next-cursor="${nextCursorMask ?? ""}">${nextCursorMask ? "Se muestran los primeros 100 miembros." : "Todos los miembros están cargados."} Los cambios se comprueban en el servidor.</p>`);
      } catch {
        failed = true;
      }
    }
    let html: string;
    try {
      html = renderTemplateSurface({
        surface: "dashboard",
        navigation: LITE_APPLICATION_NAVIGATION,
        navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard", pageId: "dashboard-members", tenantScope: "lite",
        manifest: template.manifest, stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
        stylesheetIntegrity: browserPackage.stylesheetIntegrity,
        title: "Miembros · Bee Cuore Lite", description: "Administración de miembros del Tenant.",
        brand: "Bee Cuore Lite", templateSelector: true, content
      });
    } catch {
      return reply.code(500).header("Cache-Control", "no-store").send({ error: "Members surface is unavailable" });
    }
    reply.header("Cache-Control", "no-store");
    return reply.code(failed ? 500 : 200).type("text/html; charset=utf-8").send(html);
  });

  app.get("/dashboard/ui-reference", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, `/login?next=${encodeURIComponent(request.raw.url ?? "/dashboard/ui-reference")}`);
    const preferences = await tenantTemplates.get(context);
    const appearanceMode = await tenantTemplates.getAppearanceMode(context);
    const resolvedTemplate = await resolveDashboardTemplate(preferences.selectedTemplateId, preferences.enabledTemplateIds);
    const template = resolvedTemplate.template;
    const browserPackage = resolvedTemplate.browserPackage;
    if (!template || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");

    const sampleProps: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
      "bee-ui-navigation-menu": { items: [{ id: "home", label: "Inicio", href: "/dashboard" }], variant: "compact" },
      "bee-ui-breadcrumbs": { items: [{ label: "Dashboard", href: "/dashboard" }, { label: "Bee UI", current: true }] },
      "bee-ui-page-identity": { eyebrow: "REFERENCIA", title: "Componentes Bee UI", description: "Muestra de los componentes del catálogo neutral." },
      "bee-ui-search-field": { label: "Buscar", placeholder: "Buscar componentes", value: "" },
      "bee-ui-filter-select": { label: "Filtrar", value: "all", options: [{ value: "all", label: "Todos" }, { value: "forms", label: "Formularios" }] },
      "bee-ui-action-button": { label: "Acción de muestra", type: "button" },
      "bee-ui-text-input": { id: "sample-name", type: "text", value: "Ejemplo", placeholder: "Nombre", required: true },
      "bee-ui-textarea": { id: "sample-description", rows: 3, value: "Texto de ejemplo", placeholder: "Descripción" },
      "bee-ui-select": { id: "sample-select", value: "one", options: [{ value: "one", label: "Opción uno" }, { value: "two", label: "Opción dos" }] },
      "bee-ui-checkbox": { id: "sample-check", checked: true },
      "bee-ui-form-field": { label: "Campo de ejemplo", hint: "Texto de ayuda", forId: "sample-name" },
      "bee-ui-form-section": { title: "Sección de formulario", description: "Descripción de sección" },
      "bee-ui-form-layout": { rows: 1 },
      "bee-ui-catalog": { view: "cards" },
      "bee-ui-catalog-table": { emptyLabel: "Sin registros" },
      "bee-ui-data-list": { emptyLabel: "Sin elementos", trackKey: "trackKey" },
      "bee-ui-tabs": { ariaLabel: "Pestañas de muestra", idPrefix: "sample" },
      "bee-ui-avatar-stack": { maxVisible: 3, ariaLabel: "Equipo de muestra" },
      "bee-ui-catalog-card-identity": { title: "Módulo de ejemplo", subtitle: "Descripción breve", version: "1.0.0" },
      "bee-ui-icon": { name: "settings", size: "md", strokeWidth: 2 },
      "bee-ui-empty-state": { title: "Sin resultados", description: "No hay elementos que mostrar." },
      "bee-ui-loading-state": { label: "Cargando datos…" },
      "bee-ui-error-state": { title: "No se pudo cargar", description: "Estado de error de ejemplo." },
      "bee-ui-notice": { tone: "info", role: "status" },
      "bee-ui-badge": { tone: "success" },
      "bee-ui-dialog": { open: true, ariaLabel: "Diálogo de ejemplo", closeOnEscape: true, closeOnBackdrop: true },
      "bee-ui-pagination": { showSize: true, showInfo: true, showControls: true, componentOrder: ["size", "info", "controls"], pageSizeOptions: [10, 25, 50] },
      "bee-ui-notification-center": { emptyLabel: "Sin notificaciones", maxVisible: 5, showAllLabel: "Ver todas", markAllReadLabel: "Marcar todas como leídas" },
      "bee-ui-read-only-field": { label: "Solo lectura" }
    };
    const sampleSlots: Readonly<Record<string, Readonly<Record<string, readonly ComponentCompositionNode[]>>>> = {
      "bee-ui-form-layout": { field: [{ componentId: "bee-ui-form-field", props: { label: "Campo repetido" }, slots: {
        default: [{ componentId: "bee-ui-text-input", props: { id: "repeated-field", value: "Valor" } }]
      }}] },
      "bee-ui-data-list": { item: [{ componentId: "bee-ui-page-identity", props: { title: "Elemento de lista", description: "Renderizado desde un template slot." } }] },
      "bee-ui-pagination": {
        size: [{ componentId: "bee-ui-badge", props: { tone: "info" } }],
        info: [{ componentId: "bee-ui-badge", props: { tone: "neutral" } }],
        controls: [{ componentId: "bee-ui-badge", props: { tone: "success" } }]
      }
    };
    const sampleBindings: Readonly<Record<string, ComponentCompositionNode["bindings"]>> = {
      "bee-ui-search-field": { actions: { valueChange: { kind: "intent", actionId: "reference-value-change", forwardEventPayload: true } } },
      "bee-ui-filter-select": { actions: { valueChange: { kind: "intent", actionId: "reference-value-change", forwardEventPayload: true } } },
      "bee-ui-action-button": { actions: { requested: { kind: "intent", actionId: "reference-action" } } },
      "bee-ui-text-input": { actions: { valueChange: { kind: "intent", actionId: "reference-value-change", forwardEventPayload: true } } },
      "bee-ui-textarea": { actions: { valueChange: { kind: "intent", actionId: "reference-value-change", forwardEventPayload: true } } },
      "bee-ui-select": { actions: { valueChange: { kind: "intent", actionId: "reference-value-change", forwardEventPayload: true } } },
      "bee-ui-checkbox": { actions: { checkedChange: { kind: "intent", actionId: "reference-checked-change", forwardEventPayload: true } } },
      "bee-ui-tabs": { actions: { activeIdChange: { kind: "intent", actionId: "reference-active-tab", forwardEventPayload: true } } },
      "bee-ui-pagination": {
        actions: {
          pageChange: { kind: "intent", actionId: "reference-page-change", forwardEventPayload: true },
          pageSizeChange: { kind: "intent", actionId: "reference-page-size", forwardEventPayload: true }
        }
      },
      "bee-ui-dialog": { actions: { closed: { kind: "intent", actionId: "reference-dialog-closed" } } },
      "bee-ui-notification-center": {
        actions: {
          selected: { kind: "intent", actionId: "reference-notification-select", forwardEventPayload: true },
          markRead: { kind: "intent", actionId: "reference-notification-read", forwardEventPayload: true },
          showAll: { kind: "intent", actionId: "reference-notification-show-all" },
          markAllRead: { kind: "intent", actionId: "reference-notification-read-all" }
        }
      }
    };
    const samples: ComponentCompositionNode[] = CORE_COMPONENT_CATALOG.map(component => ({
      componentId: component.id,
      ...(sampleProps[component.id] ? { props: sampleProps[component.id] } : {}),
      ...(sampleSlots[component.id] ? { slots: sampleSlots[component.id] } : {}),
      ...(sampleBindings[component.id] ? { bindings: sampleBindings[component.id] } : {})
    }));
    const componentData: NonNullable<Parameters<typeof renderCompositionToHtml>[2]>["componentData"] = {};
    const addData = (id: string, value: Readonly<Record<string, unknown>>) => {
      const index = CORE_COMPONENT_CATALOG.findIndex(component => component.id === id);
      if (index >= 0) (componentData as Record<string, Readonly<Record<string, unknown>>>)[`root.slots.default[${index}]`] = value;
    };
    addData("bee-ui-catalog-table", {
      columns: [{ key: "name", label: "Nombre" }, { key: "status", label: "Estado" }],
      rows: [{ name: "Contacts", status: "Activo" }, { name: "Documents", status: "Disponible" }]
    });
    addData("bee-ui-tabs", { items: [{ id: "general", label: "General", active: true }, { id: "advanced", label: "Avanzado" }], activeId: "general" });
    addData("bee-ui-avatar-stack", { items: [{ label: "Ada Lovelace" }, { label: "Grace Hopper" }, { label: "Alan Turing" }] });
    addData("bee-ui-notification-center", { items: [{ id: "notice-1", title: "Bienvenido", description: "La instalación está preparada." }] });
    const pageData = {
      templates: [{ field: "name" }, { field: "email" }],
      itemTemplate: [{ trackKey: "one", label: "Uno" }, { trackKey: "two", label: "Dos" }]
    };
    const composition: ComponentCompositionNode = {
      componentId: "bee-ui-page",
      slots: { default: samples }
    };
    const compositionIssues = validateComposition(composition, template.manifest);
    let referenceFailed = compositionIssues.length > 0;
    let content = renderCompositionFallbackToHtml();
    if (!referenceFailed) {
      try {
        content = renderCompositionToHtml(composition, template.manifest, { pageId: "dashboard-ui-reference", pageData, componentData })
          + '<p id="bee-ui-reference-status" role="status" aria-live="polite">Prueba los controles y componentes de esta página.</p>';
      } catch {
        referenceFailed = true;
      }
    }
    let html: string;
    try {
      html = renderTemplateSurface({
        surface: "dashboard",
        navigation: LITE_APPLICATION_NAVIGATION,
        navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard", pageId: "dashboard-ui-reference", tenantScope: "lite", initialMode: appearanceMode,
        manifest: template.manifest, stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
        stylesheetIntegrity: browserPackage.stylesheetIntegrity,
        title: "Bee UI · Referencia", description: "Referencia visual de los componentes Bee UI.",
        brand: "Bee Cuore Lite", templateSelector: true, content
      });
    } catch {
      return reply.code(500).header("Cache-Control", "no-store")
        .send({ error: "Bee UI reference surface is unavailable" });
    }
    reply.header("Cache-Control", "no-store");
    return reply.code(referenceFailed ? 500 : 200).type("text/html; charset=utf-8").send(html);
  });

  app.get(LITE_APPLICATION_PAGES.settings.path, async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, "/login?next=" + encodeURIComponent(request.raw.url ?? LITE_APPLICATION_PAGES.settings.path));
    return reply.redirect(303, LITE_APPLICATION_PAGES.settingsGeneral.path);
  });

  app.get(LITE_APPLICATION_PAGES.legacyTemplateSettings.path, async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, `/login?next=${encodeURIComponent(request.raw.url ?? "/dashboard/settings")}`);
    let preferences;
    try {
      preferences = await tenantTemplates.get(context);
    } catch {
      return reply.code(503).send("Tenant template preferences are unavailable");
    }
    const appearanceMode = await tenantTemplates.getAppearanceMode(context);
    const templateId = preferences.selectedTemplateId;
    const resolvedTemplate = await resolveDashboardTemplate(templateId, preferences.enabledTemplateIds);
    const registered = resolvedTemplate.template;
    const browserPackage = resolvedTemplate.browserPackage;
    if (!registered || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");
    const escape = (value: string): string => value.replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character] ?? character);
    const templateRows = registry.list()
      .filter(item => item.status === "enabled" && item.manifest.layouts.includes("dashboard"))
      .map(item => {
        const enabled = preferences.enabledTemplateIds.includes(item.manifest.id);
        const selected = preferences.selectedTemplateId === item.manifest.id;
        return `<li class="bee-lite-template-row"><div><strong>${escape(item.manifest.displayName)}</strong><p>${escape(item.manifest.id)} · v${escape(item.manifest.version)}${selected ? " · Activa" : ""}</p></div><button type="button" data-template-id="${escape(item.manifest.id)}" data-enabled="${enabled ? "true" : "false"}">${enabled ? "Desactivar" : "Activar"}</button></li>`;
      }).join("");
    const content = `<main id="bee-main-content" class="bee-ui-page"><header><h1>Configuración</h1><p>Gestiona las plantillas disponibles en esta instalación.</p></header><section aria-labelledby="templates-heading"><h2 id="templates-heading">Plantillas del Dashboard</h2><p>La plantilla activa se cambia desde el selector superior. Mantén al menos una plantilla habilitada.</p><ul class="bee-lite-template-list">${templateRows}</ul><p id="bee-lite-template-status" role="status" aria-live="polite"></p></section></main><style>.bee-lite-template-list{list-style:none;padding:0;display:grid;gap:.75rem;max-width:48rem}.bee-lite-template-row{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem;border:1px solid var(--bee-ui-border,#e5e7eb);border-radius:.65rem;background:var(--bee-ui-surface,#fff)}.bee-lite-template-row p{margin:.25rem 0 0;color:var(--bee-ui-muted,#64748b);font-size:.875rem}.bee-lite-template-row button{padding:.55rem .8rem;border:1px solid var(--bee-ui-border,#cbd5e1);border-radius:.45rem;background:var(--bee-ui-surface,#fff);color:inherit;cursor:pointer}</style><script>const statusNode=document.getElementById("bee-lite-template-status");document.querySelectorAll("[data-template-id]").forEach(button=>button.addEventListener("click",async()=>{button.disabled=true;statusNode.textContent="Guardando…";const id=button.dataset.templateId;const enabled=button.dataset.enabled!=="true";try{const response=await fetch("/tenant/template-preferences/"+encodeURIComponent(id),{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify({enabled})});if(!response.ok)throw new Error("No tienes permiso o no se pudo actualizar la plantilla.");window.location.reload();}catch(error){statusNode.textContent=error instanceof Error?error.message:"No se pudo actualizar la plantilla.";button.disabled=false;}}));</script>`;
    let html: string;
    try {
      html = renderTemplateSurface({
        surface: "dashboard",
        navigation: LITE_APPLICATION_NAVIGATION,
        navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard",
                tenantScope: "lite", initialMode: appearanceMode,
        manifest: registered.manifest,
        stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
        stylesheetIntegrity: browserPackage.stylesheetIntegrity,
        title: "Configuración · Bee Cuore Lite",
        description: "Configuración de la instalación.",
        brand: "Bee Cuore Lite",
        templateSelector: true,
        content
      });
    } catch {
      return reply.code(500).header("Cache-Control", "no-store").send({ error: "Template settings surface is unavailable" });
    }
    reply.header("Cache-Control", "no-store");
    return reply.type("text/html; charset=utf-8").send(html);
  });

  const publicRouteError = (error: unknown): { status: number; message: string } => {
    const message = error instanceof Error ? error.message : "Public site operation failed";
    const explicit = error && typeof error === "object" && "statusCode" in error
      ? Number(error.statusCode) : NaN;
    if (Number.isInteger(explicit) && explicit >= 400 && explicit <= 599) {
      return { status: explicit, message };
    }
    if (/Owner or an Admin|manage templates|authorized|permission/i.test(message)) {
      return { status: 403, message };
    }
    if (/required before publishing|not registered|invalid|must contain|valid language tag/i.test(message)) {
      return { status: 422, message };
    }
    return { status: 503, message: "Public site storage is temporarily unavailable" };
  };

  const requireTenantManager = async (request: FastifyRequest) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) throw Object.assign(new Error("Lite Tenant authentication required"), { statusCode: 401 });
    await tenantTemplates.assertCanManage(context);
    return context;
  };

  app.get("/tenant/public-site", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    try {
      await requireTenantManager(request);
      return reply.send({ draft: await publicSite.getDraft(), publication: await publicSite.getPublished() });
    } catch (error) {
      const failure = publicRouteError(error);
      return reply.code(failure.status).send({ error: failure.message });
    }
  });

  app.put<{ Body: { templateId: string; templateVersion: string; locale: string; title: string; description: string; composition: ComponentCompositionNode } }>("/tenant/public-site/draft", {
    bodyLimit: 262144,
    schema: { body: { type: "object", additionalProperties: false,
      required: ["templateId", "templateVersion", "locale", "title", "description", "composition"],
      properties: {
        templateId: { type: "string", minLength: 1, maxLength: 80, pattern: "^[a-z][a-z0-9-]*$" },
        templateVersion: { type: "string", minLength: 1, maxLength: 40 },
        locale: { type: "string", minLength: 2, maxLength: 20 },
        title: { type: "string", minLength: 1, maxLength: 160 },
        description: { type: "string", minLength: 1, maxLength: 320 },
        composition: { type: "object" }
      } } }
  }, async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    try {
      const context = await requireTenantManager(request);
      const template = registry.get(request.body.templateId, request.body.templateVersion);
      if (!template || template.status !== "enabled" || !template.manifest.layouts.includes("public")) return reply.code(404).send({ error: "Public template version is not globally enabled" });
      const availablePackages = await packages.listBrowserPackages();
      if (!availablePackages.some(item => item.id === template.manifest.id && item.version === template.manifest.version)) {
        return reply.code(409).send({ error: "Public template assets are unavailable" });
      }
      const issues = validateComposition(request.body.composition, template.manifest);
      if (issues.length) return reply.code(422).send({ error: "Public composition is invalid", issues });
      return reply.send(await publicSite.saveDraft({ ...request.body, actorId: context.principal.id }));
    } catch (error) {
      const failure = publicRouteError(error);
      return reply.code(failure.status).send({ error: failure.message });
    }
  });

  app.post("/tenant/public-site/publish", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    try {
      const context = await requireTenantManager(request);
      const draft = await publicSite.getDraft();
      if (!draft) return reply.code(409).send({ error: "A public site draft is required before publishing" });
      const template = registry.get(draft.templateId, draft.templateVersion);
      if (!template || template.status !== "enabled" || !template.manifest.layouts.includes("public")) return reply.code(409).send({ error: "Draft template version is not globally enabled" });
      const availablePackages = await packages.listBrowserPackages();
      if (!availablePackages.some(item => item.id === template.manifest.id && item.version === template.manifest.version)) {
        return reply.code(409).send({ error: "Draft template assets are unavailable" });
      }
      const issues = validateComposition(draft.composition, template.manifest);
      if (issues.length) return reply.code(422).send({ error: "Public composition is invalid", issues });
      const publication = await publicSite.publish(context.principal.id);
      return reply.code(201).send({ version: publication.version, publishedAt: publication.publishedAt });
    } catch (error) {
      const failure = publicRouteError(error);
      return reply.code(failure.status).send({ error: failure.message });
    }
  });

  app.delete("/tenant/public-site/publication", async (request, reply) => {
    reply.header("Cache-Control", "no-store");
    if (!isSameOriginCookieMutation(request)) return reply.code(403).send({ error: "Same-origin request required" });
    try {
      await requireTenantManager(request);
      await publicSite.unpublish();
      return reply.code(204).send();
    } catch (error) {
      const failure = publicRouteError(error);
      return reply.code(failure.status).send({ error: failure.message });
    }
  });

  app.get("/dashboard/public", async (request, reply) => {
    const context = await resolveTenantContext(request.headers.authorization, request.headers.cookie);
    if (!context) return reply.redirect(303, `/login?next=${encodeURIComponent(request.raw.url ?? "/dashboard/public")}`);
    const preferences = await tenantTemplates.get(context);
    const appearanceMode = await tenantTemplates.getAppearanceMode(context);
    const resolvedTemplate = await resolveDashboardTemplate(preferences.selectedTemplateId, preferences.enabledTemplateIds);
    const template = resolvedTemplate.template;
    const browserPackage = resolvedTemplate.browserPackage;
    if (!template || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Dashboard template and fallback are unavailable");

    const publicTemplates = registry.list().filter(item => item.status === "enabled" && item.manifest.layouts.includes("public"))
      .sort((left, right) => Number(Boolean(right.manifest.defaultFor?.includes("public"))) - Number(Boolean(left.manifest.defaultFor?.includes("public"))) || left.manifest.id.localeCompare(right.manifest.id));
    const selectedPublic = publicTemplates[0];
    const composition: ComponentCompositionNode = {
      componentId: "bee-ui-page",
      slots: {
        header: [{ componentId: "bee-ui-page-header", slots: {
          default: [{ componentId: "bee-ui-page-identity", props: {
            eyebrow: "PUBLICACIÓN",
            title: "Sitio público",
            description: "Configura, guarda y publica el sitio de esta instalación."
          }}],
          actions: [{ componentId: "bee-ui-page-actions", slots: {
            end: [{ componentId: "bee-ui-action-button", props: { label: "Ver sitio público", variant: "secondary" },
              bindings: { actions: { requested: { kind: "intent", actionId: "open-public-site" } } } }]
          }}]
        }}],
        default: [
          { componentId: "bee-ui-card", slots: { default: [
            { componentId: "bee-ui-form-section", props: { title: "Contenido y publicación" }, slots: { default: [
              { componentId: "bee-ui-form-field", props: { label: "Plantilla pública", forId: "bee-public-template" }, slots: { default: [
                { componentId: "bee-ui-select", props: { id: "bee-public-template", value: selectedPublic?.manifest.id ?? "", options: publicTemplates.map(item => ({ value: item.manifest.id, label: item.manifest.displayName })) } }
              ]}},
              { componentId: "bee-ui-form-field", props: { label: "Título", forId: "bee-public-title" }, slots: { default: [
                { componentId: "bee-ui-text-input", props: { id: "bee-public-title", type: "text", value: "Bee Cuore Lite", required: true } }
              ]}},
              { componentId: "bee-ui-form-field", props: { label: "Descripción", forId: "bee-public-description" }, slots: { default: [
                { componentId: "bee-ui-text-input", props: { id: "bee-public-description", type: "text", value: "Sitio público de la instalación.", required: true } }
              ]}},
              { componentId: "bee-ui-form-field", props: { label: "Idioma", forId: "bee-public-locale" }, slots: { default: [
                { componentId: "bee-ui-select", props: { id: "bee-public-locale", value: "es", options: [{ value: "es", label: "Español" }, { value: "en", label: "English" }] } }
              ]}}
            ]}},
            { componentId: "bee-ui-form-actions", slots: { end: [
              { componentId: "bee-ui-action-button", props: { label: "Guardar borrador", variant: "primary" },
                bindings: { actions: { requested: { kind: "intent", actionId: "save-public-site-draft" } } } },
              { componentId: "bee-ui-action-button", props: { label: "Publicar", variant: "secondary" },
                bindings: { actions: { requested: { kind: "intent", actionId: "publish-public-site" } } } },
              { componentId: "bee-ui-action-button", props: { label: "Retirar publicación", variant: "danger" },
                bindings: { actions: { requested: { kind: "intent", actionId: "unpublish-public-site" } } } }
            ]}},
            { componentId: "bee-ui-notice", props: { role: "status", tone: "info" }, slots: { default: [{ componentId: "bee-ui-page-identity", props: { description: "Cargando el estado del sitio público…" } }] } }
          ]}},
          { componentId: "bee-ui-catalog", props: { view: "table" }, slots: { table: [
            { componentId: "bee-ui-catalog-table", props: {
              columns: [{ key: "name", label: "Plantilla" }, { key: "version", label: "Versión" }, { key: "status", label: "Estado" }],
              rows: publicTemplates.map(item => ({ name: item.manifest.displayName, version: item.manifest.version, status: item.status }))
            }}
          ]}}
        ]
      }
    };
    const issues = validateComposition(composition, template.manifest);
    let failed = issues.length > 0;
    let content = renderCompositionFallbackToHtml();
    if (!failed) {
      try {
        content = renderCompositionToHtml(composition, template.manifest, {
          pageId: "dashboard-public-site",
          pageData: { page: { title: "Sitio público" } }
        });
      } catch {
        failed = true;
      }
    }
    let html: string;
    try {
      html = renderTemplateSurface({
        surface: "dashboard",
        navigation: LITE_APPLICATION_NAVIGATION,
        navigationVariant: "sidebar",
          activeHref: request.raw.url?.split("?")[0] ?? "/dashboard", pageId: "dashboard-public-site", tenantScope: "lite", initialMode: appearanceMode,
        manifest: template.manifest, stylesheet: browserPackage.stylesheetUrl ?? browserPackage.stylesheet,
        stylesheetIntegrity: browserPackage.stylesheetIntegrity,
        title: "Sitio público · Bee Cuore Lite", description: "Gestión del sitio público.",
        brand: "Bee Cuore Lite", templateSelector: true, content
      });
    } catch {
      return reply.code(500).header("Cache-Control", "no-store").send({ error: "Public-site management surface is unavailable" });
    }
    reply.header("Cache-Control", "no-store");
    return reply.code(failed ? 500 : 200).type("text/html; charset=utf-8").send(html);
  });

  app.get("/public", async (request, reply) => {
    const publication = await publicSite.getPublished();
    if (!publication) return reply.code(404).header("Cache-Control", "no-store").send("Public site is not published");
    const availableBrowserPackages = await packages.listBrowserPackages();
    const publishedTemplate = registry.get(publication.templateId, publication.templateVersion);
    let registered = publishedTemplate?.status === "enabled" && publishedTemplate.manifest.layouts.includes("public")
      ? publishedTemplate
      : undefined;
    let browserPackage = registered
      ? availableBrowserPackages.find(item => item.id === registered!.manifest.id && item.version === registered!.manifest.version)
      : undefined;
    if (!registered || !browserPackage) {
      const fallback = registry.list()
        .filter(item => item.status === "enabled" && item.manifest.layouts.includes("public"))
        .sort((left, right) =>
          Number(Boolean(right.manifest.defaultFor?.includes("public"))) - Number(Boolean(left.manifest.defaultFor?.includes("public")))
          || left.manifest.id.localeCompare(right.manifest.id)
        );
      const candidate = fallback.find(item => availableBrowserPackages.some(asset =>
        asset.id === item.manifest.id && asset.version === item.manifest.version
      ));
      registered = candidate;
      browserPackage = candidate
        ? availableBrowserPackages.find(item => item.id === candidate.manifest.id && item.version === candidate.manifest.version)
        : undefined;
    }
    if (!registered || !browserPackage) return reply.code(503).header("Cache-Control", "no-store").send("Public site template and fallback are unavailable");
    const activeTemplate = registered;
    const activeBrowserPackage = browserPackage;
    const usingFallback = activeTemplate.manifest.id !== publication.templateId || activeTemplate.manifest.version !== publication.templateVersion;
    const issues = validateComposition(publication.composition, activeTemplate.manifest);
    const canonicalUrl = `${request.protocol}://${request.hostname}${publication.canonicalPath}`;
    let html: string;
    let renderingFailed = issues.length > 0;
    if (renderingFailed) {
      try {
        html = renderTemplateSurface({
          surface: "public", locale: publication.locale, manifest: activeTemplate.manifest,
          stylesheet: activeBrowserPackage.stylesheetUrl ?? activeBrowserPackage.stylesheet,
        stylesheetIntegrity: activeBrowserPackage.stylesheetIntegrity, title: publication.title,
          description: publication.description, brand: "Bee Cuore Lite", canonicalUrl,
          pageId: "public-site", content: renderCompositionFallbackToHtml()
        });
      } catch {
        return reply.code(503).header("Cache-Control", "no-store").send("Public site is temporarily unavailable");
      }
    } else {
      try {
        html = usingFallback ? renderTemplateSurface({
          surface: "public", locale: publication.locale, manifest: activeTemplate.manifest,
          stylesheet: activeBrowserPackage.stylesheetUrl ?? activeBrowserPackage.stylesheet,
          stylesheetIntegrity: activeBrowserPackage.stylesheetIntegrity,
          title: publication.title, description: publication.description, brand: "Bee Cuore Lite", canonicalUrl,
          pageId: "public-site", content: renderCompositionToHtml(publication.composition, activeTemplate.manifest, {
            pageId: "public-site",
            pageData: { site: { title: publication.title, description: publication.description, locale: publication.locale } }
          })
        }) : await publicSite.getOrRenderHtml(publication, () => renderTemplateSurface({
          surface: "public", locale: publication.locale, manifest: activeTemplate.manifest,
          stylesheet: activeBrowserPackage.stylesheetUrl ?? activeBrowserPackage.stylesheet,
        stylesheetIntegrity: activeBrowserPackage.stylesheetIntegrity, title: publication.title,
          description: publication.description, brand: "Bee Cuore Lite", canonicalUrl,
          pageId: "public-site",
          content: renderCompositionToHtml(publication.composition, activeTemplate.manifest, {
            pageId: "public-site",
            pageData: {
              site: { title: publication.title, description: publication.description, locale: publication.locale },
              publication: { version: publication.version, publishedAt: publication.publishedAt }
            }
          })
        }));
      } catch {
        renderingFailed = true;
        try {
          html = renderTemplateSurface({
            surface: "public", locale: publication.locale, manifest: activeTemplate.manifest,
            stylesheet: activeBrowserPackage.stylesheetUrl ?? activeBrowserPackage.stylesheet,
        stylesheetIntegrity: activeBrowserPackage.stylesheetIntegrity, title: publication.title,
            description: publication.description, brand: "Bee Cuore Lite", canonicalUrl,
            pageId: "public-site", content: renderCompositionFallbackToHtml()
          });
        } catch {
          return reply.code(503).header("Cache-Control", "no-store").send("Public site is temporarily unavailable");
        }
      }
    }
    if (renderingFailed) {
      return reply.code(503).header("Cache-Control", "no-store")
        .type("text/html; charset=utf-8").send(html);
    }
    reply.header("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300")
      .header("X-Bee-Public-Version", String(publication.version))
      .header("Vary", "Host, Accept-Encoding");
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
    if (!template || template.status !== "enabled" || !template.manifest.layouts.includes(request.body.surface)) {
      return reply.code(404).send({ rendered: false, error: "Template surface is not registered" });
    }
    const issues = validateComposition(request.body.composition, template.manifest);
    if (issues.length) return reply.code(422).send({ rendered: false, issues });
    try {
      const html = renderCompositionToHtml(request.body.composition, template.manifest);
      return reply.type("text/html; charset=utf-8").send(html);
    } catch {
      return reply.code(500).send({ rendered: false, error: "Composition rendering is unavailable" });
    }
  });

}
