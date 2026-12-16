import type { ComponentCompositionNode } from "../contracts/component.contract.js";
import type { TemplateManifest } from "../contracts/manifest.contract.js";
import { validateCoreComponentProps } from "../contracts/core-component-props.validator.js";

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

export function validateComposition(
  root: ComponentCompositionNode,
  manifest: TemplateManifest
): readonly CompositionIssue[] {
  const components = new Map(manifest.components.map(component => [component.id, component]));
  const issues: CompositionIssue[] = [];
  let visitedNodes = 0;

  const visit = (node: ComponentCompositionNode, path: string, depth: number): void => {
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

    const unexpectedNodeKeys = Object.keys(node).filter(key => !["componentId", "props", "slots"].includes(key));
    if (unexpectedNodeKeys.length) {
      issues.push({ path, message: `Composition node contains undeclared keys: ${unexpectedNodeKeys.join(", ")}` });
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
      if (slotContract.mode !== "projection") {
        if (children.length) {
          issues.push({ path, message: `Slot '${slotName}' on ${component.id} uses ${slotContract.mode} mode and cannot contain composition nodes` });
        }
        continue;
      }
      if (slotContract.cardinality === "one" && children.length > 1) {
        issues.push({ path, message: `Slot '${slotName}' on ${component.id} accepts at most one child` });
        continue;
      }
      for (let index = 0; index < children.length; index += 1) {
        if (!(index in children)) {
          issues.push({ path: `${path}.slots.${slotName}[${index}]`, message: "Slot child entry must not be empty" });
          continue;
        }
        visit(children[index], `${path}.slots.${slotName}[${index}]`, depth + 1);
      }
    }
  };

  visit(root, "root", 0);
  return issues;
}
