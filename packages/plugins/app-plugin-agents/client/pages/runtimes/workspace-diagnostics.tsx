import { compactDateTime } from '../../lib/format.js';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';
import { WORKSPACE_REPORT_INTERVAL_MS } from '@nocobase/agent-protocol';
import {
  runnerLowOnDisk,
  workspaceCategory,
  type RunnerSummary,
  type RunnerListItem,
} from '../../../shared/runners.js';
import { AgSection } from '../../components/ag-section.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from '../../components/ui/table.js';
import { useFormatters } from '../../lib/format.js';

function workspaceDiskState(
  runner: Pick<RunnerListItem, 'workspaceUsage' | 'status'>,
  now: number = Date.now(),
): { low: boolean; stale: boolean } {
  const usage = runner.workspaceUsage;
  const measured = Date.parse(usage?.diskMeasuredAt ?? usage?.measuredAt ?? '');
  return {
    low: runnerLowOnDisk(runner),
    stale:
      runner.status !== 'online' ||
      !Number.isFinite(measured) ||
      now - measured >
        (usage?.diskMeasuredAt
          ? 60_000
          : (usage?.intervalMs ?? WORKSPACE_REPORT_INTERVAL_MS)),
  };
}

export function WorkspaceDiskTag({
  runner,
}: {
  readonly runner: RunnerListItem;
}): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const { low, stale } = workspaceDiskState(runner);
  return low ? (
    <AgTag tone='amber'>
      {t(stale ? 'runtimes.workspaces.previousLow' : 'runtimes.workspaces.low')}
    </AgTag>
  ) : null;
}

function bytes(value: number): string {
  const power =
    value >= 1024 ** 3 ? 3 : value >= 1024 ** 2 ? 2 : value >= 1024 ? 1 : 0;
  return `${(value / 1024 ** power).toFixed(2)} ${['B', 'KiB', 'MiB', 'GiB'][power]}`;
}

export function WorkspaceDiagnostics({
  runner,
  filters,
  rowsPending = false,
}: {
  readonly runner: RunnerSummary;
  readonly filters?: ReactNode;
  readonly rowsPending?: boolean;
}): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-agents');
  const format = useFormatters();
  const usage = runner.workspaceUsage;
  const { low, stale } = workspaceDiskState(runner);
  const summary = (
    <div
      className={`grid min-w-0 gap-2 text-sm sm:grid-cols-2 [overflow-wrap:anywhere] ${low ? '' : 'rounded-lg border p-3'}`}
    >
      {usage?.totalBytes !== undefined ? (
        <p>
          {t('runtimes.quota.workspaceSize', {
            value: `${usage.sizeUnknownCount ? '≥ ' : ''}${bytes(usage.totalBytes)}`,
          })}
        </p>
      ) : null}
      {!usage ? (
        <p>{t('runtimes.workspaces.notReported')}</p>
      ) : (
        <>
          {!usage.disk ? (
            <p>{t('runtimes.workspaces.diskUnknown')}</p>
          ) : (
            <>
              <p>
                {t('runtimes.workspaces.free', {
                  value: bytes(usage.disk.freeBytes),
                })}
              </p>
              <p>
                {usage.disk.minFreeBytes === null
                  ? t('runtimes.workspaces.thresholdOff')
                  : t('runtimes.workspaces.threshold', {
                      value: bytes(usage.disk.minFreeBytes),
                    })}
              </p>
              <div
                className='relative h-1.5 rounded-full bg-muted sm:col-span-2'
                aria-hidden='true'
              >
                <div
                  className='h-full bg-primary'
                  style={{
                    width: `${Math.max(0, Math.min(100, (1 - usage.disk.freeBytes / Math.max(1, usage.disk.totalBytes)) * 100))}%`,
                  }}
                />
                {usage.disk.minFreeBytes !== null ? (
                  <span
                    data-testid='minimum-free-marker'
                    className='absolute -top-1 h-3.5 w-0.5 bg-amber-600'
                    style={{
                      left: `${Math.max(0, Math.min(100, (1 - usage.disk.minFreeBytes / Math.max(1, usage.disk.totalBytes)) * 100))}%`,
                    }}
                  />
                ) : null}
              </div>
            </>
          )}
          <p className='text-xs text-muted-foreground sm:col-span-2'>
            {t('runtimes.workspaces.reportedAt', {
              time:
                usage.diskMeasuredAt || usage.measuredAt
                  ? compactDateTime(
                      (usage.diskMeasuredAt ?? usage.measuredAt)!,
                      i18n.language,
                    )
                  : '—',
            })}
          </p>
          {low && !stale ? <p>{t('runtimes.workspaces.paused')}</p> : null}
          {stale ? <p>{t('runtimes.workspaces.stale')}</p> : null}
        </>
      )}
    </div>
  );
  return (
    <>
      {low ? (
        <Alert className='border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'>
          <AlertTitle>{t('runtimes.workspaces.low')}</AlertTitle>
          <AlertDescription>{summary}</AlertDescription>
        </Alert>
      ) : (
        summary
      )}
      {filters}
      {runner.canSeeMachine === true && !rowsPending ? (
        <AgSection
          className='max-w-none min-w-0'
          id='workspace-diagnostics'
          title={t('runtimes.workspaces.title')}
        >
          {!usage || !usage.measuredAt ? (
            <p className='text-sm text-muted-foreground'>
              {t('runtimes.workspaces.notReported')}
            </p>
          ) : usage.workspaces.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              {t('runtimes.workspaces.empty')}
            </p>
          ) : (
            <Table className='table-fixed min-w-[680px]'>
              <colgroup>
                <col />
                <col className='w-24' />
                <col className='w-28' />
                <col className='w-24' />
                <col className='w-36' />
                <col className='w-28' />
              </colgroup>
              <TableHeader>
                <TableRow>
                  {[
                    'directory',
                    'type',
                    'size',
                    'push',
                    'status',
                    'lastUsed',
                  ].map((key) => (
                    <TableHead key={key}>
                      {t(`runtimes.quota.columns.${key}`)}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {usage.workspaces.map((workspace) => (
                  <TableRow key={workspace.workDir}>
                    <TableCell className='min-w-0 overflow-hidden'>
                      <div className='truncate'>
                        {workspace.subjectKey ??
                          workspace.subjectId ??
                          workspace.workDir.split('/').pop()}
                      </div>
                      <div
                        title={workspace.workDir}
                        className='truncate font-mono text-xs text-muted-foreground'
                      >
                        {workspace.workDir}
                      </div>
                    </TableCell>
                    <TableCell className='whitespace-normal'>
                      {t(
                        workspace.workDir.includes('.readonly-')
                          ? 'runtimes.quota.readOnly'
                          : 'runtimes.quota.working',
                      )}
                    </TableCell>
                    <TableCell className='truncate tabular-nums'>
                      {workspace.sizeBytes === undefined
                        ? '—'
                        : bytes(workspace.sizeBytes)}
                    </TableCell>
                    <TableCell>
                      <AgTag
                        title={
                          workspace.unpushed
                            ? t('runtimes.workspaces.unpushed')
                            : undefined
                        }
                        tone={workspace.unpushed ? 'amber' : 'green'}
                      >
                        {t(
                          workspace.unpushed
                            ? 'runtimes.quota.unpushed'
                            : 'runtimes.quota.clean',
                        )}
                      </AgTag>
                    </TableCell>
                    <TableCell className='min-w-0 overflow-hidden'>
                      <WorkspaceStatus workspace={workspace} />
                    </TableCell>
                    <TableCell
                      className='whitespace-nowrap text-xs text-muted-foreground'
                      title={format.dateTime(workspace.lastUsedAt)}
                    >
                      {format.relative(workspace.lastUsedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </AgSection>
      ) : null}
    </>
  );
}

function WorkspaceStatus({
  workspace,
}: {
  readonly workspace: NonNullable<
    RunnerSummary['workspaceUsage']
  >['workspaces'][number];
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const category = workspaceCategory(workspace);
  const reason =
    workspace.cleanup?.reason ??
    workspace.decision?.reason ??
    (workspace.unpushed ? 'unpushed' : 'unknown');
  const key =
    category === 'active'
      ? 'active'
      : category === 'ended'
        ? workspace.cleanup?.reason === 'allowed'
          ? 'ended'
          : 'checks'
        : reason;
  const text = t(`runtimes.quota.workspaceStatus.${key}`, {
    defaultValue: t('runtimes.quota.workspaceStatus.unknown'),
  });
  return (
    <span
      className={`block truncate text-xs ${category === 'active' ? 'text-blue-700 dark:text-blue-300' : category === 'ended' ? 'text-green-700 dark:text-green-300' : 'text-amber-700 dark:text-amber-300'}`}
      title={text}
    >
      {text}
    </span>
  );
}
