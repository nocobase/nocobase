import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type {
  ItemKind,
  ItemResult,
  RunItem,
  RunView,
} from '../../../shared/runs.js';
import { DataTable } from '../../components/data-table/index.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import {
  useLoad,
  useUserSyncApi,
  type Loaded,
  type RunItemsQuery,
} from '../../lib/api.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { OutcomeBadge } from '../runs/badges.js';
import { PartialRead } from '../runs/partial-read.js';
import { ItemName, ItemNotes } from '../runs/run-items.js';
import { OUTCOMES, useRunText } from '../runs/run-text.js';

/** How many items of a kind the page lists; the record has them all. */
const LISTED = 10;

export function DoneContent({ run }: { readonly run: RunView }): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const { counts } = run;
  const listed = OUTCOMES.filter(
    ([result, key]) =>
      counts[key] > 0 || ['create', 'link', 'update'].includes(result),
  );
  const empty = OUTCOMES.every(([, key]) => counts[key] === 0);
  return (
    <div className='space-y-6'>
      <PartialRead run={run} />
      <DepartmentsNotWritten run={run} />
      {empty ? null : (
        <dl className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none'>
          {listed.map(([result, key]) => (
            <div
              key={key}
              className='space-y-1 rounded-lg border bg-muted/30 px-3 py-2.5'
            >
              <dt className='text-xs text-muted-foreground'>
                {t(`outcome.${result}`)}
              </dt>
              <dd className='text-xl font-semibold tabular-nums'>
                {text.number(counts[key])}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {counts.errors ? (
        <Section
          run={run}
          result='error'
          title={t('outcome.error')}
          description={t('done.errorsHint')}
        />
      ) : null}
      {counts.ignored ? (
        <Section
          run={run}
          result='ignore'
          note='IGNORED_ONCE'
          title={t('action.ignoreOnce')}
          description={t('done.ignoredHint')}
        />
      ) : null}
      {counts.reminders ? (
        <Section
          run={run}
          result='reminder'
          title={t('outcome.reminder')}
          description={t('done.remindersHint')}
        />
      ) : null}
    </div>
  );
}

/** Accounts that were written without their departments, because the departments failed as a whole. */
export function DepartmentsNotWritten({
  run,
}: {
  readonly run: RunView;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const list = useItems(run, { note: 'MEMBERSHIP_NOT_WRITTEN' }, ['user']);
  const total = list.data?.total;
  if (!run.syncDepartments || !total) return null;
  return (
    <>
      <Alert>
        <TriangleAlertIcon className='text-(--status-warning)!' />
        <AlertDescription>
          {t('done.departmentsNotWrittenHint', {
            count: total,
            value: text.number(total),
          })}
        </AlertDescription>
      </Alert>
      <ItemList title={t('done.departmentsNotWritten')} list={list} outcomes />
    </>
  );
}

interface Listed {
  readonly items: readonly RunItem[];
  readonly total: number;
}

/** The first items of a kind, departments before users. */
function useItems(
  { id, syncDepartments, syncUsers }: RunView,
  query: Pick<RunItemsQuery, 'result' | 'note'>,
  kinds: readonly ItemKind[] = ['department', 'user'],
): Loaded<Listed> & { readonly key: string } {
  const api = useUserSyncApi();
  const key = JSON.stringify([id, query]);
  const read = kinds.filter((kind) =>
    kind === 'department' ? syncDepartments : syncUsers,
  );
  const list = useLoad(async (): Promise<Listed> => {
    const pages = await Promise.all(
      read.map((kind) =>
        api.runItems(id, { ...query, kind, page: 1, pageSize: LISTED }),
      ),
    );
    return {
      items: pages.flatMap(({ data }) => data).slice(0, LISTED),
      total: pages.reduce((sum, { meta }) => sum + meta.total, 0),
    };
  }, key);
  return { ...list, key };
}

function Section({
  run,
  result,
  note,
  title,
  description,
}: {
  readonly run: RunView;
  readonly result: ItemResult;
  readonly note?: RunItemsQuery['note'];
  readonly title: string;
  readonly description: string;
}): ReactElement {
  const list = useItems(run, { result, note });
  return <ItemList title={title} description={description} list={list} />;
}

const outcomeOf = ({ result }: RunItem): ReactElement | null =>
  result ? <OutcomeBadge outcome={result} /> : null;

function ItemList({
  title,
  description,
  list,
  outcomes = false,
}: {
  readonly title: string;
  readonly description?: string;
  readonly list: ReturnType<typeof useItems>;
  /** Whether the items differ in what happened to them. */
  readonly outcomes?: boolean;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const total = list.data?.total;
  // Everything was ignored for good, which needs no reminder.
  if (total === 0) return null;
  const more = (total ?? 0) - LISTED;
  return (
    <section className='space-y-3'>
      <div className='space-y-1'>
        <h3 className='text-sm font-medium'>{title}</h3>
        {description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      <DataTable
        data={list.data?.items ?? []}
        getRowId={(item) => `${item.kind}:${item.externalId}`}
        pagination={false}
        loading={list.loading}
        loadingIdentity={list.key}
        listState={
          list.data
            ? 'ready'
            : list.error && !list.loading
              ? 'failed'
              : 'loading'
        }
        placeholder={{ density: 'inline' }}
        onRetry={list.reload}
        columns={[
          {
            id: 'name',
            header: t('item.name'),
            cell: ({ row }) => (
              <div className='min-w-40'>
                <ItemName item={row.original} />
              </div>
            ),
          },
          ...(outcomes
            ? [
                {
                  id: 'outcome',
                  header: t('item.outcome'),
                  cell: ({ row }: { row: { original: RunItem } }) =>
                    outcomeOf(row.original),
                },
              ]
            : []),
          {
            id: 'notes',
            header: t('item.notes'),
            cell: ({ row }) => (
              <div className='min-w-56'>
                <ItemNotes item={row.original} />
              </div>
            ),
          },
        ]}
        renderCard={({ original: item }) => (
          <article className='space-y-2 rounded-lg border p-4 text-sm'>
            <div className='flex items-start justify-between gap-3'>
              <ItemName item={item} />
              {outcomes ? outcomeOf(item) : null}
            </div>
            <ItemNotes item={item} />
          </article>
        )}
      />
      {more > 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('done.more', { count: more, value: text.number(more) })}
        </p>
      ) : null}
    </section>
  );
}
