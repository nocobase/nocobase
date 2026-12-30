import { useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon, InfoIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router';

import type { RunView } from '../../../shared/runs.js';
import { Loading } from '../../components/loading.js';
import { RouteDrawer } from '../../components/route-drawer.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { withoutEmbeddedTable } from '../../hooks/use-embedded-table-url.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import { describeError } from '../../lib/errors.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { ResultBadge } from '../runs/badges.js';
import { DepartmentItems } from '../runs/department-items.js';
import { PartialRead } from '../runs/partial-read.js';
import { RunItems } from '../runs/run-items.js';
import { useRunText, wasInterrupted, wroteNothing } from '../runs/run-text.js';
import { RecordOutcome, RecordSource } from './index.js';

const DRAWER = 'sm:max-w-3xl';

/** What one sync read and wrote, user by user. */
export function RecordDetails(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { runId = '' } = useParams();
  const api = useUserSyncApi();
  const text = useRunText();
  const record = useLoad(() => api.run(runId), runId);
  const [params] = useSearchParams();
  // The next record starts on its own first page.
  const closeTo = {
    pathname: '..',
    search: withoutEmbeddedTable(params, 'items').toString(),
  };
  const run = record.data;
  if (run?.result)
    return (
      <RouteDrawer
        className={DRAWER}
        closeTo={closeTo}
        title={
          <span className='flex flex-wrap items-center gap-2'>
            {text.dateTime(run.startedAt)}
            <ResultBadge result={run.result} />
          </span>
        }
      >
        <Details run={run} result={run.result} />
      </RouteDrawer>
    );
  const failure = record.error ? describeError(record.error) : undefined;
  const gone = run !== undefined || failure?.status === 404;
  return (
    <RouteDrawer title={t('record.title')} className={DRAWER} closeTo={closeTo}>
      {gone || failure ? (
        <Alert>
          {gone ? <InfoIcon /> : <CircleAlertIcon />}
          <AlertDescription>
            {t(
              gone
                ? 'record.gone'
                : failure?.status === 403
                  ? failure.key
                  : 'record.failed',
            )}
          </AlertDescription>
          {gone ? null : (
            <Button
              variant='outline'
              className='mt-2 w-fit'
              onClick={record.reload}
            >
              {t('listFeedback.retry')}
            </Button>
          )}
        </Alert>
      ) : (
        <Loading className='min-h-40' />
      )}
    </RouteDrawer>
  );
}

function Details({
  run,
  result,
}: {
  readonly run: RunView;
  readonly result: NonNullable<RunView['result']>;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  const api = useUserSyncApi();
  // Only the list of sources tells which ones were deleted.
  const sources = useLoad(() => api.runSources(), 'runSources');
  const sourceDeleted =
    sources.data?.find(({ sourceId }) => sourceId === run.sourceId)?.deleted ??
    false;
  const read = [
    ...(run.usersRead === null
      ? []
      : [
          t('record.usersRead', {
            count: run.usersRead,
            value: text.number(run.usersRead),
          }),
        ]),
    ...(run.departmentsRead === null
      ? []
      : [
          t('record.departmentsRead', {
            count: run.departmentsRead,
            value: text.number(run.departmentsRead),
          }),
        ]),
  ];
  return (
    <div className='space-y-6'>
      {wasInterrupted(run) ? (
        <Alert>
          <TriangleAlertIcon />
          <AlertTitle>{t('records.incomplete')}</AlertTitle>
          <AlertDescription>{t('records.incompleteHint')}</AlertDescription>
        </Alert>
      ) : wroteNothing(run) ? (
        <Alert variant='destructive'>
          <CircleAlertIcon />
          <AlertTitle>{t('records.nothingWritten')}</AlertTitle>
        </Alert>
      ) : null}
      <PartialRead run={run} />
      <dl className='grid gap-4 text-sm sm:grid-cols-2'>
        <Field label={t('records.columns.outcome')} wide>
          <RecordOutcome run={{ result, counts: run.counts }} />
        </Field>
        <Field label={t('records.columns.source')}>
          <RecordSource run={{ sourceName: run.sourceName, sourceDeleted }} />
        </Field>
        <Field label={t('records.columns.actor')}>{run.actorName}</Field>
        <Field label={t('record.finished')}>
          {run.finishedAt ? text.dateTime(run.finishedAt) : '—'}
        </Field>
        <Field label={t('record.read')}>
          {read.join(t('outcome.separator'))}
        </Field>
      </dl>
      {run.syncDepartments ? <DepartmentItems runId={run.id} /> : null}
      {run.syncUsers ? (
        <RunItems runId={run.id} outcomeLabel={t('item.outcome')} />
      ) : null}
    </div>
  );
}

function Field({
  label,
  wide,
  children,
}: {
  readonly label: string;
  readonly wide?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className={wide ? 'space-y-1 sm:col-span-2' : 'space-y-1'}>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='wrap-anywhere'>{children}</dd>
    </div>
  );
}
