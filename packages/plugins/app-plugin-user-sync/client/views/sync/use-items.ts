import type { ItemKind, RunItem, RunView } from '../../../shared/runs.js';
import {
  useLoad,
  useUserSyncApi,
  type Loaded,
  type RunItemsQuery,
} from '../../lib/api.js';
import { wasInterrupted } from '../runs/run-text.js';

/** How many items of a kind the page lists; the record has them all. */
export const LISTED = 10;

interface Listed {
  readonly items: readonly RunItem[];
  readonly total: number;
}

export type ItemsLoaded = Loaded<Listed> & { readonly key: string };

/** The first items of a kind, departments before users. */
export function useItems(
  run: RunView | undefined,
  query: Pick<RunItemsQuery, 'result' | 'note'>,
  kinds: readonly ItemKind[] = ['department', 'user'],
  enabled = true,
): ItemsLoaded {
  const api = useUserSyncApi();
  const id = run?.id ?? '';
  const key = JSON.stringify([id, query]);
  const read = kinds.filter((kind) =>
    kind === 'department' ? run?.syncDepartments : run?.syncUsers,
  );
  const list = useLoad(
    async (): Promise<Listed> => {
      const pages = await Promise.all(
        read.map((kind) =>
          api.runItems(id, { ...query, kind, page: 1, pageSize: LISTED }),
        ),
      );
      return {
        items: pages.flatMap(({ data }) => data).slice(0, LISTED),
        total: pages.reduce((sum, { meta }) => sum + meta.total, 0),
      };
    },
    key,
    enabled,
  );
  return { ...list, key };
}

/** What was ignored this time. The counts do not tell it from what is always ignored. */
export function useIgnoredOnce(run: RunView | undefined): ItemsLoaded {
  return useItems(
    run,
    { result: 'ignore', note: 'IGNORED_ONCE' },
    undefined,
    run?.status === 'finished' &&
      !wasInterrupted(run) &&
      run.counts.ignored > 0,
  );
}
