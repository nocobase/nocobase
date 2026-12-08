import {
  createElement,
  use,
  type ComponentType,
  type ReactElement,
} from 'react';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

// One load per registered loader, so switching back to a tab does not load it again.
const roleTabModules = new WeakMap<
  RoleTab['component'],
  Promise<{ readonly default: ComponentType<AuthorizationRoleTabProps> }>
>();

export function RoleTabContent({
  tab,
  props,
}: {
  readonly tab: RoleTab;
  readonly props: AuthorizationRoleTabProps;
}): ReactElement {
  let module = roleTabModules.get(tab.component);
  if (!module) {
    module = tab.component();
    roleTabModules.set(tab.component, module);
  }
  return createElement(use(module).default, props);
}
