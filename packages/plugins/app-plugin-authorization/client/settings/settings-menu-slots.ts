/**
 * Where each System settings resource sits in the application's settings menu, so an editor that lists settings
 * permissions by resource, such as an agent's, can list them in the role editor's order and under the same parents.
 */
import { useClientApplication } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';

import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationOptionsResponse,
  LocalizedText,
} from '../authorization-client.js';
import { authorizationSettingsToken } from '../tokens.js';
import { useSettingsData } from './hooks.js';
import type { PermissionWorkspace } from './permissions-model.js';
import { permissionWorkspace } from './permission-workspace.js';

/** One row of the role editor's System settings list: a settings page and the resources it sets. */
export interface PermissionSettingsMenuSlot {
  readonly id: string;
  readonly label: string;
  /** The submenus and module above the page, outermost first, as the role editor shows them. */
  readonly parentPath?: readonly string[];
  /** The ids of the `resource` resources whose actions the row sets. */
  readonly resources: readonly string[];
}

/** The settings pages of a workspace, in its order, with the resources each sets; capabilities with no page are left out. */
export function settingsMenuSlots(
  workspace: Pick<PermissionWorkspace, 'settings' | 'bindings'>,
): PermissionSettingsMenuSlot[] {
  return workspace.settings
    .filter((page) => !page.standalone)
    .map((page) => ({
      id: page.id,
      label: page.label,
      ...(page.parentPath?.length ? { parentPath: page.parentPath } : {}),
      resources: [
        ...new Set(
          page.objects.flatMap((object) =>
            object.actions.flatMap((action) => {
              const resource = workspace.bindings.get(action.id)?.resource;
              return resource?.type === 'resource' ? [resource.id] : [];
            }),
          ),
        ),
      ],
    }));
}

/**
 * The role editor's System settings rows for the signed-in person, read from what they may grant. Undefined while it
 * loads, and when the application has no Roles and permissions settings to read the menu from.
 */
export function useSettingsMenuSlots():
  readonly PermissionSettingsMenuSlot[] | undefined {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  const app = useClientApplication();
  const settings = app.services.has(authorizationSettingsToken)
    ? app.services.resolve(authorizationSettingsToken)
    : undefined;
  const options = useSettingsData<{ data: AuthorizationOptionsResponse }>(
    'authorization/permissionSets/grantableOptions',
    { active: Boolean(settings) },
  );
  return useMemo(() => {
    if (!settings || !options.data) return undefined;
    const text = (item: LocalizedText): string =>
      typeof item === 'string'
        ? item
        : t(item.key, {
            ns: item.ns,
            defaultValue: item.defaultValue ?? item.key,
          });
    return settingsMenuSlots(
      permissionWorkspace(
        options.data.data,
        settings.pageCatalog(app.runtime.routes),
        settings.pageTitles,
        { text, t: (key, values) => t(key, values), language: i18n.language },
        settings.workspace,
        'apiKey',
      ),
    );
  }, [settings, options.data, app, t, i18n.language]);
}
