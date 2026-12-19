export interface BeeApplicationNavigationItem {
  readonly id: string;
  readonly label: string;
  readonly href?: string;
  readonly icon?: string;
  readonly children?: readonly BeeApplicationNavigationItem[];
}
