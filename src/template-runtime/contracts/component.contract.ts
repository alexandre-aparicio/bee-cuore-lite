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

export interface TemplateComponentContract<Props = Record<string, unknown>> {
  readonly id: string;
  readonly kind: TemplateComponentKind;
  readonly contractVersion: 1;
  readonly propsSchema: string;
  readonly slots?: readonly string[];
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
  readonly slots?: Readonly<Record<string, readonly ComponentCompositionNode[]>>;
}
