const DASHBOARD_PATH = "/dashboard";
const STYLE_ID = "bee-lite-template-styles";
const PENDING_STYLE_ID = "bee-lite-template-styles-pending";
const MODE_STORAGE_PREFIX = "bee-template-mode:dashboard";
const ACTIVE_TEMPLATE_STORAGE_KEY = "bee-lite-template:dashboard:active";

export class BeeLiteTemplateRuntime {
  #document;
  #fetch;
  #packages = new Map();
  #activeTemplate = "aura";
  #requestedStylesheetHref = null;
  #pendingResolve = null;
  #pendingPromise = null;
  #pendingActivation = false;
  #tenantScope = null;
  #mode = "light";
  #serverAppearanceMode = null;
  #sessionModes = new Map();
  #navigation = new Map();
  #enabledTemplateIds = new Set();
  #serverPreferencesAvailable = false;
  #customCssRequestSequence = 0;
  #appearanceSaveSequence = 0;
  #performanceSequence = 0;

  constructor({ document = globalThis.document, fetcher = globalThis.fetch, tenantScope = null } = {}) {
    if (!document || typeof fetcher !== "function") {
      throw new Error("Bee Lite Template Runtime requires a document and fetch implementation");
    }
    this.#document = document;
    this.#fetch = fetcher;
    this.setTenantScope(tenantScope);
  }

  get activeTemplate() { return this.#activeTemplate; }
  get mode() { return this.#mode; }

  async initialize({ templateId = null } = {}) {
    const startedAt = this.#now();
    const response = await this.#fetch("/template-runtime/packages", {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Unable to load registered Lite template packages");
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.items)) throw new Error("Invalid Lite template package catalogue");

    const next = new Map();
    for (const descriptor of payload.items) {
      if (!descriptor || typeof descriptor.id !== "string"
        || !/^[a-z][a-z0-9-]*$/.test(descriptor.id)
        || typeof descriptor.version !== "string" || !descriptor.version.trim()
        || typeof descriptor.stylesheet !== "string"
        || !/^[a-z0-9][a-z0-9._-]*\.css$/.test(descriptor.stylesheet)
        || typeof descriptor.rootClass !== "string"
        || !/^[a-z][a-z0-9-]*$/.test(descriptor.rootClass)
        || (descriptor.defaultMode !== "light" && descriptor.defaultMode !== "dark")
        || !["sidebar", "horizontal", "compact"].includes(descriptor.navigationVariant)) {
        throw new Error("Invalid Lite template package descriptor");
      }
      if ([...next.values()].some(entry => entry.rootClass === descriptor.rootClass)) {
        throw new Error("Duplicate Lite template root class");
      }
      next.set(descriptor.id, Object.freeze({
        id: descriptor.id,
        version: descriptor.version,
        stylesheet: descriptor.stylesheet,
        rootClass: descriptor.rootClass,
        stylesheetUrl: typeof descriptor.stylesheetUrl === "string" && descriptor.stylesheetUrl.startsWith("/") && !descriptor.stylesheetUrl.startsWith("//") ? descriptor.stylesheetUrl : null,
        stylesheetIntegrity: typeof descriptor.stylesheetIntegrity === "string" && /^sha256-[A-Za-z0-9+/]+=*$/.test(descriptor.stylesheetIntegrity) ? descriptor.stylesheetIntegrity : null,
        defaultFor: Array.isArray(descriptor.defaultFor) ? descriptor.defaultFor.filter(value => value === "dashboard" || value === "public") : [],
        defaultMode: descriptor.defaultMode,
        navigationVariant: descriptor.navigationVariant
      }));
    }
    this.#packages = next;
    const preferencesResponse = await this.#fetch("/tenant/template-preferences", {
      headers: { Accept: "application/json" },
      credentials: "same-origin"
    });
    let serverSelectedTemplateId = null;
    if (preferencesResponse.ok) {
      const preferences = await preferencesResponse.json();
      if (preferences && Array.isArray(preferences.enabledTemplateIds)
        && typeof preferences.selectedTemplateId === "string") {
        this.#enabledTemplateIds = new Set(preferences.enabledTemplateIds.filter(id => next.has(id)));
        serverSelectedTemplateId = preferences.selectedTemplateId;
        this.#serverPreferencesAvailable = this.#enabledTemplateIds.size > 0;
      }
    }
    if (!this.#serverPreferencesAvailable) this.#enabledTemplateIds = new Set(next.keys());
    await this.#syncServerAppearancePreference();
    const templatesResponse = await this.#fetch("/template-runtime/templates", { headers: { Accept: "application/json" } });
    if (!templatesResponse.ok) throw new Error("Unable to load Lite template navigation manifests");
    const templatesPayload = await templatesResponse.json();
    if (!templatesPayload || !Array.isArray(templatesPayload.items)) throw new Error("Invalid Lite template manifests");
    this.#navigation = new Map(templatesPayload.items.map(item => [item.manifest.id, item.manifest.navigation ?? []]));
    const storedTemplateId = this.#readActiveTemplate();
    const defaultPackage = this.list().sort((left, right) => {
      const leftDefault = left.defaultFor?.includes("dashboard") ? 1 : 0;
      const rightDefault = right.defaultFor?.includes("dashboard") ? 1 : 0;
      return rightDefault - leftDefault || left.id.localeCompare(right.id);
    })[0];
    const initialTemplateId = this.#serverPreferencesAvailable && serverSelectedTemplateId
      && this.#enabledTemplateIds.has(serverSelectedTemplateId)
      ? serverSelectedTemplateId
      : !this.#serverPreferencesAvailable && storedTemplateId && this.#enabledTemplateIds.has(storedTemplateId)
        ? storedTemplateId
        : typeof templateId === "string" && this.#enabledTemplateIds.has(templateId)
          ? templateId
          : defaultPackage?.id;
    if (!initialTemplateId || !this.#packages.has(initialTemplateId)) throw new Error("No enabled Lite template is registered");
    if (await this.activate(initialTemplateId)) {
      this.#recordPerformance("runtime.initialize", startedAt, { templateId: initialTemplateId, outcome: "success" });
      return this.list();
    }
    const fallbackCandidates = this.list().sort((left, right) => {
      const leftDefault = left.defaultFor?.includes("dashboard") ? 1 : 0;
      const rightDefault = right.defaultFor?.includes("dashboard") ? 1 : 0;
      return rightDefault - leftDefault || left.id.localeCompare(right.id);
    });
    for (const candidate of fallbackCandidates) {
      if (candidate.id === initialTemplateId) continue;
      if (!await this.activate(candidate.id)) continue;
      if (this.#serverPreferencesAvailable) {
        try { await this.select(candidate.id); } catch { /* Keep the working local fallback. */ }
      }
      this.#recordPerformance("runtime.initialize", startedAt, { templateId: candidate.id, outcome: "fallback" });
      return this.list();
    }
    this.#recordPerformance("runtime.initialize", startedAt, { outcome: "failed" });
    throw new Error("No enabled Lite template stylesheet could be activated");
  }

  list() {
    return [...this.#packages.values()].filter(item => this.#enabledTemplateIds.has(item.id));
  }

  async select(id) {
    const startedAt = this.#now();
    if (!this.#enabledTemplateIds.has(id)) throw new Error("Lite template is not enabled for this Tenant");
    const previous = this.#activeTemplate;
    const activated = await this.activate(id);
    if (!activated) throw new Error("Unable to load the requested Lite template stylesheet");
    if (this.#serverPreferencesAvailable) {
      try {
        const response = await this.#fetch("/tenant/template-preferences/selection", {
          method: "PUT",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ selectedTemplateId: id })
        });
        if (!response.ok) throw new Error("Unable to persist the Tenant template selection");
        const preferences = await response.json();
        if (!preferences || preferences.selectedTemplateId !== id) {
          throw new Error("The server did not confirm the requested template selection");
        }
      } catch (error) {
        await this.activate(previous);
        this.#recordPerformance("template.select", startedAt, { templateId: id, outcome: "persistence-failed" });
        throw error;
      }
    }
    this.#recordPerformance("template.select", startedAt, { templateId: id, outcome: "success" });
    return true;
  }

  setTenantScope(scope) {
    this.#tenantScope = typeof scope === "string" && scope.trim() ? scope.trim() : null;
    this.#mode = this.#readMode(this.#packages.get(this.#activeTemplate)?.defaultMode ?? "light");
    this.#syncAppearance();
  }

  setDashboardMode(mode, { persist = true } = {}) {
    if (mode !== "light" && mode !== "dark") return;
    this.#mode = mode;
    this.#serverAppearanceMode = mode;
    this.#sessionModes.set(this.#sessionKey(), mode);
    if (this.#tenantScope) {
      try {
        this.#document.defaultView?.localStorage.setItem(this.#storageKey(), mode);
      } catch {
        // Keep the in-memory preference when browser storage is unavailable.
      }
    }
    this.#syncAppearance();
    if (persist && this.#serverPreferencesAvailable) void this.#persistServerAppearancePreference(mode);
  }

  toggleDashboardMode() {
    this.setDashboardMode(this.#mode === "dark" ? "light" : "dark");
  }

  async activate(id) {
    const template = this.#packages.get(id);
    if (!template) throw new Error("Lite template is not registered: " + id);
    if (!this.#isTemplateSurface()) {
      this.#clearStylesheet();
      this.#commitTemplate(template);
      return true;
    }
    return this.#syncTemplateStylesheet(template, true);
  }

  async syncActiveSurface() {
    const template = this.#packages.get(this.#activeTemplate);
    if (!template) return false;
    if (!this.#isTemplateSurface()) {
      this.#clearStylesheet();
      this.#clearTenantCustomCss();
      this.#syncAppearance();
      return true;
    }
    void this.#syncTenantCustomCss(template.id);
    return this.#syncTemplateStylesheet(template, false);
  }

  async #syncServerAppearancePreference() {
    if (!this.#serverPreferencesAvailable) return;
    try {
      const response = await this.#fetch("/tenant/appearance-preference", {
        headers: { Accept: "application/json" },
        credentials: "same-origin"
      });
      if (!response.ok) return;
      const preference = await response.json();
      if (preference?.mode === "light" || preference?.mode === "dark") {
        this.#serverAppearanceMode = preference.mode;
        this.setDashboardMode(preference.mode, { persist: false });
      }
    } catch {
      // The local preference remains available when the server cannot be reached.
    }
  }

  async #persistServerAppearancePreference(mode) {
    const sequence = ++this.#appearanceSaveSequence;
    try {
      const response = await this.#fetch("/tenant/appearance-preference", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ mode })
      });
      if (!response.ok || sequence !== this.#appearanceSaveSequence) return;
      const payload = await response.json();
      if (payload?.mode !== mode) throw new Error("Server did not confirm the appearance preference");
    } catch {
      // Keep the immediate local experience; a later page load can retry synchronization.
    }
  }

  #isTemplateSurface() {
    const pathname = this.#document.defaultView?.location.pathname ?? "/";
    return pathname === DASHBOARD_PATH || pathname.startsWith(DASHBOARD_PATH + "/")
      || pathname === "/public" || pathname.startsWith("/public/");
  }

  #syncTemplateStylesheet(template, activateAfterLoad) {
    const startedAt = this.#now();
    const href = template.stylesheetUrl || ("/assets/templates/" + encodeURIComponent(template.id) + "/"
      + encodeURIComponent(template.stylesheet) + "?v=" + encodeURIComponent(template.version));
    const current = this.#document.getElementById(STYLE_ID);
    if (current?.getAttribute("href") === href && Boolean(current.sheet)) {
      if (activateAfterLoad) this.#commitTemplate(template);
      this.#recordPerformance("template.stylesheet.load", startedAt, { templateId: template.id, outcome: "success", cacheHit: true, bytes: 0 });
      return Promise.resolve(true);
    }
    if (this.#requestedStylesheetHref === href && this.#pendingPromise) {
      this.#pendingActivation = this.#pendingActivation || activateAfterLoad;
      return this.#pendingPromise;
    }

    this.#resolvePending(false);
    this.#document.getElementById(PENDING_STYLE_ID)?.remove();
    const head = this.#document.head;
    if (!head) return Promise.resolve(false);

    this.#requestedStylesheetHref = href;
    this.#pendingActivation = activateAfterLoad;
    this.#pendingPromise = new Promise(resolve => { this.#pendingResolve = resolve; });
    const link = this.#document.createElement("link");
    link.id = PENDING_STYLE_ID;
    link.rel = "stylesheet";
    link.href = href;
    if (template.stylesheetIntegrity) {
      link.integrity = template.stylesheetIntegrity;
      link.crossOrigin = "anonymous";
    }
    link.onload = () => {
      if (this.#requestedStylesheetHref !== href) {
        link.remove();
        return;
      }
      const previous = this.#document.getElementById(STYLE_ID);
      link.id = STYLE_ID;
      this.#requestedStylesheetHref = null;
      previous?.remove();
      if (this.#pendingActivation) this.#commitTemplate(template);
      else this.#applyRootClass(this.#packages.get(this.#activeTemplate));
      const performance = this.#document.defaultView?.performance;
      const resources = performance?.getEntriesByName(href) ?? [];
      const resource = resources.length ? resources[resources.length - 1] : null;
      const bytes = resource && (resource.transferSize || resource.encodedBodySize)
        ? resource.transferSize || resource.encodedBodySize
        : null;
      this.#recordPerformance("template.stylesheet.load", startedAt, { templateId: template.id, outcome: "success", cacheHit: false, bytes });
      this.#resolvePending(true);
    };
    link.onerror = () => {
      link.remove();
      if (this.#requestedStylesheetHref === href) this.#requestedStylesheetHref = null;
      this.#recordPerformance("template.stylesheet.load", startedAt, { templateId: template.id, outcome: "failed", cacheHit: false, bytes: null });
      this.#resolvePending(false);
    };
    head.appendChild(link);
    return this.#pendingPromise;
  }

  #resolvePending(result) {
    const resolve = this.#pendingResolve;
    this.#pendingResolve = null;
    this.#pendingPromise = null;
    this.#pendingActivation = false;
    resolve?.(result);
  }

  #clearStylesheet() {
    this.#resolvePending(false);
    this.#document.getElementById(STYLE_ID)?.remove();
    this.#document.getElementById(PENDING_STYLE_ID)?.remove();
    this.#requestedStylesheetHref = null;
    for (const registered of this.#packages.values()) {
      this.#document.body?.classList.remove(registered.rootClass);
    }
  }

  async getTenantCustomCss() {
    const id = this.#activeTemplate;
    const response = await this.#fetch("/tenant/template-preferences/" + encodeURIComponent(id) + "/custom.css", {
      credentials: "same-origin", headers: { Accept: "text/css" }
    });
    if (!response.ok) throw new Error("Lite Tenant custom CSS is unavailable");
    return response.text();
  }

  async saveTenantCustomCss(css) {
    const id = this.#activeTemplate;
    const response = await this.#fetch("/tenant/template-preferences/" + encodeURIComponent(id) + "/custom.css", {
      method: "PUT", credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ css })
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error(payload?.error || "Lite Tenant custom CSS could not be saved");
    }
    await response.json();
    await this.#syncTenantCustomCss(id);
    return true;
  }

  async #syncTenantCustomCss(templateId) {
    const sequence = ++this.#customCssRequestSequence;
    const pathname = this.#document.defaultView?.location.pathname ?? "/";
    if (!(pathname === DASHBOARD_PATH || pathname.startsWith(DASHBOARD_PATH + "/"))) {
      this.#clearTenantCustomCss();
      return;
    }
    try {
      const response = await this.#fetch("/tenant/template-preferences/" + encodeURIComponent(templateId) + "/custom.css", {
        credentials: "same-origin", headers: { Accept: "text/css" }
      });
      if (sequence !== this.#customCssRequestSequence || this.#activeTemplate !== templateId) return;
      if (!response.ok) { this.#clearTenantCustomCss(); return; }
      this.#applyTenantCustomCss(await response.text());
    } catch { if (sequence === this.#customCssRequestSequence) this.#clearTenantCustomCss(); }
  }

  #applyTenantCustomCss(css) {
    let style = this.#document.getElementById("bee-lite-tenant-custom-css");
    if (!css) { style?.remove(); return; }
    if (!style) {
      style = this.#document.createElement("style");
      style.id = "bee-lite-tenant-custom-css";
      this.#document.head.appendChild(style);
    }
    style.textContent = css;
  }

  #clearTenantCustomCss() {
    this.#customCssRequestSequence++;
    this.#document.getElementById("bee-lite-tenant-custom-css")?.remove();
  }

  #commitTemplate(template) {
    this.#activeTemplate = template.id;
    if (!this.#serverPreferencesAvailable) {
      try {
        this.#document.defaultView?.localStorage.setItem(ACTIVE_TEMPLATE_STORAGE_KEY, template.id);
      } catch {
        // Keep the active selection for this page when browser storage is unavailable.
      }
    }
    this.#mode = this.#serverAppearanceMode ?? this.#readMode(template.defaultMode);
    this.#applyRootClass(template);
    this.#syncNavigationMenu();
    this.#syncNavigationLayout(template.navigationVariant);
    this.#syncAppearance();
    void this.#syncTenantCustomCss(template.id);
  }

  #applyRootClass(template) {
    if (!template) return;
    for (const registered of this.#packages.values()) {
      if (registered.id !== template.id) {
        this.#document.body?.classList.remove(registered.rootClass);
      }
    }
    this.#document.body?.classList.add(template.rootClass);
  }

  #readActiveTemplate() {
    try {
      const value = this.#document.defaultView?.localStorage.getItem(ACTIVE_TEMPLATE_STORAGE_KEY);
      return typeof value === "string" && /^[a-z][a-z0-9-]*$/.test(value) ? value : null;
    } catch {
      return null;
    }
  }

  #sessionKey() {
    return this.#tenantScope ?? "unresolved";
  }

  #storageKey() {
    return MODE_STORAGE_PREFIX + ":" + this.#tenantScope;
  }

  #readMode(defaultMode) {
    const serverRenderedMode = this.#document.documentElement?.dataset?.beeActiveMode;
    if (serverRenderedMode === "light" || serverRenderedMode === "dark") return serverRenderedMode;
    if (this.#tenantScope) {
      try {
        const storage = this.#document.defaultView?.localStorage;
        const saved = storage?.getItem(this.#storageKey());
        if (saved === "light" || saved === "dark") return saved;
        const legacyKey = MODE_STORAGE_PREFIX + ":" + this.#activeTemplate + ":" + this.#tenantScope;
        const legacySaved = storage?.getItem(legacyKey);
        if (legacySaved === "light" || legacySaved === "dark") {
          storage?.setItem(this.#storageKey(), legacySaved);
          return legacySaved;
        }
      } catch {
        // Continue with the in-memory/default preference.
      }
    }
    return this.#sessionModes.get(this.#sessionKey()) ?? defaultMode;
  }

  #syncNavigationMenu() {
    const nav = this.#document.querySelector(".bee-ui-navigation-menu");
    if (!nav) return;
    const items = this.#navigation.get(this.#activeTemplate) ?? [];
    const links = items.flatMap(item => {
      if (!item || typeof item.id !== "string" || typeof item.label !== "string"
        || typeof item.href !== "string" || !item.href.startsWith("/") || item.href.startsWith("//")) return [];
      const link = this.#document.createElement("a");
      link.className = "bee-ui-navigation-menu__item";
      link.href = item.href;
      link.dataset.menuItem = item.id;
      if (typeof item.icon === "string" && item.icon) {
        const icon = this.#document.createElement("span");
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.icon;
        link.append(icon);
      }
      const label = this.#document.createElement("span");
      label.textContent = item.label;
      link.append(label);
      return [link];
    });
    nav.replaceChildren(...links);
  }

  #syncNavigationLayout(variant) {
    const nav = this.#document.querySelector(".bee-ui-navigation-menu");
    const topbar = this.#document.querySelector(".bee-ui-topbar");
    const shell = this.#document.querySelector(".bee-ui-app-shell");
    if (!nav || !topbar || !shell) return;
    const currentSidebar = this.#document.querySelector(".bee-ui-sidebar");
    const currentHorizontal = this.#document.querySelector(".bee-ui-horizontal-navigation");
    if (variant === "horizontal") {
      currentSidebar?.remove();
      const region = currentHorizontal ?? this.#document.createElement("div");
      region.className = "bee-ui-horizontal-navigation";
      if (nav.parentElement !== region) region.append(nav);
      const selector = topbar.querySelector("#bee-template-choice")?.parentElement;
      topbar.insertBefore(region, selector ?? null);
      shell.classList.add("bee-ui-app-shell--horizontal");
      nav.dataset.navigationVariant = "horizontal";
      return;
    }
    currentHorizontal?.remove();
    const sidebar = currentSidebar ?? this.#document.createElement("aside");
    sidebar.className = "bee-ui-sidebar";
    if (nav.parentElement !== sidebar) sidebar.append(nav);
    shell.insertBefore(sidebar, shell.firstChild);
    shell.classList.remove("bee-ui-app-shell--horizontal");
    nav.dataset.navigationVariant = variant;
  }

  #now() {
    const performance = this.#document.defaultView?.performance;
    return performance && typeof performance.now === "function" ? performance.now() : null;
  }

  #recordPerformance(metric, startedAt, details = {}) {
    if (startedAt === null) return;
    const performance = this.#document.defaultView?.performance;
    if (!performance || typeof performance.now !== "function") return;
    const endedAt = performance.now();
    const name = `bee-lite:${metric}:${++this.#performanceSequence}`;
    let durationMs = Math.max(0, endedAt - startedAt);
    try {
      const entry = performance.measure(name, { start: startedAt, end: endedAt });
      durationMs = entry.duration;
      performance.clearMeasures(name);
    } catch {
      // Custom event still exposes the monotonic duration if measure options are unsupported.
    }
    const view = this.#document.defaultView;
    const memory = performance.memory;
    const memoryBytes = memory && typeof memory.usedJSHeapSize === "number"
      ? memory.usedJSHeapSize
      : null;
    if (view && typeof view.CustomEvent === "function") {
      view.dispatchEvent(new view.CustomEvent("bee:template-performance", {
        detail: Object.freeze({ metric, durationMs, memoryBytes, ...details })
      }));
    }
  }

  #syncAppearance() {
    const html = this.#document.documentElement;
    const body = this.#document.body;
    if (!html) return;
    html.dataset.beeActiveTemplate = this.#activeTemplate;
    if (body) {
      body.dataset.beeActiveTemplate = this.#activeTemplate;
      body.dataset.beeActiveMode = this.#mode;
      body.dataset.beeDashboardTemplate = this.#activeTemplate;
      body.dataset.beeDashboardMode = this.#mode;
    }
  }
}
