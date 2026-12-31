/**
 * Names of people by ID, for the pages and the picker stand-in that only receive IDs from the people picker
 * (`onChange(value: string[])`, the shared component's signature). Names the pages already know are remembered;
 * unknown IDs are read once through the member list's `userId` filter and cached for the session.
 */
import type { DepartmentApi } from './api.js';
import {
  createNameStores,
  useNames,
  type Named,
  type NameStore,
} from './name-store.js';

/** The people the pages of the current directory know, such as a department's heads or the people a list showed. */
export const usePersonNameStore: () => NameStore = createNameStores();

async function read(api: DepartmentApi, id: string) {
  // 10 is the smallest page size the member list accepts.
  const page = await api.members({ userId: id, page: 1, pageSize: 10 });
  return page.data[0]?.user;
}

/** The names and usernames of `ids`, filled in as they are read; an ID shows until its name arrives. */
export function usePersonNames(
  ids: readonly string[],
): Readonly<Record<string, Named>> {
  return useNames(usePersonNameStore(), ids, read);
}

/** What tells a person apart in the text of a page. */
export type PersonText = Pick<Named, 'name' | 'username'>;

/** A person's name with their username, for the accessible names of their controls. */
export function personText({ name, username }: PersonText): string {
  return username ? `${name} (${username})` : name;
}
