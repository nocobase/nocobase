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

/** A settings resource an editor lists by its own catalog, such as an agent's, with the pages that use it. */
export interface SettingsMenuResource {
  readonly id: string;
  readonly actions: readonly string[];
  /** The ids of the pages the resource is used on, as its definition declares with `usedOn`. */
  readonly pages?: readonly string[];
}

/**
 * The resources an editor lists as a catalog the role editor's workspace places, so their rows follow the application's
 * settings menu whatever the signed-in person may grant.
 */
export function settingsMenuCatalog(
  resources: readonly SettingsMenuResource[],
): AuthorizationOptionsResponse {
  return {
    sections: [
      {
        name: 'settings',
        title: 'settings',
        order: 0,
        subsections: [
          {
            name: 'settings',
            title: 'settings',
            resources: resources.map((resource) => ({
              type: 'resource',
              id: resource.id,
              title: resource.id,
              surface: 'settings',
              ...(resource.pages?.length ? { pageLinks: resource.pages } : {}),
              actions: resource.actions.map((name) => ({ name, title: name })),
            })),
          },
        ],
      },
    ],
    subjectTypes: [],
    recordAccess: [],
    collections: [],
  };
}

/**
 * The role editor's System settings rows that set these resources, read from the application's routes and settings
 * menu alone. Undefined when the application has no Roles and permissions settings to read the menu from.
 */
export function useSettingsMenuSlots(
  resources: readonly SettingsMenuResource[],
): readonly PermissionSettingsMenuSlot[] | undefined {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  const app = useClientApplication();
  const settings = app.services.has(authorizationSettingsToken)
    ? app.services.resolve(authorizationSettingsToken)
    : undefined;
  return useMemo(() => {
    if (!settings) return undefined;
    const text = (item: LocalizedText): string =>
      typeof item === 'string'
        ? item
        : t(item.key, {
            ns: item.ns,
            defaultValue: item.defaultValue ?? item.key,
          });
    return settingsMenuSlots(
      permissionWorkspace(
        settingsMenuCatalog(resources),
        settings.pageCatalog(app.runtime.routes),
        settings.pageTitles,
        { text, t: (key, values) => t(key, values), language: i18n.language },
        settings.workspace,
        'apiKey',
      ),
    );
  }, [settings, resources, app, t, i18n.language]);
}
