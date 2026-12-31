import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type { ItemResult, RunItem, RunView } from '../../../shared/runs.js';
import { DataTable } from '../../components/data-table/index.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { OutcomeBadge } from '../runs/badges.js';
import { PartialRead } from '../runs/partial-read.js';
import { ItemName, ItemNotes } from '../runs/run-items.js';
import { OUTCOMES, useRunText } from '../runs/run-text.js';
import { LISTED, useItems, type ItemsLoaded } from './use-items.js';

export function DoneContent({
  run,
  ignoredOnce,
}: {
  readonly run: RunView;
  readonly ignoredOnce: ItemsLoaded;
}): ReactElement {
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
      {/* Hidden while it loads: what was ignored may all be ignored for good. */}
      {ignoredOnce.data?.total || ignoredOnce.error ? (
        <ItemList
          title={t('action.ignoreOnce')}
          description={t('done.ignoredHint')}
          list={ignoredOnce}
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

function Section({
  run,
  result,
  title,
  description,
}: {
  readonly run: RunView;
  readonly result: ItemResult;
  readonly title: string;
  readonly description: string;
}): ReactElement {
  const list = useItems(run, { result });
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
  readonly list: ItemsLoaded;
  /** Whether the items differ in what happened to them. */
  readonly outcomes?: boolean;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const total = list.data?.total;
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
