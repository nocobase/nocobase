import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { ItemResult, RunView } from '../../../shared/runs.js';
import { DataTable } from '../../components/data-table/index.js';
import { useLoad, useUserSyncApi, type RunItemsQuery } from '../../lib/api.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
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
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const api = useUserSyncApi();
  const text = useRunText();
  const query = { result, note, page: 1, pageSize: LISTED };
  const key = JSON.stringify([run.id, query]);
  const list = useLoad(() => api.runItems(run.id, query), key);
  const total = list.data?.meta.total;
  // Everybody was ignored for good, which needs no reminder.
  if (total === 0) return null;
  const more = (total ?? 0) - LISTED;
  return (
    <section className='space-y-3'>
      <div className='space-y-1'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <p className='text-sm text-muted-foreground'>{description}</p>
      </div>
      <DataTable
        data={list.data?.data ?? []}
        getRowId={(item) => item.externalId}
        pagination={false}
        loading={list.loading}
        loadingIdentity={key}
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
            <ItemName item={item} />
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
