
// Dashboard navigation is client-side: preserve the shell, template skin and
// browser runtime while replacing only the server-rendered Bee UI page.
let dashboardNavigationSequence = 0;

function dashboardNavigationPaths() {
  return new Set(Array.from(document.querySelectorAll('.bee-ui-navigation-menu a[data-menu-item][href]'))
    .map(anchor => {
      try { return new URL(anchor.href, window.location.href).pathname; }
      catch { return ""; }
    }).filter(Boolean));
}

async function loadDashboardPage(destination, pushHistory) {
  const sequence = ++dashboardNavigationSequence;
  const url = new URL(destination, window.location.href);
  if (url.origin !== window.location.origin || !dashboardNavigationPaths().has(url.pathname)) {
    window.location.assign(url.href);
    return;
  }
  try {
    const response = await fetch(url.href, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "text/html" }
    });
    if (sequence !== dashboardNavigationSequence) return;
    if (!response.ok || response.redirected || !response.headers.get("content-type")?.includes("text/html")) {
      window.location.assign(response.redirected ? response.url : url.href);
      return;
    }
    const html = await response.text();
    if (sequence !== dashboardNavigationSequence) return;
    const nextDocument = new DOMParser().parseFromString(html, "text/html");
    const nextMain = nextDocument.querySelector("main#bee-main-content[data-bee-component='bee-ui-page']");
    const currentMain = document.querySelector("main#bee-main-content");
    if (nextDocument.body?.dataset.beeSurface !== "dashboard" || !nextMain || !currentMain) {
      window.location.assign(url.href);
      return;
    }
    if (pushHistory) window.history.pushState(null, "", url.pathname + url.search + url.hash);
    currentMain.replaceWith(document.importNode(nextMain, true));
    document.title = nextDocument.title;
    const nextPageId = nextDocument.body.getAttribute("data-bee-page-id");
    if (nextPageId) document.body.setAttribute("data-bee-page-id", nextPageId);
    document.querySelectorAll('.bee-ui-navigation-menu a[data-menu-item]').forEach(anchor => {
      const active = new URL(anchor.href, window.location.href).pathname === url.pathname;
      if (active) anchor.setAttribute("aria-current", "page");
      else anchor.removeAttribute("aria-current");
    });
    const main = document.querySelector("main#bee-main-content");
    if (main instanceof HTMLElement) {
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
      main.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  } catch {
    if (sequence === dashboardNavigationSequence) window.location.assign(url.href);
  }
}

document.addEventListener("click", event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target instanceof Element
    ? event.target.closest('.bee-ui-navigation-menu a[data-menu-item][href]')
    : null;
  if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self")
    || anchor.hasAttribute("download")) return;
  const destination = new URL(anchor.href, window.location.href);
  if (destination.origin !== window.location.origin || !dashboardNavigationPaths().has(destination.pathname)) return;
  event.preventDefault();
  if (destination.pathname === window.location.pathname && destination.search === window.location.search
    && destination.hash === window.location.hash) return;
  void loadDashboardPage(destination.href, true);
});

window.addEventListener("popstate", () => {
  if (document.body?.dataset.beeSurface !== "dashboard") return;
  void loadDashboardPage(window.location.href, false);
});

const EVENT_TO_DOM = Object.freeze({
  requested: "click",
  valueChange: "input",
  checkedChange: "change",
  activeIdChange: "click",
  pageChange: "click",
  pageSizeChange: "change",
  closed: "close",
  selected: "click",
  markRead: "click",
  showAll: "click",
  markAllRead: "click"
});

function eventPayload(eventName, event, component) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return undefined;
  if (eventName === "valueChange") return "value" in target ? String(target.value) : undefined;
  if (eventName === "checkedChange") return "checked" in target ? Boolean(target.checked) : undefined;
  if (eventName === "activeIdChange") return target.closest("[data-tab-id]")?.getAttribute("data-tab-id") ?? undefined;
  if (eventName === "pageChange") {
    const value = target.closest("[data-page]")?.getAttribute("data-page");
    return value !== null && value !== undefined && /^\d+$/.test(value) ? Number(value) : undefined;
  }
  if (eventName === "pageSizeChange") {
    const value = "value" in target ? String(target.value) : "";
    return /^\d+$/.test(value) ? Number(value) : undefined;
  }
  if (eventName === "selected" || eventName === "markRead") {
    return target.closest("[data-notification-id]")?.getAttribute("data-notification-id") ?? undefined;
  }
  return undefined;
}

function isPayloadValid(type, value) {
  if (type === "none") return value === undefined;
  if (type === "string") return typeof value === "string";
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  if (type === "boolean") return typeof value === "boolean";
  return false;
}

function handleDelegatedEvent(domEventName, event) {
  const target = event.target instanceof Element ? event.target : null;
  const component = target?.closest("[data-bee-component][data-bee-intents]");
  if (!component) return;
  let intents;
  try {
    intents = JSON.parse(component.getAttribute("data-bee-intents") || "{}");
  } catch {
    return;
  }
  for (const [eventName, intent] of Object.entries(intents)) {
    const componentId = component.getAttribute("data-bee-component");
    const expectedDomEvent = eventName === "valueChange" && ["bee-ui-select", "bee-ui-filter-select"].includes(componentId)
      ? "change"
      : EVENT_TO_DOM[eventName];
    if (expectedDomEvent !== domEventName || !intent || typeof intent.actionId !== "string") continue;
    const payload = intent.forwardEventPayload === true
      ? eventPayload(eventName, event, component)
      : undefined;
    if (intent.forwardEventPayload === true && !isPayloadValid(intent.payloadType, payload)) continue;
    component.dispatchEvent(new CustomEvent("bee:template-intent", {
      bubbles: true,
      detail: {
        actionId: intent.actionId,
        eventName,
        ...(intent.forwardEventPayload === true ? { eventPayload: payload } : {})
      }
    }));
  }
}

for (const eventName of ["click", "input", "change", "close"]) {
  document.addEventListener(eventName, event => handleDelegatedEvent(eventName, event), true);
}


const intentRegistries = new Map();

function registerIntentHandlers(pageId, handlers) {
  if (typeof pageId !== "string" || !/^[a-z][a-z0-9-]{0,79}$/.test(pageId)
    || !handlers || typeof handlers !== "object" || Array.isArray(handlers)) {
    throw new TypeError("Invalid Bee UI intent registry");
  }
  const registered = new Map();
  for (const [actionId, handler] of Object.entries(handlers)) {
    if (!/^[a-z][a-z0-9-]{0,79}$/.test(actionId) || typeof handler !== "function") {
      throw new TypeError("Intent handlers must be named functions");
    }
    registered.set(actionId, handler);
  }
  intentRegistries.set(pageId, registered);
  return () => {
    if (intentRegistries.get(pageId) === registered) intentRegistries.delete(pageId);
  };
}

document.querySelector("[data-bee-composition-fallback]")?.focus();

window.addEventListener("pagehide", () => intentRegistries.clear(), { once: true });

function showIntentFallback(target) {
  const component = target instanceof Element ? target.closest("[data-bee-component]") : null;
  if (!component) return;
  const section = document.createElement("section");
  section.className = "bee-ui-error-state";
  section.setAttribute("data-bee-composition-fallback", "");
  section.setAttribute("role", "alert");
  section.setAttribute("tabindex", "-1");
  const heading = document.createElement("h2");
  heading.textContent = "No se pudo completar esta acción";
  const description = document.createElement("p");
  description.textContent = "La sección no está disponible en este momento. Puedes volver a intentarlo.";
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Reintentar";
  retry.addEventListener("click", () => window.location.reload(), { once: true });
  section.append(heading, description, retry);
  component.replaceWith(section);
  section.focus();
}

document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target.closest("[data-bee-fallback-retry]") : null;
  if (!target) return;
  target.setAttribute("disabled", "");
  window.location.reload();
});

document.addEventListener("bee:template-intent", event => {
  const detail = event instanceof CustomEvent ? event.detail : null;
  if (!detail || typeof detail.actionId !== "string" || typeof detail.eventName !== "string") return;
  const pageId = document.body?.getAttribute("data-bee-page-id") || "default";
  const handler = intentRegistries.get(pageId)?.get(detail.actionId);
  if (!handler) return;
  try {
    const result = handler(Object.freeze({
      actionId: detail.actionId,
      eventName: detail.eventName,
      eventPayload: detail.eventPayload
    }), event.target);
    if (result && typeof result.then === "function") {
      Promise.resolve(result).catch(() => showIntentFallback(event.target));
    }
  } catch {
    showIntentFallback(event.target);
  }
});

Object.defineProperty(window, "BeeTemplateIntentRegistry", {
  configurable: false,
  enumerable: false,
  writable: false,
  value: Object.freeze({ register: registerIntentHandlers })
});

if (document.body?.getAttribute("data-bee-page-id") === "dashboard") {
  registerIntentHandlers("dashboard", {
    "navigate-public-site": () => window.location.assign("/dashboard/public"),
    "navigate-template-settings": () => window.location.assign("/dashboard/settings")
  });
}

function initializeDialogs() {
  document.querySelectorAll('dialog[data-bee-component="bee-ui-dialog"][data-bee-open="true"]').forEach(dialog => {
    if (!(dialog instanceof HTMLDialogElement) || dialog.open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    let modal = false;
    try {
      if (typeof dialog.showModal === "function") { dialog.showModal(); modal = dialog.open; }
      else dialog.setAttribute("open", "");
    } catch {
      dialog.setAttribute("open", "");
    }
    const firstFocusable = dialog.querySelector('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])');
    firstFocusable?.focus();
    dialog.addEventListener("cancel", event => {
      if (dialog.getAttribute("data-bee-close-on-escape") === "false") event.preventDefault();
    });
    dialog.addEventListener("close", () => { if (opener?.isConnected) opener.focus(); });
    dialog.addEventListener("keydown", event => {
      if (event.key !== "Tab" || modal) return;
      const items = Array.from(dialog.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(item => item instanceof HTMLElement && item.offsetParent !== null);
      if (!items.length) { event.preventDefault(); dialog.focus(); return; }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    dialog.addEventListener("click", event => {
      if (dialog.getAttribute("data-bee-close-on-backdrop") === "false") return;
      if (event.target === dialog) dialog.close();
    });
  });
}

document.addEventListener("click", event => {
  const target = event.target instanceof Element ? event.target : null;
  const closeButton = target?.closest("[data-bee-dialog-close]");
  const dialog = closeButton?.closest("dialog");
  if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
});

initializeDialogs();

document.addEventListener("keydown", event => {
  const target = event.target instanceof Element ? event.target.closest('[role="tab"][data-tab-id]') : null;
  if (!target || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  const tabs = Array.from(target.closest('[role="tablist"]')?.querySelectorAll('[role="tab"][data-tab-id]') ?? []);
  if (!tabs.length) return;
  const current = tabs.indexOf(target);
  const next = event.key === "Home" ? 0
    : event.key === "End" ? tabs.length - 1
    : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
  event.preventDefault();
  tabs[next]?.focus();
  tabs[next]?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
});

if (document.body?.getAttribute("data-bee-page-id") === "dashboard-public-site") {
  const pageId = "dashboard-public-site";
  const byId = id => document.getElementById(id);
  const status = document.querySelector('[data-bee-component="bee-ui-notice"]');
  const announce = message => {
    if (status) {
      status.textContent = message;
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
    }
  };
  const formControls = () => ["bee-public-template", "bee-public-title", "bee-public-description", "bee-public-locale"]
    .map(byId).filter(Boolean);
  const setReadOnly = () => {
    for (const control of [...formControls(), ...document.querySelectorAll('[data-bee-intents*="save-public-site-draft"],[data-bee-intents*="publish-public-site"],[data-bee-intents*="unpublish-public-site"]')]) {
      control.setAttribute("disabled", "");
    }
  };
  const api = async (url, method = "GET", body) => {
    const response = await fetch(url, {
      method, credentials: "same-origin",
      headers: { "Accept": "application/json", "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      const error = new Error(typeof payload.error === "string" ? payload.error : "La operación no se pudo completar.");
      error.status = response.status;
      throw error;
    }
    return response.status === 204 ? null : response.json();
  };
  const readValues = () => ({
    templateId: byId("bee-public-template")?.value ?? "",
    title: byId("bee-public-title")?.value ?? "",
    description: byId("bee-public-description")?.value ?? "",
    locale: byId("bee-public-locale")?.value ?? "es"
  });
  const defaultComposition = values => ({
    componentId: "bee-ui-page",
    slots: {
      header: [{ componentId: "bee-ui-page-header", slots: {
        default: [{ componentId: "bee-ui-page-identity", props: { title: values.title, description: values.description } }]
      }}]
    }
  });
  const updateText = (node, values) => {
    if (!node || typeof node !== "object") return node;
    const next = { ...node };
    if (next.componentId === "bee-ui-page-identity") next.props = { ...(next.props || {}), title: values.title, description: values.description };
    if (next.slots && typeof next.slots === "object") {
      next.slots = Object.fromEntries(Object.entries(next.slots).map(([name, nodes]) =>
        [name, Array.isArray(nodes) ? nodes.map(child => updateText(child, values)) : nodes]));
    }
    return next;
  };
  let loadedComposition = null;
  let loadedTemplateKey = "";
  let publicTemplates = [];
  api("/template-runtime/templates").then(result => {
    publicTemplates = (result.items || []).map(item => item.manifest).filter(manifest => Array.isArray(manifest.layouts) && manifest.layouts.includes("public"));
  }).then(() => api("/tenant/public-site")).then(data => {
    const draft = data.draft;
    if (draft) {
      const template = byId("bee-public-template");
      if (template) template.value = draft.templateId;
      if (byId("bee-public-title")) byId("bee-public-title").value = draft.title;
      if (byId("bee-public-description")) byId("bee-public-description").value = draft.description;
      if (byId("bee-public-locale")) byId("bee-public-locale").value = draft.locale;
      loadedComposition = draft.composition;
      loadedTemplateKey = draft.templateId + "@" + draft.templateVersion;
    }
    announce(data.publication
      ? "Sitio publicado · versión " + data.publication.version
      : draft ? "Borrador cargado. Guarda los cambios antes de publicar." : "Todavía no hay una publicación activa.");
  }).catch(error => {
    announce(error.message);
    if (error.status === 401) window.location.assign("/login?next=%2Fdashboard%2Fpublic");
    if (error.status === 403) setReadOnly();
  });
  registerIntentHandlers(pageId, {
    "open-public-site": () => window.open("/public", "_blank", "noopener"),
    "save-public-site-draft": async () => {
      const values = readValues();
      if (!values.templateId || !values.title.trim() || !values.description.trim()) {
        announce("Completa la plantilla, el título y la descripción.");
        return;
      }
      announce("Guardando borrador…");
      try {
        const manifest = publicTemplates.find(item => item.id === values.templateId);
        if (!manifest) throw new Error("La plantilla pública seleccionada no está disponible.");
        const templateKey = manifest.id + "@" + manifest.version;
        const composition = loadedComposition && loadedTemplateKey === templateKey
          ? updateText(loadedComposition, values)
          : defaultComposition(values);
        const saved = await api("/tenant/public-site/draft", "PUT", {
          templateId: manifest.id, templateVersion: manifest.version,
          locale: values.locale, title: values.title.trim(),
          description: values.description.trim(), composition
        });
        loadedComposition = saved.composition;
        loadedTemplateKey = templateKey;
        announce("Borrador guardado correctamente.");
      } catch (error) {
        announce(error.message);
        if (error.status === 403) setReadOnly();
      }
    },
    "publish-public-site": async () => {
      announce("Publicando sitio…");
      try {
        const result = await api("/tenant/public-site/publish", "POST", {});
        announce("Sitio publicado · versión " + result.version + ".");
      } catch (error) {
        announce(error.message);
        if (error.status === 403) setReadOnly();
      }
    },
    "unpublish-public-site": async () => {
      announce("Retirando publicación…");
      try {
        await api("/tenant/public-site/publication", "DELETE");
        announce("La publicación se ha retirado.");
      } catch (error) {
        announce(error.message);
        if (error.status === 403) setReadOnly();
      }
    }
  });
}

if (document.body?.getAttribute("data-bee-page-id") === "dashboard-members") {
  const memberSelect = document.getElementById("bee-member-target");
  const roleSelect = document.getElementById("bee-member-role");
  const statusSelect = document.getElementById("bee-member-status");
  const statusNode = document.getElementById("bee-members-status");
  const actions = Array.from(document.querySelectorAll(".bee-ui-form-actions .bee-ui-action-button"));
  const loadMoreButton = document.querySelector('[data-bee-intents*="load-more-members"]');
  let selectedMember = "";
  const setControls = enabled => {
    if (roleSelect) roleSelect.disabled = !enabled;
    if (statusSelect) statusSelect.disabled = !enabled;
    actions.forEach(button => { button.disabled = !enabled; });
  };
  setControls(false);
  registerIntentHandlers("dashboard-members", {
    "load-more-members": async () => {
      const cursor = statusNode?.dataset.nextCursor || "";
      if (!cursor || !memberSelect) return;
      if (loadMoreButton) loadMoreButton.disabled = true;
      if (statusNode) statusNode.textContent = "Cargando más miembros…";
      try {
        const response = await fetch("/tenant/members?limit=100&cursor=" + encodeURIComponent(cursor), {
          credentials: "same-origin", headers: { Accept: "application/json" }
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !Array.isArray(payload.items)) {
          throw new Error(payload.error || "No se pudieron cargar más miembros.");
        }
        const body = document.querySelector(".bee-ui-catalog-table tbody");
        for (const member of payload.items) {
          const account = member.account || {};
          const name = account.displayName || account.email || "Miembro";
          const role = member.role === "owner" ? "Owner" : member.role === "custom" ? "Personalizado" : member.role;
          const state = member.status === "active" ? "Activo" : member.status === "suspended" ? "Suspendido" : "Revocado";
          const option = document.createElement("option");
          option.value = member.id;
          option.textContent = account.email && account.displayName ? name + " · " + account.email : name;
          option.disabled = member.role === "owner" || member.role === "custom";
          memberSelect.append(option);
          if (body) {
            const row = document.createElement("tr");
            for (const value of [name, account.email || "—", role, state]) {
              const cell = document.createElement("td");
              cell.textContent = String(value);
              row.append(cell);
            }
            body.append(row);
          }
        }
        const nextCursor = typeof payload.nextCursor === "string" ? payload.nextCursor : "";
        if (statusNode) {
          statusNode.dataset.nextCursor = nextCursor;
          statusNode.textContent = nextCursor
            ? "Se han cargado más miembros. Puedes continuar."
            : "Todos los miembros están cargados.";
        }
        if (loadMoreButton) loadMoreButton.disabled = !nextCursor;
      } catch (error) {
        if (statusNode) statusNode.textContent = error instanceof Error ? error.message : "No se pudieron cargar más miembros.";
        if (loadMoreButton) loadMoreButton.disabled = false;
      }
    },
    "member-selected": detail => {
      selectedMember = typeof detail.eventPayload === "string" ? detail.eventPayload : "";
      const selectedOption = memberSelect?.selectedOptions?.[0];
      const enabled = Boolean(selectedMember && selectedOption && !selectedOption.disabled);
      setControls(enabled);
    },
    "update-member-role": async () => {
      if (!selectedMember || !roleSelect?.value) return;
      setControls(false);
      if (statusNode) statusNode.textContent = "Guardando rol…";
      try {
        const response = await fetch("/tenant/members/" + encodeURIComponent(selectedMember) + "/role", {
          method: "PATCH", credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ role: roleSelect.value })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "No se pudo actualizar el rol.");
        if (statusNode) statusNode.textContent = "Rol actualizado.";
        window.setTimeout(() => window.location.reload(), 500);
      } catch (error) {
        if (statusNode) statusNode.textContent = error instanceof Error ? error.message : "No se pudo actualizar el rol.";
        setControls(true);
      }
    },
    "update-member-status": async () => {
      if (!selectedMember || !statusSelect?.value) return;
      setControls(false);
      if (statusNode) statusNode.textContent = "Guardando estado…";
      try {
        const response = await fetch("/tenant/members/" + encodeURIComponent(selectedMember) + "/status", {
          method: "PATCH", credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ status: statusSelect.value })
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "No se pudo actualizar el estado.");
        if (statusNode) statusNode.textContent = "Estado actualizado.";
        window.setTimeout(() => window.location.reload(), 500);
      } catch (error) {
        if (statusNode) statusNode.textContent = error instanceof Error ? error.message : "No se pudo actualizar el estado.";
        setControls(true);
      }
    }
  });
}

if (document.body?.getAttribute("data-bee-page-id") === "dashboard-ui-reference") {
  const status = document.getElementById("bee-ui-reference-status");
  const announce = message => { if (status) status.textContent = message; };
  registerIntentHandlers("dashboard-ui-reference", {
    "reference-action": () => announce("La intención del botón llegó al handler de la página."),
    "reference-dialog-closed": () => announce("El diálogo se ha cerrado y el evento closed llegó a la página."),
    "reference-value-change": (detail, component) => announce(`Valor recibido: ${String(detail.eventPayload ?? "")}`),
    "reference-checked-change": detail => announce(`Checkbox: ${detail.eventPayload ? "marcado" : "desmarcado"}`),
    "reference-active-tab": (detail, component) => {
      component?.querySelectorAll("[data-tab-id]").forEach(tab => {
        const active = tab.getAttribute("data-tab-id") === detail.eventPayload;
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.setAttribute("tabindex", active ? "0" : "-1");
      });
      announce(`Pestaña activa: ${String(detail.eventPayload ?? "")}`);
    },
    "reference-page-change": (detail, component) => {
      const info = component?.querySelector("[aria-live]");
      if (info) info.textContent = `Página ${detail.eventPayload}`;
      announce(`Página solicitada: ${detail.eventPayload}`);
    },
    "reference-page-size": detail => announce(`Tamaño de página solicitado: ${detail.eventPayload}`),
    "reference-notification-select": (detail, component) => {
      const item = Array.from(component?.querySelectorAll("[data-notification-id]") ?? [])
        .find(node => node.getAttribute("data-notification-id") === detail.eventPayload);
      item?.setAttribute("data-selected", "true");
      announce(`Notificación seleccionada: ${String(detail.eventPayload ?? "")}`);
    },
    "reference-notification-read": (detail, component) => {
      const item = Array.from(component?.querySelectorAll("[data-notification-id]") ?? [])
        .find(node => node.getAttribute("data-notification-id") === detail.eventPayload);
      item?.setAttribute("data-read", "true");
      announce(`Notificación marcada como leída: ${String(detail.eventPayload ?? "")}`);
    },
    "reference-notification-show-all": (_detail, component) => {
      component?.setAttribute("data-show-all-requested", "true");
      announce("Solicitud de mostrar todas las notificaciones recibida.");
    },
    "reference-notification-read-all": (_detail, component) => {
      component?.querySelectorAll("li[data-notification-id]").forEach(item => item.setAttribute("data-read", "true"));
      announce("Todas las notificaciones marcadas como leídas.");
    }
  });
}
