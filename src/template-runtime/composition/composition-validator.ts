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
    for (const [slotName, children] of Object.entries(node.slots ?? {})) {
      if (UNSAFE_PROP_KEYS.has(slotName)) {
        issues.push({ path, message: `Unsafe component slot key: ${slotName}` });
        continue;
      }
      if (!(component.slots ?? []).includes(slotName)) {
        issues.push({ path, message: `Slot '${slotName}' is not exposed by ${component.id}` });
        continue;
      }
      if (!Array.isArray(children)) {
        issues.push({ path, message: `Slot '${slotName}' children must be an array` });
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
