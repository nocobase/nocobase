import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  LocalizedText,
  PermissionSetAssignment,
} from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';

/** The surface whose subject directory the members tab reads. */
export const SURFACE = 'permissionSets';

export interface RoleMemberType {
  readonly type: string;
  readonly title: LocalizedText;
  /** Only a type with a directory can be listed and added here. */
  readonly directory: boolean;
}

export interface Member {
  readonly assignment: PermissionSetAssignment;
  readonly title: string;
  readonly description?: string;
}

export const subjectKey = (subject: { type: string; id: string }): string =>
  `${subject.type}:${subject.id}`;

/** A role's members as the role page keeps them: the latest list, with the titles read so far. */
export interface RoleMembersState {
  /** The members, once the first read has answered; undefined before it. */
  readonly members: readonly Member[] | undefined;
  /** How many members hold the role, from the same list; undefined before the first read. */
  readonly count: number | undefined;
  readonly error: unknown;
  /** Reads the list again. Only the latest read is applied, so an earlier answer never replaces a newer one. */
  readonly reload: () => void;
  /** Shows a member added a moment ago at once, before the read that confirms it. */
  readonly added: (member: Member) => void;
  /** Hides a member removed a moment ago at once, before the read that confirms it. */
  readonly removed: (assignmentId: string) => void;
  /** Asks for the members' titles; the list shows them from then on. */
  readonly showTitles: () => void;
}

/**
 * The members of a role, kept by the page that stays mounted while the person switches between Permissions and
 * Members. Adding or removing a member updates the list at once and reads it again, and that read still lands when
 * Members was left in the meantime, so the list and its count never fall back to what they were before the change.
 */
export function useRoleMembers({
  permissionSet,
  types,
  text,
}: {
  /** Undefined while the role is not saved: there is nothing to read. */
  readonly permissionSet: string | undefined;
  readonly types: readonly RoleMemberType[];
  readonly text: (value: LocalizedText | undefined) => string;
}): RoleMembersState {
  const authz = useAuthorizationClient();
  const [assignments, setAssignments] =
    useState<readonly PermissionSetAssignment[]>();
  const [titles, setTitles] = useState<
    ReadonlyMap<string, { title: string; description?: string } | null>
  >(() => new Map());
  const [wantTitles, setWantTitles] = useState(false);
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  // The latest read: an answer to an earlier one is dropped.
  const readRef = useRef(0);

  useEffect(() => {
    if (!permissionSet) return;
    let active = true;
    const read = ++readRef.current;
    authz.listAssignments(permissionSet).then(
      (list) => {
        if (!active || read !== readRef.current) return;
        setError(undefined);
        setAssignments(list);
      },
      (next: unknown) => {
        if (active && read === readRef.current) setError(next);
      },
    );
    return () => {
      active = false;
    };
  }, [authz, permissionSet, attempt]);

  // Titles are read once each, when the list is shown; a member added here already brings its own.
  useEffect(() => {
    if (!wantTitles || !assignments) return;
    const missing = new Map<string, string[]>();
    for (const assignment of assignments) {
      const key = subjectKey(assignment.subject);
      if (titles.has(key)) continue;
      const ids = missing.get(assignment.subject.type) ?? [];
      ids.push(assignment.subject.id);
      missing.set(assignment.subject.type, ids);
    }
    if (!missing.size) return;
    let active = true;
    void (async () => {
      const found = new Map<
        string,
        { title: string; description?: string } | null
      >();
      await Promise.all(
        [...missing].map(async ([type, ids]) => {
          // A title that cannot be resolved falls back to the subject's id, so the member stays removable.
          for (const id of ids) found.set(subjectKey({ type, id }), null);
          if (!types.some((item) => item.type === type && item.directory))
            return;
          for (let start = 0; start < ids.length; start += 100) {
            const options = await authz
              .resolveSubjects(SURFACE, type, ids.slice(start, start + 100))
              .catch(() => []);
            for (const option of options)
              found.set(subjectKey({ type, id: option.id }), {
                title: text(option.title),
                ...(option.description === undefined
                  ? {}
                  : { description: text(option.description) }),
              });
          }
        }),
      );
      if (active)
        setTitles((current) => {
          const next = new Map(current);
          for (const [key, value] of found)
            if (!next.get(key)) next.set(key, value);
          return next;
        });
    })();
    return () => {
      active = false;
    };
  }, [authz, wantTitles, assignments, titles, types, text]);

  // Until the first titles arrive the list shows as loading; after that a member whose title is still being read shows
  // its id for a moment rather than hiding the list.
  const firstTitles =
    wantTitles &&
    Boolean(assignments?.length) &&
    !assignments!.some((assignment) =>
      titles.has(subjectKey(assignment.subject)),
    );
  const members = useMemo(
    () =>
      assignments && !firstTitles
        ? assignments.map((assignment) => member(assignment, titles))
        : undefined,
    [assignments, titles, firstTitles],
  );
  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  const added = useCallback(
    (next: Member) => {
      setTitles((current) =>
        new Map(current).set(subjectKey(next.assignment.subject), {
          title: next.title,
          ...(next.description === undefined
            ? {}
            : { description: next.description }),
        }),
      );
      setAssignments((current) =>
        current && !current.some((item) => item.id === next.assignment.id)
          ? [...current, next.assignment]
          : current,
      );
      reload();
    },
    [reload],
  );
  const removed = useCallback(
    (assignmentId: string) => {
      setAssignments((current) =>
        current?.filter((item) => item.id !== assignmentId),
      );
      reload();
    },
    [reload],
  );
  const showTitles = useCallback(() => setWantTitles(true), []);
  return {
    members,
    count: assignments?.length,
    error,
    reload,
    added,
    removed,
    showTitles,
  };
}

function member(
  assignment: PermissionSetAssignment,
  titles: ReadonlyMap<string, { title: string; description?: string } | null>,
): Member {
  const found = titles.get(subjectKey(assignment.subject));
  return {
    assignment,
    title: found?.title ?? assignment.subject.id,
    ...(found?.description === undefined
      ? {}
      : { description: found.description }),
  };
}
