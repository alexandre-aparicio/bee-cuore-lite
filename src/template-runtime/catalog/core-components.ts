import type { TemplateComponentContract } from "../contracts/component.contract.js";

/**
 * Canonical, template-neutral component contracts shared by dashboard editions.
 * Templates declare composition and presentation; UI packages provide renderers.
 */
export const CORE_COMPONENT_CATALOG: readonly TemplateComponentContract[] = Object.freeze([
  { id: "bee-ui-app-shell", kind: "shell", contractVersion: 1, propsSchema: "app-shell.props.v1", slots: ["header", "navigation", "content", "overlays"], slotContracts: [{ name: "header", mode: "projection", selector: "[beeUiShellHeader]", cardinality: "one" }, { name: "navigation", mode: "projection", selector: "[beeUiShellNavigation]", cardinality: "one" }, { name: "content", mode: "projection", selector: "[beeUiShellContent]", cardinality: "one" }, { name: "overlays", mode: "projection", selector: "[beeUiShellOverlays]", cardinality: "one" }], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-topbar", kind: "navigation", contractVersion: 1, propsSchema: "topbar.props.v1", slots: ["leading", "actions", "identity"], slotContracts: [{ name: "leading", mode: "projection", selector: "[beeUiTopbarLeading]", cardinality: "one" }, { name: "actions", mode: "projection", selector: "[beeUiTopbarActions]", cardinality: "one" }, { name: "identity", mode: "projection", selector: "[beeUiTopbarIdentity]", cardinality: "one" }], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-sidebar", kind: "navigation", contractVersion: 1, propsSchema: "sidebar.props.v1", slots: ["brand", "primary", "secondary", "footer"], slotContracts: [{ name: "brand", mode: "projection", selector: "[beeUiSidebarBrand]", cardinality: "one" }, { name: "primary", mode: "projection", selector: "[beeUiSidebarPrimary]", cardinality: "one" }, { name: "secondary", mode: "projection", selector: "[beeUiSidebarSecondary]", cardinality: "one" }, { name: "footer", mode: "projection", selector: "[beeUiSidebarFooter]", cardinality: "one" }], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-navigation-menu", kind: "navigation", contractVersion: 1, propsSchema: "navigation-menu.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page", kind: "page", contractVersion: 1, propsSchema: "page.props.v1", slots: ["breadcrumb", "header", "toolbar", "default"], slotContracts: [{ name: "breadcrumb", mode: "projection", selector: "[beeUiBreadcrumb]", cardinality: "one" }, { name: "header", mode: "projection", selector: "[beeUiHeader]", cardinality: "one" }, { name: "toolbar", mode: "projection", selector: "[beeUiToolbar]", cardinality: "one" }, { name: "default", mode: "projection", selector: "[beeUiPageContent]", cardinality: "one" }], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page-header", kind: "page-header", contractVersion: 1, propsSchema: "page-header.props.v1", slots: ["default", "actions"], slotContracts: [{ name: "default", mode: "projection", selector: "[beeUiHeaderDefault]", cardinality: "one" }, { name: "actions", mode: "projection", selector: "[beeUiPageActions]", cardinality: "one" }], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-breadcrumbs", kind: "breadcrumb", contractVersion: 1, propsSchema: "breadcrumbs.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page-title", kind: "page-header", contractVersion: 1, propsSchema: "page-title.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page-description", kind: "page-header", contractVersion: 1, propsSchema: "page-description.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page-identity", kind: "identity", contractVersion: 1, propsSchema: "page-identity.props.v1", slots: ["icon", "meta", "actions"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-search-field", kind: "field", contractVersion: 1, propsSchema: "search-field.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-filter-select", kind: "field", contractVersion: 1, propsSchema: "filter-select.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-page-actions", kind: "page", contractVersion: 1, propsSchema: "page-actions.props.v1", slots: ["start", "end"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-action-button", kind: "field", contractVersion: 1, propsSchema: "action-button.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-text-input", kind: "form", contractVersion: 1, propsSchema: "text-input.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-textarea", kind: "form", contractVersion: 1, propsSchema: "textarea.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-select", kind: "form", contractVersion: 1, propsSchema: "select.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-checkbox", kind: "form", contractVersion: 1, propsSchema: "checkbox.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-read-only-field", kind: "form", contractVersion: 1, propsSchema: "read-only-field.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-form-field", kind: "form", contractVersion: 1, propsSchema: "form-field.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-form-section", kind: "form", contractVersion: 1, propsSchema: "form-section.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-form-actions", kind: "form", contractVersion: 1, propsSchema: "form-actions.props.v1", slots: ["start", "end"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-form-layout", kind: "form", contractVersion: 1, propsSchema: "form-layout.props.v1", slots: ["field"], slotContracts: [
    { name: "field", mode: "template", input: "templates", keyProp: "field", cardinality: "many" }
  ], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-card", kind: "card", contractVersion: 1, propsSchema: "card.props.v1", slots: ["header", "default", "footer"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-panel", kind: "card", contractVersion: 1, propsSchema: "panel.props.v1", slots: ["header", "default", "footer"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-catalog", kind: "list", contractVersion: 1, propsSchema: "catalog.props.v1", slots: ["cards", "table", "list", "empty"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-catalog-card", kind: "card", contractVersion: 1, propsSchema: "catalog-card.props.v1", slots: ["header", "default", "footer"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-catalog-card-identity", kind: "identity", contractVersion: 1, propsSchema: "catalog-card-identity.props.v1", slots: ["icon", "actions"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-icon", kind: "icon", contractVersion: 1, propsSchema: "icon.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-catalog-table", kind: "list", contractVersion: 1, propsSchema: "catalog-table.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-data-list", kind: "list", contractVersion: 1, propsSchema: "data-list.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-tabs", kind: "navigation", contractVersion: 1, propsSchema: "tabs.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-avatar-stack", kind: "identity", contractVersion: 1, propsSchema: "avatar-stack.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-empty-state", kind: "feedback", contractVersion: 1, propsSchema: "empty-state.props.v1", slots: ["illustration", "actions"], slotContracts: [
    { name: "illustration", mode: "projection", selector: "[beeUiEmptyIcon]", cardinality: "one" },
    { name: "actions", mode: "projection", selector: "[beeUiEmptyActions]", cardinality: "many" }
  ], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-loading-state", kind: "feedback", contractVersion: 1, propsSchema: "loading-state.props.v1", accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-error-state", kind: "feedback", contractVersion: 1, propsSchema: "error-state.props.v1", slots: ["actions"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-notice", kind: "feedback", contractVersion: 1, propsSchema: "notice.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-badge", kind: "feedback", contractVersion: 1, propsSchema: "badge.props.v1", slots: ["default"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-dialog", kind: "dialog", contractVersion: 1, propsSchema: "dialog.props.v1", slots: ["header", "default", "actions"], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-pagination", kind: "list", contractVersion: 1, propsSchema: "pagination.props.v1", slots: ["size", "info", "controls"], slotContracts: [
    { name: "size", mode: "part", input: "componentOrder", value: "size", cardinality: "one" },
    { name: "info", mode: "part", input: "componentOrder", value: "info", cardinality: "one" },
    { name: "controls", mode: "part", input: "componentOrder", value: "controls", cardinality: "one" }
  ], accessibility: { keyboard: true, semantic: true } },
  { id: "bee-ui-notification-center", kind: "notification", contractVersion: 1, propsSchema: "notification-center.props.v1", slots: ["footer"], accessibility: { keyboard: true, semantic: true } }
]);
