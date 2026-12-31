import { quotaTargets } from './quota-targets.js';
import { AgTag } from '../../components/ag-tag.js';
import { QuotaLimitSetting } from './quota-limit-setting.js';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { isNativeTool, type AgentTool } from '@nocobase/agent-protocol';
import type { RunnerSummary } from '../../../shared/runners.js';
import type { QuotaMarkTarget } from '../../../shared/quota.js';
import { compactDateTime, quotaWindowLabel } from '../../lib/format.js';
import { QuotaLabel } from '../../components/quota-status.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  blockedProviders,
  pauseTargets,
  providerTool,
  quotaView,
  thresholdUsage,
} from './quota-view.js';

export function QuotaCell({
  runner,
  tool,
  target = '',
  now,
  onClear,
}: {
  readonly runner: RunnerSummary;
  readonly tool: AgentTool;
  readonly target?: string;
  readonly now: number;
  /** Asks before clearing the quota records that hold this row's work back. */
  readonly onClear: (targets: readonly QuotaMarkTarget[]) => void;
}): ReactElement {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-agents');
  const { marks, usage, near } = quotaView(runner, tool, target, now);
  const grouped =
    tool === 'antigravity' && !target && quotaTargets(runner, tool).length > 0;
  const over = thresholdUsage(runner, tool, now, target);
  const paused = tool === 'antigravity' && !!target && over.length > 0;
  const blocked = providerTool(tool)
    ? blockedProviders(runner, tool, now).length
    : 0;
  return (
    <div className='min-w-0 space-y-1 text-xs whitespace-normal'>
      {marks.map((mark) => (
        <div
          key={`${mark.scope}:${mark.window}`}
          className='flex flex-wrap items-center gap-x-1.5 gap-y-1'
        >
          <QuotaLabel />
          <span>
            {mark.resetsAt
              ? t('runtimes.quota.resets', {
                  time: compactDateTime(mark.resetsAt, i18n.language, now),
                })
              : t('runtimes.quota.unknown')}
          </span>
          {!mark.resetsAt ? (
            <span className='text-muted-foreground'>
              {t('runtimes.quota.since', {
                time: compactDateTime(mark.at, i18n.language, now),
              })}
            </span>
          ) : null}
          {runner.canClearQuota ? (
            <Button
              type='button'
              size='xs'
              variant='outline'
              className='ml-auto'
              onClick={() =>
                onClear(
                  // Paused by the threshold too: clearing this window alone would leave the others holding work back.
                  over.length
                    ? pauseTargets(tool, over, marks)
                    : [
                        {
                          tool,
                          scope: mark.scope ?? 'model',
                          target: mark.model,
                          window: mark.window ?? 'account',
                        },
                      ],
                )
              }
            >
              {t('runtimes.quota.clear')}
            </Button>
          ) : null}
        </div>
      ))}
      {usage.length || paused ? (
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
          {usage.map((u) => (
            <span
              key={u.window}
              className='inline-flex items-center gap-1 whitespace-nowrap'
              title={t('runtimes.quota.observed', {
                time: compactDateTime(u.observedAt, i18n.language, now),
              })}
            >
              {quotaWindowLabel(u.window, t)}{' '}
              <span className='h-1 w-8 overflow-hidden rounded bg-muted'>
                <span
                  className={
                    (u.usedPercent ?? 0) >= 100
                      ? 'block h-full bg-destructive'
                      : (u.usedPercent ?? 0) >= 90
                        ? 'block h-full bg-chart-4'
                        : 'block h-full bg-primary'
                  }
                  style={{ width: `${u.usedPercent}%` }}
                />
              </span>
              {t('runtimes.quota.usedPercent', {
                percent: Math.round(u.usedPercent ?? 0),
              })}
            </span>
          ))}
          {paused ? (
            <span className='flex flex-wrap items-center gap-1.5'>
              <AgTag
                tone='amber'
                dot
                role='status'
                title={t('runtimes.quota.ceilingPaused')}
              >
                {t('runtimes.quota.ceilingReached')}
              </AgTag>
              {runner.canClearQuota ? (
                <Button
                  type='button'
                  size='xs'
                  variant='outline'
                  onClick={() => onClear(pauseTargets(tool, over, marks))}
                >
                  {t('runtimes.quota.clear')}
                </Button>
              ) : null}
            </span>
          ) : near ? (
            <QuotaLabel near />
          ) : null}
        </div>
      ) : null}
      {marks.some((m) => m.resetsAt) ? (
        <p className='text-muted-foreground'>{t('runtimes.quota.automatic')}</p>
      ) : null}
      {!grouped && !usage.length && !marks.length ? (
        !target && blocked > 0 ? (
          <span className='text-muted-foreground'>
            {t('runtimes.quota.providers', {
              count: blocked,
            })}
          </span>
        ) : (
          <span className='text-muted-foreground'>
            {t(
              !isNativeTool(tool) && tool !== 'antigravity'
                ? 'runtimes.tool.notProvided'
                : 'runtimes.quota.noUsage',
            )}
          </span>
        )
      ) : null}
      {!target ? (
        <QuotaLimitSetting
          runner={runner}
          tool={tool}
          now={now}
          onClear={onClear}
        />
      ) : null}
    </div>
  );
}

/** Asks before quota records are cleared; `name` is the tool or model they hold back, null while closed. */
export function QuotaClearDialog({
  name,
  pending,
  onClear,
  onCancel,
}: {
  readonly name: string | null;
  readonly pending: boolean;
  readonly onClear: () => void;
  readonly onCancel: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <AlertDialog
      open={name !== null}
      onOpenChange={(open) => {
        if (!open && !pending) onCancel();
      }}
    >
      {/* Opened from the runtime sheet, so its backdrop must be forced to cover the sheet. */}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t('runtimes.quota.confirmTitle', { target: name ?? '' })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('runtimes.quota.confirm', { target: name ?? '' })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            {t('actions.cancel')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant='destructive'
            disabled={pending}
            onClick={onClear}
          >
            {t('runtimes.quota.clearMark')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
