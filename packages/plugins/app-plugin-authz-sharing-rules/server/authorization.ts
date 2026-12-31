import type { DatabaseConnection } from '@nocobase/db';
import type { AuthorizationPlugin } from '@nocobase/authorization/core';
import {
  sharingRulesPlugin,
  type SharingRulesAuthorizationApi,
  type SharingRuleStore,
} from '@nocobase/authorization/sharing-rules';
import {
  AUTHORIZATION_SETTINGS_SECTION,
  type DatabaseAuthorizationApi,
  type UiAuthorizationApi,
} from '@nocobase/app-plugin-authorization/server';
import { DatabaseConnectionHandle } from '@nocobase/app-plugin-authorization/server/extension';
import { SHARING_RULES_SETTINGS } from './route-kit.js';
import { DatabaseSharingRuleStore } from './stores/sharing-rules.js';

const NAMESPACE = '@nocobase/app-plugin-authz-sharing-rules';
const APP_NAMESPACE = '@nocobase/app-plugin-authorization';

export interface SharingRulesOptions {
  store?: SharingRuleStore<DatabaseConnection>;
}

/** The configuration factory: sharing rules with their settings item and routes. */
export function sharingRules(
  options: SharingRulesOptions = {},
): AuthorizationPlugin<
  SharingRulesAuthorizationApi<DatabaseConnection>,
  DatabaseConnection,
  DatabaseAuthorizationApi & UiAuthorizationApi
> {
  const connection = new DatabaseConnectionHandle('Sharing Rules');
  const plugin = sharingRulesPlugin<DatabaseConnection>({
    store: options.store ?? new DatabaseSharingRuleStore(connection.resolve),
  });
  return {
    ...plugin,
    dependencies: ['database', 'ui'],
    setup(authz) {
      connection.set(authz.connection);
      plugin.setup?.(authz);
      authz.resources.define({
        id: SHARING_RULES_SETTINGS,
        title: { key: 'resourceTitle', ns: NAMESPACE },
        surface: 'settings',
        usedOn: ['settings.sharingRules'],
        // Ejected routes still use settings guards with the installed plugin's current ID.
        legacyAliases: [
          'authorization.sharing-rules',
          SHARING_RULES_SETTINGS,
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
        { type: 'resource', id: SHARING_RULES_SETTINGS },
        { section: AUTHORIZATION_SETTINGS_SECTION, order: 20 },
      );
    },
  };
}
