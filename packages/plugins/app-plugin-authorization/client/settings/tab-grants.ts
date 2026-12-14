import type { PermissionGrant } from '../authorization-client.js';
import { tabOwnsSurface, type AuthorizationTabTarget } from './extensions.js';

/** The grants of `types`: what a permission tab declaring them edits. */
export function grantsOfTypes(
  grants: readonly PermissionGrant[],
  types: readonly string[] | undefined,
  ownsResource?: (resource: PermissionGrant['resource']) => boolean,
): readonly PermissionGrant[] {
  if (!types?.length) return [];
  return grants.filter(
    (grant) =>
      types.includes(grant.resource.type) &&
      (ownsResource?.(grant.resource) ?? true),
  );
}

/** `grants` with those of `types` replaced by `next`, as a permission tab changes them; the others stay. */
export function withTabGrants(
  grants: readonly PermissionGrant[],
  types: readonly string[] | undefined,
  next: readonly PermissionGrant[],
  ownsResource?: (resource: PermissionGrant['resource']) => boolean,
): readonly PermissionGrant[] {
  if (!types?.length) return grants;
  const owns = (grant: PermissionGrant) =>
    types.includes(grant.resource.type) &&
    (ownsResource?.(grant.resource) ?? true);
  return [
    ...grants.filter((grant) => !owns(grant)),
    ...next.filter((grant) => owns(grant) && grant.actions.length),
  ];
}

/**
 * The tabs that show for `target`: one declaring no targets shows for roles only, and one for API keys must also say
 * which resource types it edits, since a key's tab is part of its permissions.
 */
export function tabsFor<
  TTab extends {
    readonly targets?: readonly AuthorizationTabTarget[];
    readonly resourceTypes?: readonly string[];
  },
>(tabs: readonly TTab[], target: AuthorizationTabTarget): readonly TTab[] {
  return tabs.filter(
    (tab) =>
      (tab.targets ?? ['role']).includes(target) &&
      (target !== 'apiKey' || Boolean(tab.resourceTypes?.length)),
  );
}

/** Whether a resource belongs to a tab. */
export type TabOwnership = (resource: PermissionGrant['resource']) => boolean;

/**
 * What a permission tab owns, for reading its grants, saving them and listing its lapsed ones alike. A unified
 * resource (`type: 'resource'`) belongs to the tab whose `surfaces` match the resource's surface, as `surfaceOf`
 * reports it from the catalog, so a portal tab registered with `surfaces: ['portal:*']` owns the portal's resources
 * and never the application's or the settings' ones of the same type. Any other type belongs to the tab listing it in
 * `resourceTypes`, as before. `ownsResource` narrows both.
 */
export function tabOwnership(
  tab: {
    readonly resourceTypes?: readonly string[];
    readonly surfaces?: readonly string[];
    readonly ownsResource?: TabOwnership;
  },
  surfaceOf: (resourceId: string) => string | undefined,
): TabOwnership {
  const narrowed = (resource: PermissionGrant['resource']) =>
    tab.ownsResource?.(resource) ?? true;
  return (resource) => {
    if (resource.type === 'resource') {
      if (tab.surfaces?.length)
        return (
          tabOwnsSurface(tab.surfaces, surfaceOf(resource.id)) &&
          narrowed(resource)
        );
      // Without surfaces a tab owns unified resources only when it says which, never the whole type.
      return (
        Boolean(tab.resourceTypes?.includes('resource')) &&
        Boolean(tab.ownsResource?.(resource))
      );
    }
    return (
      Boolean(tab.resourceTypes?.includes(resource.type)) && narrowed(resource)
    );
  };
}

/** The grants a tab owns. */
export function ownedGrants(
  grants: readonly PermissionGrant[],
  owns: TabOwnership,
): readonly PermissionGrant[] {
  return grants.filter((grant) => owns(grant.resource));
}

/** `grants` with the ones a tab owns replaced by `next`; every other grant stays. */
export function withOwnedGrants(
  grants: readonly PermissionGrant[],
  owns: TabOwnership,
  next: readonly PermissionGrant[],
): readonly PermissionGrant[] {
  return [
    ...grants.filter((grant) => !owns(grant.resource)),
    ...next.filter((grant) => owns(grant.resource) && grant.actions.length),
  ];
}
