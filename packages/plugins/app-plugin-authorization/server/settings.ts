import { isDeepStrictEqual } from 'node:util';
import {
  ResourceItems,
  type AuthorizationPlugin,
  type ResourceRegistry,
  type AuthorizationTitle,
  type PermissionGrant,
} from '@nocobase/authorization/core';

/** One administration surface and the actions it exposes. */
export interface SettingsItemDefinition {
  readonly id: string;
  readonly title: AuthorizationTitle;
  readonly actions: readonly {
    readonly name: string;
    readonly title?: AuthorizationTitle;
    /** Why no credential such as an API key may hold this action: only a person may take it. */
    readonly humanOnly?: AuthorizationTitle;
    /** Turned on only after a confirmation. */
    readonly risk?: 'sensitive' | 'high';
  }[];
}

/** `authz.settings`. */
export interface SettingsApi {
  /** @deprecated Use `authz.resources.define` with `surface: 'settings'`. */
  add(item: SettingsItemDefinition): void;
  /** A grant of registered actions on a registered item. */
  grant(id: string, actions: readonly string[]): PermissionGrant;
}

export interface SettingsAuthorizationApi {
  settings: SettingsApi;
}

export type SettingsPlugin = AuthorizationPlugin<SettingsAuthorizationApi>;

class SettingsService implements SettingsApi {
  resources?: ResourceRegistry;
  readonly items: ResourceItems = new ResourceItems();
  private readonly definitions = new Map<string, SettingsItemDefinition>();

  add(item: SettingsItemDefinition): void {
    const existing = this.definitions.get(item.id);
    if (existing) {
      if (isDeepStrictEqual(existing, structuredClone({ ...item }))) return;
      throw new Error(`Settings item already registered: ${item.id}`);
    }
    this.definitions.set(item.id, structuredClone({ ...item }));
    this.items.add({
      id: item.id,
      title: item.title,
      actions: item.actions,
    });
  }

  grant(id: string, actions: readonly string[]): PermissionGrant {
    const item = this.items.get(id);
    if (!item) {
      // Existing application seeds can still grant actions of a migrated settings item.
      const mapped = actions.map((action) =>
        this.resources?.normalize({
          resource: { type: 'settings', id },
          action,
        }),
      );
      const resource = mapped[0]?.resource;
      if (
        resource?.type !== 'resource' ||
        mapped.some(
          (check) =>
            check?.resource.type !== 'resource' ||
            check.resource.id !== resource.id,
        )
      )
        throw new TypeError('Unknown settings item: ' + id);
      return {
        resource,
        actions: mapped.map((check) => ({ action: check!.action })),
      };
    }
    for (const action of actions)
      if (!item.actions.some((entry) => entry.name === action))
        throw new TypeError(`Settings item ${id} has no action ${action}`);
    return {
      resource: { type: 'settings', id },
      actions: actions.map((action) => ({ action })),
    };
  }
}

/**
 * Registers the `settings` catalog type and `authz.settings`. Where an item is
 * listed is `authz.ui.place`'s concern.
 */
export function settingsPlugin(): SettingsPlugin {
  const service = new SettingsService();
  return {
    id: 'settings',
    authorizationApi: { settings: service },
    setup(authz): void {
      service.resources = authz.resources;
      authz.resourceTypes.add({
        type: 'settings',
        items: service.items,
      });
    },
  };
}
