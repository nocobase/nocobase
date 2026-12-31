import type { DatabaseConnection } from '@nocobase/db';
import type { AuthorizationPlugin } from '@nocobase/authorization/core';
import {
  defaultAccessPlugin,
  type DefaultAccessAuthorizationApi,
  type DefaultAccessStore,
} from '@nocobase/authorization/default-access';
import {
  AUTHORIZATION_SETTINGS_SECTION,
  type DatabaseAuthorizationApi,
  type UiAuthorizationApi,
} from '@nocobase/app-plugin-authorization/server';
import { DatabaseConnectionHandle } from '@nocobase/app-plugin-authorization/server/extension';
import { DEFAULT_ACCESS_SETTINGS } from './route-kit.js';
import { DatabaseDefaultAccessStore } from './stores/default-access.js';

const NAMESPACE = '@nocobase/app-plugin-authz-default-access';
const APP_NAMESPACE = '@nocobase/app-plugin-authorization';

export interface DefaultAccessOptions {
  store?: DefaultAccessStore<DatabaseConnection>;
}

/** The configuration factory: default access with its settings item and routes. */
export function defaultAccess(
  options: DefaultAccessOptions = {},
): AuthorizationPlugin<
  DefaultAccessAuthorizationApi<DatabaseConnection>,
  DatabaseConnection,
  DatabaseAuthorizationApi & UiAuthorizationApi
> {
  const connection = new DatabaseConnectionHandle('Default Access');
  const plugin = defaultAccessPlugin<DatabaseConnection>({
    store: options.store ?? new DatabaseDefaultAccessStore(connection.resolve),
  });
  return {
    ...plugin,
    dependencies: ['database', 'ui'],
    setup(authz) {
      connection.set(authz.connection);
      plugin.setup?.(authz);
      authz.resources.define({
        id: DEFAULT_ACCESS_SETTINGS,
        title: { key: 'resourceTitle', ns: NAMESPACE },
        surface: 'settings',
        usedOn: ['settings.defaultAccess'],
        // Ejected routes still use settings guards with the installed plugin's current ID.
        legacyAliases: [
          'authorization.default-access',
          DEFAULT_ACCESS_SETTINGS,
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
        { type: 'resource', id: DEFAULT_ACCESS_SETTINGS },
        { section: AUTHORIZATION_SETTINGS_SECTION, order: 10 },
      );
    },
  };
}
