import type { DatabaseConnection } from '@nocobase/db';
import type { AuthorizationPlugin } from '@nocobase/authorization/core';
import {
  restrictionRulesPlugin,
  type RestrictionRulesAuthorizationApi,
  type RestrictionRuleStore,
} from '@nocobase/authorization/restriction-rules';
import {
  AUTHORIZATION_SETTINGS_SECTION,
  type DatabaseAuthorizationApi,
  type UiAuthorizationApi,
} from '@nocobase/app-plugin-authorization/server';
import { DatabaseConnectionHandle } from '@nocobase/app-plugin-authorization/server/extension';
import { RESTRICTION_RULES_SETTINGS } from './route-kit.js';
import { DatabaseRestrictionRuleStore } from './stores/restriction-rules.js';

const NAMESPACE = '@nocobase/app-plugin-authz-restriction-rules';
const APP_NAMESPACE = '@nocobase/app-plugin-authorization';

export interface RestrictionRulesOptions {
  store?: RestrictionRuleStore<DatabaseConnection>;
}

/** The configuration factory: sharing rules with their settings item and routes. */
export function restrictionRules(
  options: RestrictionRulesOptions = {},
): AuthorizationPlugin<
  RestrictionRulesAuthorizationApi<DatabaseConnection>,
  DatabaseConnection,
  DatabaseAuthorizationApi & UiAuthorizationApi
> {
  const connection = new DatabaseConnectionHandle('Restriction Rules');
  const plugin = restrictionRulesPlugin<DatabaseConnection>({
    store:
      options.store ?? new DatabaseRestrictionRuleStore(connection.resolve),
  });
  return {
    ...plugin,
    dependencies: ['database', 'ui'],
    setup(authz) {
      connection.set(authz.connection);
      plugin.setup?.(authz);
      authz.resources.define({
        id: RESTRICTION_RULES_SETTINGS,
        title: { key: 'resourceTitle', ns: NAMESPACE },
        surface: 'settings',
        usedOn: ['settings.restrictionRules'],
        // Ejected routes still use settings guards with the installed plugin's current ID.
        legacyAliases: [
          'authorization.restriction-rules',
          RESTRICTION_RULES_SETTINGS,
        ].map((id) => ({
          type: 'settings',
          id,
          actions: {
            read: 'view',
            update: 'edit',
            create: 'create',
            delete: 'delete',
          },
        })),
        actions: Object.fromEntries(
          Object.entries({
            view: 'read',
            create: 'create',
            edit: 'update',
            delete: 'delete',
          }).map(([name, label]) => [
            name,
            {
              title: { key: `options.actions.${label}`, ns: APP_NAMESPACE },
              // A rule changes which records everyone it names reaches.
              ...(name === 'view' ? {} : { risk: 'high' as const }),
            },
          ]),
        ),
      });
      authz.ui.place(
        { type: 'resource', id: RESTRICTION_RULES_SETTINGS },
        { section: AUTHORIZATION_SETTINGS_SECTION, order: 30 },
      );
    },
  };
}
