import { useDepartmentApi, useLoad, type Loaded } from './api.js';

const PAGE_SIZE = 50;

/**
 * The people with a current assignment in one department (not below it), read page by page, so the add-members
 * drawer can mark who is already there whatever the people picker is browsing.
 */
export function useDepartmentMemberIds(
  departmentId: string | null,
): Loaded<ReadonlySet<string>> {
  const api = useDepartmentApi();
  return useLoad(
    async () => {
      const ids = new Set<string>();
      for (let page = 1; ; page += 1) {
        const result = await api.members({
          departmentId: departmentId!,
          includeDescendants: false,
          page,
          pageSize: PAGE_SIZE,
        });
        for (const row of result.data) ids.add(row.user.id);
        if (result.data.length === 0 || page * PAGE_SIZE >= result.meta.total)
          return ids;
      }
    },
    `department-members#${departmentId}`,
    { enabled: !!departmentId },
  );
}
