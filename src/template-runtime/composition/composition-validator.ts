import type { ComponentCompositionNode, TemplateValueBinding, TemplateActionIntentBinding } from "../contracts/component.contract.js";
import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { CORE_COMPONENT_PROP_KEYS, validateCoreComponentProps } from "../contracts/core-component-props.validator.js";

export interface CompositionIssue {
  readonly path: string;
  readonly message: string;
}

const MAX_COMPOSITION_DEPTH = 32;
const MAX_COMPOSITION_NODES = 1000;
const UNSAFE_PROP_KEYS = new Set(["__proto__", "prototype", "constructor"]);

const MAX_PROP_DEPTH = 16;
const MAX_ARRAY_ITEMS = 1000;
const MAX_OBJECT_KEYS = 100;
const MAX_STRING_LENGTH = 10000;

function isBoundedJson(value: unknown, depth = 0): boolean {
  if (depth > MAX_PROP_DEPTH) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "string") return value.length <= MAX_STRING_LENGTH;
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) {
    return value.length <= MAX_ARRAY_ITEMS && value.every(item => isBoundedJson(item, depth + 1));
  }
  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    const entries = Object.entries(value as Record<string, unknown>);
    return entries.length <= MAX_OBJECT_KEYS && entries.every(([key, item]) =>
      !UNSAFE_PROP_KEYS.has(key) && isBoundedJson(item, depth + 1)
    );
  }
  return false;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isTemplateValueBinding(value: unknown): value is TemplateValueBinding {
  if (!isPlainRecord(value)) return false;
  if (value.kind === "literal") {
    return Object.keys(value).every(key => key === "kind" || key === "value")
      && Object.prototype.hasOwnProperty.call(value, "value")
      && isBoundedJson(value.value);
  }
  if (value.kind === "path") {
    return Object.keys(value).every(key => ["kind", "source", "path", "fallback"].includes(key))
      && value.source === "page-data"
      && Array.isArray(value.path)
      && value.path.length > 0
      && value.path.length <= 16
      && value.path.every(segment => typeof segment === "string"
        && /^[A-Za-z][A-Za-z0-9_]*$/.test(segment)
        && !UNSAFE_PROP_KEYS.has(segment))
      && (value.fallback === undefined || isBoundedJson(value.fallback));
  }
  return false;
}

function isTemplateActionIntentBinding(value: unknown): value is TemplateActionIntentBinding {
  if (!isPlainRecord(value)
    || Object.keys(value).some(key => !["kind", "actionId", "payload", "forwardEventPayload"].includes(key))
    || value.kind !== "intent"
    || typeof value.actionId !== "string"
    || !/^[a-z][a-z0-9-]*$/.test(value.actionId)
    || (value.forwardEventPayload !== undefined && typeof value.forwardEventPayload !== "boolean")) return false;
  if (value.payload === undefined) return true;
  if (!isPlainRecord(value.payload) || Object.keys(value.payload).length > 50
    || (value.forwardEventPayload === true && Object.prototype.hasOwnProperty.call(value.payload, "eventPayload"))) return false;
  return Object.entries(value.payload).every(([key, binding]) =>
    /^[A-Za-z][A-Za-z0-9_]*$/.test(key) && !UNSAFE_PROP_KEYS.has(key) && isTemplateValueBinding(binding)
  );
}

export function validateComposition(
  root: ComponentCompositionNode,
  manifest: TemplateManifest
): readonly CompositionIssue[] {
  const components = new Map(manifest.components.map(component => [component.id, component]));
  const issues: CompositionIssue[] = [];
  let visitedNodes = 0;

  const visit = (node: ComponentCompositionNode, path: string, depth: number, allowSlotKey = false): void => {
    visitedNodes += 1;
    if (!node || typeof node !== "object" || Array.isArray(node)) {
      issues.push({ path, message: "Composition node must be an object" });
      return;
    }
    if (visitedNodes > MAX_COMPOSITION_NODES) {
      if (visitedNodes === MAX_COMPOSITION_NODES + 1) {
        issues.push({ path, message: `Composition exceeds the ${MAX_COMPOSITION_NODES}-node limit` });
      }
      return;
    }
    if (depth > MAX_COMPOSITION_DEPTH) {
      issues.push({ path, message: `Composition exceeds the ${MAX_COMPOSITION_DEPTH}-level depth limit` });
      return;
    }

    const unexpectedNodeKeys = Object.keys(node).filter(key => !["componentId", "props", "bindings", "slots", "slotKey"].includes(key));
    if (unexpectedNodeKeys.length) {
      issues.push({ path, message: `Composition node contains undeclared keys: ${unexpectedNodeKeys.join(", ")}` });
    }
    if (node.slotKey !== undefined && (!allowSlotKey || typeof node.slotKey !== "string" || !/^[a-z][a-zA-Z0-9_-]{0,63}$/.test(node.slotKey))) {
      issues.push({ path, message: "slotKey is only allowed as a valid key inside a template slot" });
    }
    if (typeof node.componentId !== "string" || !/^[a-z][a-z0-9-]*$/.test(node.componentId)) {
      issues.push({ path, message: "Composition componentId must be a valid component identifier" });
      return;
    }
    const component = components.get(node.componentId);
    if (!component) {
      issues.push({ path, message: `Component is not declared by template: ${node.componentId}` });
      return;
    }

    if (node.props !== undefined) {
      if (!node.props || typeof node.props !== "object" || Array.isArray(node.props)) {
        issues.push({ path, message: "Component props must be a plain object" });
        return;
      }
      const prototype = Object.getPrototypeOf(node.props);
      if (prototype !== Object.prototype && prototype !== null) {
        issues.push({ path, message: "Component props must be a plain object" });
        return;
      }
      if (!isBoundedJson(node.props)) {
        issues.push({ path, message: "Component props must contain bounded JSON values" });
      }
      for (const key of Object.keys(node.props)) {
        if (UNSAFE_PROP_KEYS.has(key)) issues.push({ path, message: `Unsafe component prop key: ${key}` });
      }
      if (node.componentId.startsWith("bee-ui-")) {
        for (const issue of validateCoreComponentProps(node.componentId, node.props)) {
          issues.push({ path: issue.key ? `${path}.props.${issue.key}` : path, message: issue.message });
        }
      }
    }

    if (node.bindings !== undefined) {
      if (!isPlainRecord(node.bindings)
        || Object.keys(node.bindings).some(key => key !== "props" && key !== "actions")) {
        issues.push({ path, message: "Component bindings must contain only props and actions maps" });
      } else {
        const propBindings = node.bindings.props;
        if (propBindings !== undefined) {
          const allowedTargets = CORE_COMPONENT_PROP_KEYS[node.componentId] ?? component.bindingProps ?? [];
          if (!isPlainRecord(propBindings) || Object.keys(propBindings).length > 100) {
            issues.push({ path, message: "Component prop bindings must be a bounded object" });
          } else {
            for (const [target, binding] of Object.entries(propBindings)) {
              if (!allowedTargets.includes(target)) {
                issues.push({ path: `${path}.bindings.props.${target}`, message: "Binding target is not declared by the component contract" });
              }
              if (node.props && Object.prototype.hasOwnProperty.call(node.props, target)) {
                issues.push({ path: `${path}.bindings.props.${target}`, message: "A prop cannot have both a literal value and a binding" });
              }
              if (!isTemplateValueBinding(binding)) {
                issues.push({ path: `${path}.bindings.props.${target}`, message: "Binding must be a bounded literal or a page-data path" });
              }
            }
          }
        }
        const actionBindings = node.bindings.actions;
        if (actionBindings !== undefined) {
          if (!isPlainRecord(actionBindings) || Object.keys(actionBindings).length > 32) {
            issues.push({ path, message: "Component action bindings must be a bounded object" });
          } else {
            for (const [eventName, binding] of Object.entries(actionBindings)) {
              const eventContract = component.events?.find(event => event.name === eventName);
              if (!/^[a-z][A-Za-z0-9]*$/.test(eventName) || !isTemplateActionIntentBinding(binding)) {
                issues.push({ path: `${path}.bindings.actions.${eventName}`, message: "Action binding must reference a declared intent; executable callbacks are not allowed" });
              } else if (!eventContract) {
                issues.push({ path: `${path}.bindings.actions.${eventName}`, message: "Action binding targets an event not declared by the component contract" });
              } else if (binding.forwardEventPayload === true && eventContract.payloadType === "none") {
                issues.push({ path: `${path}.bindings.actions.${eventName}`, message: "This event does not emit a payload to forward" });
              }
            }
          }
        }
      }
    }

    if (node.slots !== undefined) {
      if (!node.slots || typeof node.slots !== "object" || Array.isArray(node.slots)) {
        issues.push({ path, message: "Component slots must be a plain object" });
        return;
      }
      const slotsPrototype = Object.getPrototypeOf(node.slots);
      if (slotsPrototype !== Object.prototype && slotsPrototype !== null) {
        issues.push({ path, message: "Component slots must be a plain object" });
        return;
      }
    }
    const activeTemplateInputs = (component.slotContracts ?? [])
      .filter(slot => slot.mode === "template" && (node.slots?.[slot.name]?.length ?? 0) > 0)
      .map(slot => slot.input);
    if (activeTemplateInputs.some(input =>
      Object.prototype.hasOwnProperty.call(node.props ?? {}, input)
      || Object.prototype.hasOwnProperty.call(node.bindings?.props ?? {}, input)
    )) {
      issues.push({ path, message: "Template slots cannot be combined with a literal or bound value for the same component input" });
    }
    const partContracts = (component.slotContracts ?? []).filter(slot => slot.mode === "part");
    const selectedPartInputs = new Set(Object.keys(node.slots ?? {})
      .map(name => partContracts.find(slot => slot.name === name)?.input)
      .filter((input): input is string => typeof input === "string"));
    if (partContracts.some(slot => selectedPartInputs.has(slot.input) && (
      Object.prototype.hasOwnProperty.call(node.props ?? {}, slot.input)
      || Object.prototype.hasOwnProperty.call(node.bindings?.props ?? {}, slot.input)
    ))) {
      issues.push({ path, message: "Part slots cannot be combined with a literal or bound value for the same component input" });
    }
    const slotEntries = Object.entries(node.slots ?? {});
    if (slotEntries.length > 64) {
      issues.push({ path, message: "Component exposes too many populated slots" });
      return;
    }
    for (const [slotName, children] of slotEntries) {
      if (UNSAFE_PROP_KEYS.has(slotName)) {
        issues.push({ path, message: `Unsafe component slot key: ${slotName}` });
        continue;
      }
      if (!(component.slots ?? []).includes(slotName)) {
        issues.push({ path, message: `Slot '${slotName}' is not exposed by ${component.id}` });
        continue;
      }
      if (!Array.isArray(children) || children.length > MAX_COMPOSITION_NODES) {
        issues.push({ path, message: `Slot '${slotName}' children must be a bounded array` });
        continue;
      }
      const slotContract = component.slotContracts?.find(slot => slot.name === slotName);
      if (!slotContract) {
        if (children.length) {
          issues.push({ path, message: `Slot '${slotName}' has no typed runtime contract on ${component.id}` });
        }
        continue;
      }
      if (slotContract.mode === "part") {
        if (children.length) {
          issues.push({ path, message: `Part slot '${slotName}' on ${component.id} is selected by presence and must not contain child nodes` });
        }
        continue;
      }
      if (slotContract.cardinality === "one" && children.length > 1) {
        issues.push({ path, message: `Slot '${slotName}' on ${component.id} accepts at most one child` });
        continue;
      }
      if (slotContract.mode === "template" && children.length) {
        if (slotContract.input === "templates") {
          const keys = children.map(child => child && typeof child === "object" ? child.slotKey : undefined);
          if (keys.some(key => typeof key !== "string" || !/^[a-z][a-zA-Z0-9_-]{0,63}$/.test(key))
            || new Set(keys).size !== keys.length) {
            issues.push({ path, message: `Template slot '${slotName}' requires unique slotKey values for its keyed templates` });
            continue;
          }
        } else if (children.length !== 1 || children[0]?.slotKey !== undefined) {
          issues.push({ path, message: `Template slot '${slotName}' accepts exactly one unkeyed template definition` });
          continue;
        }
      }
      for (let index = 0; index < children.length; index += 1) {
        if (!(index in children)) {
          issues.push({ path: `${path}.slots.${slotName}[${index}]`, message: "Slot child entry must not be empty" });
          continue;
        }
        visit(children[index], `${path}.slots.${slotName}[${index}]`, depth + 1, slotContract.mode === "template");
      }
    }
  };

  visit(root, "root", 0);
  return issues;
}
