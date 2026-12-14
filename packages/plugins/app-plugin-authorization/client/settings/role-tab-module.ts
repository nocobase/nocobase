import type { ComponentType } from 'react';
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

/** A role tab's module, loaded once per registered loader. */
export function roleTabModule(
  tab: RoleTab,
): Promise<{ readonly default: ComponentType<AuthorizationRoleTabProps> }> {
  let module = roleTabModules.get(tab.component);
  if (!module) {
    module = tab.component();
    roleTabModules.set(tab.component, module);
  }
  return module;
}
