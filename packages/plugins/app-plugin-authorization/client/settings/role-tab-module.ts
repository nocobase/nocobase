import type { ComponentType } from 'react';
import type {
  AuthorizationContentTab,
  AuthorizationRoleTabProps,
} from './extensions.js';

type RoleTab = AuthorizationContentTab<AuthorizationRoleTabProps>;
type RoleTabModule = Promise<{
  readonly default: ComponentType<AuthorizationRoleTabProps>;
}>;

// One load per registered loader, so switching back to a tab does not load it again. A failed load stays too: React's
// `use()` in the role editor reads it again on every render, and a fresh load each time would never let it fail.
const roleTabModules = new WeakMap<RoleTab['component'], RoleTabModule>();
const failedModules = new WeakSet<RoleTabModule>();

/** A role tab's module, loaded once per registered loader. */
export function roleTabModule(tab: RoleTab): RoleTabModule {
  let module = roleTabModules.get(tab.component);
  if (!module) {
    const loading = tab.component();
    void loading.catch(() => failedModules.add(loading));
    module = loading;
    roleTabModules.set(tab.component, module);
  }
  return module;
}

/** Forgets a role tab's failed load, so the next `roleTabModule()` loads it again; a loaded module stays. */
export function forgetFailedRoleTabModule(tab: RoleTab): void {
  const module = roleTabModules.get(tab.component);
  if (module && failedModules.has(module)) roleTabModules.delete(tab.component);
}
