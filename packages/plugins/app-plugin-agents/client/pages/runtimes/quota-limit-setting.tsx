import { AgTag } from '../../components/ag-tag.js';
import { useId, useState, type ReactElement } from 'react';
import type { AgentTool } from '@nocobase/agent-protocol';
import { useUnsavedChanges } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RunnerSummary } from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { Input } from '../../components/ui/input.js';
import { Button } from '../../components/ui/button.js';
import type { QuotaMarkTarget } from '../../../shared/quota.js';
import { pauseTargets, quotaView, thresholdUsage } from './quota-view.js';

/** A ceiling changes admission only; it never changes reported usage or ends a running lease. */
interface QuotaLimitProps {
  readonly runner: RunnerSummary;
  readonly tool: AgentTool;
  readonly now: number;
  /** Asks before clearing the quota records that hold the tool's work back; the threshold stays. */
  readonly onClear: (targets: readonly QuotaMarkTarget[]) => void;
}
export function QuotaLimitSetting(props: QuotaLimitProps): ReactElement {
  return (
    <QuotaLimitForm
      // Not keyed by the saved value: a refresh after applying must not remount the form and drop what is typed since.
      key={`${props.runner.id}:${props.tool}`}
      {...props}
    />
  );
}
function QuotaLimitForm({ runner, tool, now, onClear }: QuotaLimitProps) {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const inputId = useId();
  const errorId = useId();
  const api = useAgentsApi();
  const cache = useQueryClient();
  const notify = useNotify();
  const current = runner.quotaLimits?.[tool];
  const [draft, setDraft] = useState(
    current === undefined ? '' : String(current),
  );
  // What the draft is compared with: the threshold last applied here, or the runtime's as last read.
  const [applied, setApplied] = useState<number | undefined>(current);
  const empty = !draft.trim();
  const value = Number(draft);
  const valid =
    empty || (Number.isInteger(value) && value >= 1 && value <= 100);
  const changed = empty ? applied !== undefined : value !== applied;
  // The runtime read again (after an apply, or someone else's change): it becomes what is compared with, and an
  // unchanged draft follows it, while input typed since the last apply stays as typed.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setApplied(current);
    if (!changed) setDraft(current === undefined ? '' : String(current));
  }
  const editable = runner.canManage && runner.status !== 'revoked';
  // A threshold typed but not applied is lost when the sheet closes, so closing asks first.
  useUnsavedChanges(editable && changed);
  const save = useMutation({
    // Only this tool: the server merges it into the ceilings saved then, so another tool's form or another person
    // saving at the same time is not overwritten with what this page read earlier.
    mutationFn: (next: number | null) =>
      api.updateRunner(runner.id, {
        quotaLimitsPatch: { [tool]: next },
      }),
    onSuccess: (_, next) => {
      // Compared with at once, before the runtime is read again: closing now asks nothing, and a new value typed
      // while the refresh runs counts as unsaved.
      setApplied(next ?? undefined);
      notify.success(
        next === null
          ? t('runtimes.quota.ceilingRemoved', { tool: t(`tools.${tool}`) })
          : t('runtimes.quota.ceilingSaved', {
              tool: t(`tools.${tool}`),
              value: next,
            }),
      );
      void cache.invalidateQueries({ queryKey: agentsKeys.runner(runner.id) });
      void cache.invalidateQueries({ queryKey: agentsKeys.runners });
      void cache.invalidateQueries({ queryKey: agentsKeys.agents });
      void cache.invalidateQueries({ queryKey: agentsKeys.available });
      void cache.invalidateQueries({ queryKey: agentsKeys.chatAgents });
    },
    onError: (error) => notify.error(error),
  });
  // Antigravity's groups each show their own pause in their row.
  const over = thresholdUsage(
    runner,
    tool,
    now,
    tool === 'antigravity' ? '' : undefined,
  );
  return (
    <div className='space-y-1'>
      <div className='flex flex-wrap items-center gap-1.5'>
        <label htmlFor={inputId}>{t('runtimes.quota.ceilingLabel')}</label>
        <Input
          id={inputId}
          type='number'
          aria-valuemin={1}
          aria-valuemax={100}
          step={1}
          className='h-7 w-20'
          value={draft}
          disabled={!editable || save.isPending}
          aria-label={t('runtimes.quota.ceilingInput', {
            tool: t(`tools.${tool}`),
          })}
          aria-invalid={!valid || undefined}
          aria-describedby={valid ? undefined : errorId}
          onChange={(event) => setDraft(event.target.value)}
        />
        <span>%</span>
        {over.length ? (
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
                onClick={() =>
                  onClear(
                    pauseTargets(
                      tool,
                      over,
                      quotaView(runner, tool, '', now).marks,
                    ),
                  )
                }
              >
                {t('runtimes.quota.clear')}
              </Button>
            ) : null}
          </span>
        ) : null}
        {editable && changed ? (
          <Button
            type='button'
            size='xs'
            variant='outline'
            disabled={!valid || save.isPending}
            onClick={() => save.mutate(empty ? null : value)}
          >
            {t('runtimes.quota.ceilingSave')}
          </Button>
        ) : null}
      </div>
      {!valid ? (
        <p id={errorId} role='alert' className='text-xs text-destructive'>
          {t('runtimes.quota.ceilingInvalid')}
        </p>
      ) : null}
    </div>
  );
}
