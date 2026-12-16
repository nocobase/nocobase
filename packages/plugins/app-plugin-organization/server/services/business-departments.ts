import { condition } from '@nocobase/app-plugin-authorization/server';
import { ApiError, parseApiInput } from '@nocobase/app-server/router';
import { z } from 'zod';
import {
  compareDepartments,
  type Department,
  type OrganizationIndex,
} from '../../shared/model.js';
import type { DepartmentLabelData } from '../../shared/business.js';
import {
  departmentNamesBody,
  departmentOptionsQuery,
  departmentSourceParams,
  type BusinessDepartments,
  type DepartmentSource,
  type DepartmentAccess,
} from '../business.js';
import type { OrganizationSnapshots } from './snapshots.js';

const selectionSchema = z.strictObject({
  departmentIds: z.array(z.uuid()).max(5000),
  includeDescendants: z.boolean().optional(),
});

function deny(): never {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'DEPARTMENT_ACCESS_DENIED',
    domain: 'organization',
    message: 'This department operation is not allowed.',
  });
}

// Walk a union of subtrees only once, even when all their roots are selected.
function expand(index: OrganizationIndex, ids: readonly string[]): Set<string> {
  const found = new Set(ids);
  for (const id of found) {
    for (const child of index.children.get(id) ?? [])
      if (child.status === 'active') found.add(child.id);
  }
  return found;
}

// The names from the root to this department. Ancestors outside the source still contribute their names, only to tell
// departments with the same name apart: no ID, status or other field of theirs is returned.
function label(index: OrganizationIndex, row: Department): DepartmentLabelData {
  const path = [row.name];
  const seen = new Set([row.id]);
  for (
    let ancestor = row.parentId
      ? index.departments.get(row.parentId)
      : undefined;
    ancestor && !seen.has(ancestor.id);
    ancestor = ancestor.parentId
      ? index.departments.get(ancestor.parentId)
      : undefined
  ) {
    seen.add(ancestor.id);
    path.push(ancestor.name);
  }
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    path: path.reverse(),
  };
}

export function createBusinessDepartments(
  snapshots: OrganizationSnapshots,
): BusinessDepartments {
  const sources = new Map<string, DepartmentSource>();
  return {
    register(source, definition) {
      departmentSourceParams.parse({ source });
      if (sources.has(source))
        throw new Error('Duplicate department source: ' + source);
      sources.set(source, definition);
    },
    async authorize(context, source) {
      const definition = sources.get(source);
      const { principal } = context.identity;
      if (!definition || principal.type !== 'user') deny();
      // A scoped action opens the source. The application binds its row policies to business queries.
      if (!(await context.can(definition.action))) deny();
      const userId = principal.id;

      // Only the raw snapshot is shared. Recompute the caller's grants for every operation.
      const resolve = async (
        recordId?: string,
        requestedIds?: readonly string[],
        connection = snapshots.connection,
      ) => {
        const { index, revision } = await snapshots.get(connection);
        const memberships = new Map(
          index.memberships(userId).map((m) => [m.department.id, m.isMain]),
        );
        const membershipIds = [...memberships.keys()];
        let access: DepartmentAccess;
        if (definition.scenario === 'admin') {
          access = { ids: [...index.departments.keys()] };
        } else if (
          definition.scope === 'memberships' ||
          definition.scope === undefined
        ) {
          if (!definition.scope && definition.scenario !== 'create') deny();
          access = { ids: membershipIds };
        } else if (definition.scope === 'membershipsAndBelow') {
          access = { ids: [...expand(index, membershipIds)] };
        } else {
          access = await definition.scope({
            authorization: context,
            userId,
            membershipIds,
            connection,
            recordId,
            requestedIds,
          });
        }
        const ids = new Set(
          access.ids.filter(
            (id) =>
              index.departments.get(id)?.status === 'active' &&
              (definition.scenario !== 'create' || memberships.has(id)),
          ),
        );
        return { index, revision, memberships, ids, labelIds: access.labelIds };
      };

      return {
        async options(input = {}) {
          const {
            q,
            recordId,
            page = 1,
            pageSize = 20,
          } = parseApiInput(departmentOptionsQuery, input);
          const { index, revision, memberships, ids } = await resolve(recordId);
          const search = q?.toLowerCase();
          const matches = [...ids]
            .map((id) => index.departments.get(id)!)
            .filter((row) => !search || row.name.toLowerCase().includes(search))
            .sort(compareDepartments);
          const data = matches
            .slice((page - 1) * pageSize, page * pageSize)
            .map((row) => ({
              ...label(index, row),
              status: 'active' as const,
              parentId:
                row.parentId && ids.has(row.parentId) ? row.parentId : null,
              isMember: memberships.has(row.id),
              isMain: memberships.get(row.id) ?? false,
            }));
          return {
            data,
            meta: { revision, total: matches.length, page, pageSize },
          };
        },
        async names(input) {
          const query = parseApiInput(departmentNamesBody, input);
          const requested = [...new Set(query.ids)];
          const { index, revision, ids, labelIds } = await resolve(
            query.recordId,
            requested,
          );
          const named = new Set([...ids, ...(labelIds ?? [])]);
          const data = requested.flatMap((id) => {
            const row = named.has(id) && index.departments.get(id);
            return row
              ? [{ ...label(index, row), selectable: ids.has(id) }]
              : [];
          });
          return { data, meta: { revision, total: data.length } };
        },
        async filter(selection, other) {
          if (definition.scenario !== 'filter') deny();
          if (selection === undefined) return other;
          const { departmentIds, includeDescendants } = parseApiInput(
            selectionSchema,
            selection,
          );
          const { index, ids } = await resolve();
          // Reject the entire selection on an unknown or unauthorized root, even in a mixed batch.
          const selected = departmentIds.every((id) => ids.has(id))
            ? departmentIds
            : [];
          const matches = includeDescendants
            ? [...expand(index, selected)].filter((id) => ids.has(id))
            : [...new Set(selected)];
          const node = condition('departmentId', '$in', matches);
          return other
            ? { kind: 'group', logic: 'and', items: [other, node] }
            : node;
        },
        async requireSelection(connection, departmentId, recordId) {
          if (definition.scenario === 'filter') deny();
          const { ids, memberships } = await resolve(
            recordId,
            undefined,
            connection,
          );
          const selected =
            departmentId === undefined && definition.scenario === 'create'
              ? [...memberships].find(([, main]) => main)?.[0]
              : departmentId;
          if (!selected || !ids.has(selected)) deny();
          return selected;
        },
      };
    },
  };
}
