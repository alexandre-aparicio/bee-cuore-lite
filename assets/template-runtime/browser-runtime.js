const DASHBOARD_PATH = "/dashboard";
const STYLE_ID = "bee-lite-template-styles";
const PENDING_STYLE_ID = "bee-lite-template-styles-pending";
const MODE_STORAGE_PREFIX = "bee-template-mode:dashboard";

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
  #sessionModes = new Map();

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

  async initialize({ templateId = "aura" } = {}) {
    const response = await this.#fetch("/template-runtime/templates", {
      headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Unable to load registered Lite templates");
    const payload = await response.json();
    if (!payload || !Array.isArray(payload.items)) throw new Error("Invalid Lite template catalogue");

    const next = new Map();
    for (const item of payload.items) {
      const manifest = item?.manifest;
      if (!manifest || item.status === "error" || item.status === "disabled") continue;
      if (manifest.schemaVersion !== 1 || typeof manifest.id !== "string"
        || !/^[a-z][a-z0-9-]*$/.test(manifest.id)
        || typeof manifest.version !== "string" || !manifest.version.trim()
        || typeof manifest.stylesheet !== "string"
        || !/^[a-z0-9][a-z0-9._-]*\.css$/.test(manifest.stylesheet)
        || typeof manifest.rootClass !== "string"
        || !/^[a-z][a-z0-9-]*$/.test(manifest.rootClass)
        || (manifest.defaultMode !== undefined && manifest.defaultMode !== "light" && manifest.defaultMode !== "dark")) {
        throw new Error("Invalid Lite template package descriptor");
      }
      if ([...next.values()].some(entry => entry.rootClass === manifest.rootClass)) {
        throw new Error("Duplicate Lite template root class");
      }
      next.set(manifest.id, Object.freeze({
        id: manifest.id,
        version: manifest.version,
        stylesheet: manifest.stylesheet,
        rootClass: manifest.rootClass,
        defaultMode: manifest.defaultMode ?? "light"
      }));
    }
    this.#packages = next;
    if (!this.#packages.has(templateId)) throw new Error("Requested Lite template is not registered");
    await this.activate(templateId);
    return this.list();
  }

  list() {
    return [...this.#packages.values()];
  }

  setTenantScope(scope) {
    this.#tenantScope = typeof scope === "string" && scope.trim() ? scope.trim() : null;
    this.#mode = this.#readMode(this.#packages.get(this.#activeTemplate)?.defaultMode ?? "light");
    this.#syncAppearance();
  }

  setDashboardMode(mode) {
    if (mode !== "light" && mode !== "dark") return;
    this.#mode = mode;
    this.#sessionModes.set(this.#sessionKey(), mode);
    if (this.#tenantScope) {
      try {
        this.#document.defaultView?.localStorage.setItem(this.#storageKey(), mode);
      } catch {
        // Keep the in-memory preference when browser storage is unavailable.
      }
    }
    this.#syncAppearance();
  }

  toggleDashboardMode() {
    this.setDashboardMode(this.#mode === "dark" ? "light" : "dark");
  }

  async activate(id) {
    const template = this.#packages.get(id);
    if (!template) throw new Error("Lite template is not registered: " + id);
    if (!this.#isDashboardSurface()) {
      this.#clearStylesheet();
      this.#commitTemplate(template);
      return true;
    }
    return this.#syncTemplateStylesheet(template, true);
  }

  async syncActiveSurface() {
    const template = this.#packages.get(this.#activeTemplate);
    if (!template) return false;
    if (!this.#isDashboardSurface()) {
      this.#clearStylesheet();
      this.#syncAppearance();
      return true;
    }
    return this.#syncTemplateStylesheet(template, false);
  }

  #isDashboardSurface() {
    const pathname = this.#document.defaultView?.location.pathname ?? "/";
    return pathname === DASHBOARD_PATH || pathname.startsWith(DASHBOARD_PATH + "/");
  }

  #syncTemplateStylesheet(template, activateAfterLoad) {
    const href = "/assets/templates/" + encodeURIComponent(template.id) + "/"
      + encodeURIComponent(template.stylesheet) + "?v=" + encodeURIComponent(template.version);
    const current = this.#document.getElementById(STYLE_ID);
    if (current?.getAttribute("href") === href) {
      if (activateAfterLoad) this.#commitTemplate(template);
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
      this.#resolvePending(true);
    };
    link.onerror = () => {
      link.remove();
      if (this.#requestedStylesheetHref === href) this.#requestedStylesheetHref = null;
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
      this.#document.documentElement.classList.remove(registered.rootClass);
    }
  }

  #commitTemplate(template) {
    this.#activeTemplate = template.id;
    this.#mode = this.#readMode(template.defaultMode);
    this.#applyRootClass(template);
    this.#syncAppearance();
  }

  #applyRootClass(template) {
    if (!template) return;
    for (const registered of this.#packages.values()) {
      if (registered.id !== template.id) {
        this.#document.documentElement.classList.remove(registered.rootClass);
      }
    }
    this.#document.documentElement.classList.add(template.rootClass);
  }

  #sessionKey() {
    return this.#activeTemplate + ":" + (this.#tenantScope ?? "unresolved");
  }

  #storageKey() {
    return MODE_STORAGE_PREFIX + ":" + this.#activeTemplate + ":" + this.#tenantScope;
  }

  #readMode(defaultMode) {
    if (this.#tenantScope) {
      try {
        const saved = this.#document.defaultView?.localStorage.getItem(this.#storageKey());
        if (saved === "light" || saved === "dark") return saved;
      } catch {
        // Continue with the in-memory/default preference.
      }
    }
    return this.#sessionModes.get(this.#sessionKey()) ?? defaultMode;
  }

  #syncAppearance() {
    const html = this.#document.documentElement;
    const body = this.#document.body;
    if (!html) return;
    html.dataset.beeActiveTemplate = this.#activeTemplate;
    html.dataset.beeActiveMode = this.#mode;
    if (body) {
      body.dataset.beeDashboardTemplate = this.#activeTemplate;
      body.dataset.beeDashboardMode = this.#mode;
    }
  }
}
