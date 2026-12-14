import type { ComponentType } from 'react';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;

// One load per registered loader, so switching back to a tab does not load it again. A failed load is forgotten, so
// retrying loads it again.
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
    const loading = tab.component();
    roleTabModules.set(tab.component, loading);
    void loading.catch(() => {
      if (roleTabModules.get(tab.component) === loading)
        roleTabModules.delete(tab.component);
    });
    module = loading;
  }
  return module;
}
