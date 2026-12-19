export type TemplateComponentKind =
  | "shell" | "navigation" | "page" | "page-header" | "breadcrumb"
  | "form" | "field" | "list" | "card" | "dialog" | "notification"
  | "feedback" | "identity" | "icon" | "slot";

export type TemplateComponentSlotContract =
  | {
      readonly name: string;
      readonly mode: "projection";
      readonly selector: string;
      readonly cardinality: "one" | "many";
    }
  | {
      readonly name: string;
      readonly mode: "template";
      readonly input: string;
      readonly keyProp: string;
      readonly cardinality: "many";
    }
  | {
      readonly name: string;
      readonly mode: "part";
      readonly input: string;
      readonly value: string;
      readonly cardinality: "one";
    };

export type TemplateJsonValue =
  | null
  | boolean
  | number
  | string
  | readonly TemplateJsonValue[]
  | { readonly [key: string]: TemplateJsonValue };

/** A value can only be a JSON literal or a path into page data explicitly supplied by the page. */
export type TemplateValueBinding =
  | { readonly kind: "literal"; readonly value: TemplateJsonValue }
  | {
      readonly kind: "path";
      readonly source: "page-data";
      readonly path: readonly string[];
      readonly fallback?: TemplateJsonValue;
    };

/** Declarative intent reference; it never contains executable code or a service reference. */
export interface TemplateActionIntentBinding {
  readonly kind: "intent";
  readonly actionId: string;
  readonly payload?: Readonly<Record<string, TemplateValueBinding>>;
  readonly forwardEventPayload?: boolean;
}

export interface TemplateNodeBindings {
  readonly props?: Readonly<Record<string, TemplateValueBinding>>;
  readonly actions?: Readonly<Record<string, TemplateActionIntentBinding>>;
}

export interface TemplateComponentEventContract {
  readonly name: string;
  readonly payloadType: "none" | "string" | "number" | "boolean";
}

export interface TemplateComponentContract<Props = Record<string, unknown>> {
  readonly id: string;
  readonly kind: TemplateComponentKind;
  readonly contractVersion: 1 | 2;
  readonly propsSchema: string;
  readonly slots?: readonly string[];
  /** Explicit allowlist for custom-component props that may receive declarative data bindings. */
  readonly bindingProps?: readonly string[];
  /** Public UI events emitted by this component; consumers map them to page intents. */
  readonly events?: readonly TemplateComponentEventContract[];
  /** Explicit runtime semantics for slots; legacy declarations remain non-renderable until typed. */
  readonly slotContracts?: readonly TemplateComponentSlotContract[];
  readonly accessibility?: {
    readonly keyboard: boolean;
    readonly semantic: boolean;
  };
  readonly props?: Props;
}

export interface ComponentCompositionNode {
  readonly componentId: string;
  readonly props?: Readonly<Record<string, unknown>>;
  readonly bindings?: TemplateNodeBindings;
  readonly slots?: Readonly<Record<string, readonly ComponentCompositionNode[]>>;
  /** Stable key for a template-slot child when the parent input is a keyed TemplateRef map. */
  readonly slotKey?: string;
}
