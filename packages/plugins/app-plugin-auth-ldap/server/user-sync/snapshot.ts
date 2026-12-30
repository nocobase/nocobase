/** What a sync gets from the contents of a directory. */
import type {
  UserSyncIssue,
  UserSyncSnapshot,
} from '@nocobase/app-plugin-user-sync/server';

import type { DirectoryContents, DirectoryUnit } from '../directory/client.js';
import {
  dnAncestors,
  dnDepth,
  dnKey,
  leadingRdnValue,
  parseDn,
} from '../directory/dn.js';

/** An organizational unit without an external ID: nothing could tell its department from a new one next time. */
export class UnitWithoutIdError extends Error {}

/**
 * Where an entry belongs: the external ID of its department, `null` for none, or `undefined` when a unit above it was
 * not read, so that nobody can tell.
 */
type Place = string | null | undefined;

/**
 * The users and departments below `baseDn`. A department is an organizational unit; its parent, and the department of a
 * user, is the nearest one above. The start DN itself is no department, and other containers are passed over.
 */
export function directorySnapshot(
  contents: DirectoryContents,
  scope: {
    readonly baseDn: string;
    readonly users: boolean;
    readonly departments: boolean;
  },
): UserSyncSnapshot {
  const depth = dnDepth(scope.baseDn) ?? 0;
  const baseKey = dnKey(scope.baseDn);
  const issues = new Map<string, UserSyncIssue>();
  const report = (item: string, code: UserSyncIssue['code']): void => {
    issues.set(`${code} ${item}`, { item, code });
  };

  const units = new Map<string, DirectoryUnit>();
  if (scope.departments)
    for (const unit of contents.units) {
      const key = dnKey(unit.dn);
      if (key === undefined) report(unit.dn, 'UNREADABLE');
      else if (key !== baseKey) units.set(key, unit);
    }
  const places = new Map<string, Place>();
  /** The department of the entry `dn` names. */
  const placeOf = (dn: string): Place => {
    const above = dnAncestors(dn, depth);
    if (!above) {
      report(dn, 'UNREADABLE');
      return undefined;
    }
    const nearest = above.find(({ key, unit }) => unit || units.has(key));
    if (!nearest) return null;
    if (places.has(nearest.key)) return places.get(nearest.key);
    const unit = units.get(nearest.key);
    let place: Place;
    if (!unit) report(nearest.dn, 'UNREADABLE');
    // A department without a known place is not synced, and neither is who belongs to it.
    else if (placeOf(unit.dn) !== undefined) place = idOf(unit);
    places.set(nearest.key, place);
    return place;
  };

  const departments = [...units.values()].flatMap((unit) => {
    const parentId = placeOf(unit.dn);
    return parentId === undefined
      ? []
      : [
          {
            id: idOf(unit),
            name: leadingRdnValue(unit.dn) ?? '',
            parentId,
            path: unit.dn,
          },
        ];
  });
  const users = contents.users.flatMap(
    ({ dn, id, username, email, name, disabled }) => {
      if (id === undefined) {
        report(dn, 'MISSING_ID');
        return [];
      }
      const place = scope.departments ? placeOf(dn) : undefined;
      return [
        {
          id,
          ...(username === undefined ? {} : { username }),
          ...(email === undefined ? {} : { email }),
          ...(name === undefined ? {} : { name }),
          disabled,
          ...(place === undefined
            ? {}
            : place === null
              ? { departments: [] }
              : { departments: [{ id: place }], primaryDepartmentId: place }),
          path: dn,
        },
      ];
    },
  );
  for (const reference of contents.references) {
    const part = referredPart(reference);
    if (part !== undefined) report(part, 'UNREADABLE');
  }
  return {
    ...(scope.users ? { users } : {}),
    ...(scope.departments ? { departments } : {}),
    issues: [...issues.values()],
  };
}

function idOf(unit: DirectoryUnit): string {
  if (unit.id === undefined) throw new UnitWithoutIdError();
  return unit.id;
}

/** Partitions every Active Directory forest has, which hold no people: `DC=DomainDnsZones` and the like. */
const SYSTEM_PARTITIONS = new Set([
  'dc=domaindnszones',
  'dc=forestdnszones',
  'cn=configuration',
]);

/** The part of the directory a reference such as `ldap://child.example.com/DC=child,DC=example,DC=com` leaves out. */
function referredPart(reference: string): string | undefined {
  const [, path] = /^ldaps?:\/\/[^/]*\/?([^?]*)/iu.exec(reference) ?? [];
  let dn: string | undefined = path;
  try {
    dn &&= decodeURIComponent(dn);
  } catch {
    // Shown as the server wrote it.
  }
  // Without a DN only the server is known.
  if (!dn) return reference;
  const first = parseDn(dn)?.[0]?.[0];
  return first &&
    SYSTEM_PARTITIONS.has(`${first.type}=${first.value.toLowerCase()}`)
    ? undefined
    : dn;
}
