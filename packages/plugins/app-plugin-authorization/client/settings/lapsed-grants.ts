import type {
  AuthorizationOptionsResponse,
  LocalizedText,
  PermissionGrant,
} from '../authorization-client.js';
import { permissionRowId } from './permissions-model.js';

/** A stored action the catalog no longer declares. */
export interface LapsedGrant {
  /** `type:id/action`, stable across loads. */
  readonly id: string;
  /** The action's name: the catalog has no title for it any more. */
  readonly label: string;
  /** The title of the object it belonged to, or its id when that is gone too. */
  readonly object: LocalizedText;
  /** The single action as a grant, for a tab that owns its type. */
  readonly grant: PermissionGrant;
  /** An extension tab edits its type, so the tab lists it rather than Business operations. */
  readonly tabOwned: boolean;
}

const lapsedId = (
  resource: PermissionGrant['resource'],
  action: string,
): string => `${resource.type}:${resource.id}/${action}`;

/**
 * The stored actions nothing declares any more: an action a registered resource no longer has, or any action of a
 * unified or composite resource that is gone. Other types are kept as they are, since their catalog may simply not be
 * listed here.
 */
export function lapsedGrants(
  grants: readonly PermissionGrant[],
  source: Pick<AuthorizationOptionsResponse, 'sections'>,
  ownedByTab: (resource: PermissionGrant['resource']) => boolean,
): readonly LapsedGrant[] {
  const aliases = new Set<string>();
  const catalog = new Map<
    string,
    { readonly title: LocalizedText; readonly actions: ReadonlySet<string> }
  >();
  for (const section of source.sections)
    for (const sub of section.subsections) {
      for (const resource of sub.resources) {
        for (const action of resource.actions)
          for (const alias of action.aliases ?? [])
            aliases.add(permissionRowId(alias.resource, alias.action));
        catalog.set(`${resource.type}:${resource.id}`, {
          title: resource.title,
          actions: new Set(resource.actions.map((action) => action.name)),
        });
      }
    }
  const lapsed: LapsedGrant[] = [];
  for (const grant of grants) {
    const known = catalog.get(`${grant.resource.type}:${grant.resource.id}`);
    const unified =
      grant.resource.type === 'resource' || grant.resource.type === 'composite';
    if (!known && !unified) continue;
    for (const entry of grant.actions) {
      if (
        known?.actions.has(entry.action) ||
        aliases.has(permissionRowId(grant.resource, entry.action))
      )
        continue;
      lapsed.push({
        id: lapsedId(grant.resource, entry.action),
        label: entry.action,
        object: known?.title ?? grant.resource.id,
        grant: { resource: grant.resource, actions: [entry] },
        tabOwned: ownedByTab(grant.resource),
      });
    }
  }
  return lapsed;
}

/** `grants` without the lapsed actions the person removed. */
export function withoutLapsed(
  grants: readonly PermissionGrant[],
  removed: ReadonlySet<string>,
): readonly PermissionGrant[] {
  return grants.flatMap((grant) => {
    const actions = grant.actions.filter(
      (entry) => !removed.has(lapsedId(grant.resource, entry.action)),
    );
    if (actions.length === grant.actions.length) return [grant];
    return actions.length ? [{ ...grant, actions }] : [];
  });
}
