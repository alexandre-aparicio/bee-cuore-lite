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
