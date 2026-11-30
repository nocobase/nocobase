/**
 * The cells of the runtimes list (`index.tsx`): a runtime's state as one tag, its coding tools turned on with a warning
 * on each that cannot take work, its fullest quota window, and its version with the version it can upgrade to.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { cn } from 'cn';

import {
  listedTools,
  runnerActivity,
  toolEnabled,
  toolState,
  type RunnerListItem,
} from '../../../shared/runners.js';
import { AgTag } from '../../components/ag-tag.js';
import { useQuotaClock } from '../../hooks/use-quota-expiry.js';
import { quotaWindowLabel, useFormatters } from '../../lib/format.js';
import { activeOf, fullestQuota } from './model.js';
import { RunnerStatusCell, RunnerVersionCell } from './runner-cells.js';
import { ToolQuota } from './tool-quota.js';

/**
 * Paused, running or idle with its runs against its slots, or offline since when; any other state (revoked, needing an
 * upgrade, short of disk, updating) as the sheet's status shows it.
 */
export function RuntimeStateTag({
  runner,
}: {
  readonly runner: Pick<
    RunnerListItem,
    | 'status'
    | 'slots'
    | 'activeRuns'
    | 'activeJobs'
    | 'lastSeenAt'
    | 'workspaceUsage'
    | 'draining'
    | 'paused'
  >;
}): ReactElement {
  const { t } = useTranslation();
  const format = useFormatters();
  const activity = runnerActivity(runner);
  const active = activeOf(runner);
  if (runner.paused && runner.status !== 'revoked')
    return (
      <AgTag tone='amber' dot data-state='paused' className='tabular-nums'>
        {active > 0
          ? t('runtimesPage.state.pausedRunning', { count: active })
          : t('runtimesPage.state.paused')}
      </AgTag>
    );
  if (activity === 'online' || activity === 'busy')
    return (
      <AgTag
        tone={active > 0 ? 'blue' : 'green'}
        dot
        data-state={active > 0 ? 'running' : 'idle'}
        className='tabular-nums'
      >
        {t(
          active > 0 ? 'runtimesPage.state.running' : 'runtimesPage.state.idle',
          {
            active,
            slots: runner.slots,
          },
        )}
      </AgTag>
    );
  if (activity === 'offline')
    return (
      <AgTag
        tone='grey'
        dot
        data-state='offline'
        title={format.dateTime(runner.lastSeenAt)}
      >
        {runner.lastSeenAt
          ? t('runtimesPage.state.offline', {
              time: format.relative(runner.lastSeenAt),
            })
          : t('runtimes.activity.offlineNever')}
      </AgTag>
    );
  return <RunnerStatusCell runner={runner} />;
}

/** The coding tools turned on for it; one that cannot take work carries a warning and says why on hover. */
export function RuntimeToolsCell({
  runner,
}: {
  readonly runner: Pick<RunnerListItem, 'tools' | 'enabledTools' | 'status'>;
}): ReactElement {
  const { t } = useTranslation();
  const tools = listedTools(runner).filter((tool) => toolEnabled(runner, tool));
  if (tools.length === 0)
    return (
      <span className='text-sm text-muted-foreground'>
        {t('runtimes.noTools')}
      </span>
    );
  const offline = runner.status !== 'online';
  return (
    <ul
      className='flex flex-wrap gap-1.5'
      aria-label={t('runtimesPage.columns.tools')}
    >
      {tools.map((tool) => {
        const state = toolState(runner, tool);
        const warn = state !== 'signedIn' && state !== 'checking';
        return (
          <li key={tool}>
            <AgTag
              tone={warn ? 'amber' : 'grey'}
              data-state={state}
              title={t(`runtimes.tool.${state}`)}
              className={cn(
                warn ? '' : 'border bg-background text-foreground',
                offline ? 'opacity-60' : '',
              )}
            >
              {warn ? (
                <TriangleAlertIcon aria-hidden='true' className='size-3' />
              ) : null}
              {t(`tools.${tool}`)}
              <span className='sr-only'>{t(`runtimes.tool.${state}`)}</span>
            </AgTag>
          </li>
        );
      })}
    </ul>
  );
}

/** Its fullest quota window: which tool and window, a bar and the share used; a dash when none reports one. */
export function RuntimeQuotaCell({
  runner,
}: {
  readonly runner: Pick<
    RunnerListItem,
    'quotaUsage' | 'enabledTools' | 'unavailableModels' | 'quotaLimits'
  >;
}): ReactElement {
  const { t } = useTranslation();
  const now = useQuotaClock([
    ...(runner.unavailableModels ?? []).map((m) => m.resetsAt),
    ...(runner.quotaUsage ?? []).map((u) => u.resetsAt),
  ]);
  const fullest = fullestQuota(runner, now);
  const marked = (runner.unavailableModels ?? []).find(
    (mark) =>
      mark.reason === 'toolQuota' &&
      (!mark.resetsAt || Date.parse(mark.resetsAt) > now),
  );
  const tool = marked?.tool ?? fullest?.tool;
  if (!tool) return <span className='text-muted-foreground'>—</span>;
  const percent = marked ? 100 : Math.round(fullest?.usedPercent ?? 0);
  const limit = runner.quotaLimits?.[tool];
  const level =
    percent >= 100
      ? 'full'
      : percent >= 90 || (limit !== undefined && percent >= limit)
        ? 'warn'
        : percent >= 60
          ? 'high'
          : 'low';
  return (
    <div className='min-w-0 space-y-1' data-testid='runtime-quota'>
      <div className='truncate text-xs text-muted-foreground'>
        {fullest && !marked
          ? t('runtimesPage.quotaWindow', {
              tool: t(`tools.${tool}`),
              window: quotaWindowLabel(fullest.window),
            })
          : t(`tools.${tool}`)}
      </div>
      <div className='flex items-center gap-2'>
        <span
          aria-hidden='true'
          className='h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-muted'
        >
          <span
            data-level={level}
            className='block h-full rounded-full bg-primary data-[level=full]:bg-destructive data-[level=high]:bg-amber-600 data-[level=warn]:bg-amber-600'
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </span>
        <ToolQuota runner={runner} tool={tool} now={now} />
      </div>
    </div>
  );
}

/** Its version in monospace, with the version it can upgrade to under it. */
export function RuntimeVersionCell({
  runner,
}: {
  readonly runner: Pick<
    RunnerListItem,
    'name' | 'version' | 'product' | 'updateVersion' | 'status'
  >;
}): ReactElement {
  const { t } = useTranslation();
  if (!runner.version) return <span className='text-muted-foreground'>—</span>;
  return (
    <div className='flex flex-col items-start gap-1'>
      <span
        className={
          runner.status === 'online'
            ? 'font-mono text-xs'
            : 'font-mono text-xs text-muted-foreground'
        }
      >
        {runner.version}
      </span>
      {runner.updateVersion ? (
        <RunnerVersionCell
          runner={runner}
          badge={t('runtimesPage.upgradeTo', { version: runner.updateVersion })}
        />
      ) : null}
    </div>
  );
}
