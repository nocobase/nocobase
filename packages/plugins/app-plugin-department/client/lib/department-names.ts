/**
 * Names of departments by ID, for the department picker stand-in, which receives only IDs (the shared
 * `DepartmentSelect` signature). The pages remember the tree they loaded; an unknown ID is read once.
 */
import type { DepartmentApi } from './api.js';
import {
  createNameStores,
  useNames,
  type Named,
  type NameStore,
} from './name-store.js';

/** The departments the pages of the current directory know. */
export const useDepartmentNameStore: () => NameStore = createNameStores();

const read = (api: DepartmentApi, id: string) => api.department(id);

/** The names of `ids`, filled in as they are read; an ID shows until its name arrives. */
export function useDepartmentNames(
  ids: readonly string[],
): Readonly<Record<string, Named>> {
  return useNames(useDepartmentNameStore(), ids, read);
}
