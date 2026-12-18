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
    try {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } catch {
      dialog.setAttribute("open", "");
    }
    dialog.addEventListener("cancel", event => {
      if (dialog.getAttribute("data-bee-close-on-escape") === "false") event.preventDefault();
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
