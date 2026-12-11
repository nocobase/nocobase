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

/** A ceiling changes admission only; it never changes reported usage or ends a running lease. */
interface QuotaLimitProps {
  readonly runner: RunnerSummary;
  readonly tool: AgentTool;
  readonly now: number;
}
export function QuotaLimitSetting(props: QuotaLimitProps): ReactElement {
  return (
    <QuotaLimitForm
      key={`${props.runner.id}:${props.tool}:${props.runner.quotaLimits?.[props.tool] ?? ''}`}
      {...props}
    />
  );
}
function QuotaLimitForm({ runner, tool, now }: QuotaLimitProps) {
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
  const empty = !draft.trim();
  const value = Number(draft);
  const valid =
    empty || (Number.isInteger(value) && value >= 1 && value <= 100);
  const changed = empty ? current !== undefined : value !== current;
  const editable = runner.canManage && runner.status !== 'revoked';
  // A threshold typed but not applied is lost when the sheet closes, so closing asks first.
  const markApplied = useUnsavedChanges(editable && changed);
  const save = useMutation({
    // Only this tool: the server merges it into the ceilings saved then, so another tool's form or another person
    // saving at the same time is not overwritten with what this page read earlier.
    mutationFn: () =>
      api.updateRunner(runner.id, {
        quotaLimitsPatch: { [tool]: empty ? null : value },
      }),
    onSuccess: () => {
      markApplied();
      notify.success(
        empty
          ? t('runtimes.quota.ceilingRemoved', { tool: t(`tools.${tool}`) })
          : t('runtimes.quota.ceilingSaved', {
              tool: t(`tools.${tool}`),
              value,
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
  const paused =
    current !== undefined &&
    (runner.quotaUsage ?? []).some(
      (sample) =>
        sample.tool === tool &&
        sample.usedPercent !== undefined &&
        sample.usedPercent >= current &&
        (!sample.resetsAt || Date.parse(sample.resetsAt) > now),
    );
  return (
    <div className='space-y-1'>
      <div className='flex flex-wrap items-center gap-1.5'>
        <label htmlFor={inputId}>{t('runtimes.quota.ceilingLabel')}</label>
        <Input
          id={inputId}
          type='number'
          min={1}
          max={100}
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
        {paused ? (
          <AgTag
            tone='amber'
            dot
            role='status'
            title={t('runtimes.quota.ceilingPaused')}
          >
            {t('runtimes.quota.ceilingReached')}
          </AgTag>
        ) : null}
        {editable && changed ? (
          <Button
            type='button'
            size='xs'
            variant='outline'
            disabled={!valid || save.isPending}
            onClick={() => save.mutate()}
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
