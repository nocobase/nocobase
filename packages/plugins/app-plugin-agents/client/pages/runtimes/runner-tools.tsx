import { Fragment, useState, type ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AGENT_TOOLS,
  type AgentTool,
  type ModelsDetectionError,
  type ToolInfo,
} from '@nocobase/agent-protocol';
import { toolState, type RunnerSummary } from '../../../shared/runners.js';
import { quotaTargetLabel } from '../../../shared/model-catalog.js';
import type { QuotaMarkTarget } from '../../../shared/quota.js';
import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useMediaQuery } from '../../hooks/use-media-query.js';
import { TriangleAlertIcon } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '../../components/ui/popover.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import type { ToolSlotsDraft } from '../../lib/tool-slots.js';
import { ToolStateTag } from './runner-cells.js';
import { ToolLimitInput } from './tool-slots-fields.js';
import { quotaTargets } from './quota-targets.js';
import { QuotaCell, QuotaClearDialog } from './quota.js';

const modelDetectionErrorKeys: Record<ModelsDetectionError, string> = {
  'Model detection failed': 'failed',
  'Model detection timed out': 'timedOut',
  'Model listing command failed': 'commandFailed',
  'Invalid model listing response': 'invalidResponse',
};

/**
 * An amber warning after a tool's state when it is usable but could not list its models; hovering or clicking it opens
 * the reported reason. An older runner reports no detail, so only the title shows.
 */
function ModelDetectionWarning({
  info,
}: {
  readonly info?: ToolInfo;
}): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  if (info?.modelsDetectionStatus !== 'failed') return null;
  const title = t(
    `runtimes.modelDetection.${
      modelDetectionErrorKeys[
        info.modelsDetectionError ?? 'Model detection failed'
      ]
    }`,
  );
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        aria-label={title}
        className='inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-amber-700 outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-amber-400'
      >
        <TriangleAlertIcon aria-hidden='true' className='size-3.5' />
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='gap-1 text-xs [overflow-wrap:anywhere]'
      >
        <PopoverTitle className='text-xs font-semibold text-amber-700 dark:text-amber-400'>
          {title}
        </PopoverTitle>
        {info.modelsDetectionDetail ? (
          <PopoverDescription>{info.modelsDetectionDetail}</PopoverDescription>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/** One form state, rendered as full-width rows on desktop and one card per tool on phones. */
export function ToolTable({
  runner,
  tools,
  switched,
  limits,
  invalid,
  editable,
  onSwitch,
  onLimits,
  now,
}: {
  readonly runner: RunnerSummary;
  readonly tools: readonly AgentTool[];
  readonly switched: ReadonlySet<AgentTool>;
  readonly limits: ToolSlotsDraft;
  readonly invalid: boolean;
  readonly editable: boolean;
  readonly onSwitch: (tool: AgentTool, on: boolean) => void;
  readonly onLimits: (draft: ToolSlotsDraft) => void;
  readonly now: number;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const query = useQueryClient();
  const notify = useNotify();
  const phone = useMediaQuery('(max-width: 639px)');
  const [selected, setSelected] = useState<{
    readonly name: string;
    readonly targets: readonly QuotaMarkTarget[];
  } | null>(null);
  const clear = useMutation({
    mutationFn: async (targets: readonly QuotaMarkTarget[]) => {
      // One after another: each clear checks the runtime's quota revision.
      for (const target of targets) await api.clearQuota(runner.id, target);
    },
    onSuccess: () => setSelected(null),
    onError: (error) => notify.error(error),
    onSettled: () => {
      for (const queryKey of [
        agentsKeys.runner(runner.id),
        agentsKeys.runners,
        agentsKeys.agents,
        agentsKeys.available,
        agentsKeys.chatAgents,
      ])
        void query.invalidateQueries({ queryKey });
    },
  });
  const enabledTools = AGENT_TOOLS.filter((tool) => switched.has(tool));
  const nameOf = (tool: AgentTool, target: string) =>
    target
      ? quotaTargetLabel(
          tool,
          tool === 'opencode' || tool === 'pi' ? 'provider' : 'model',
          target,
        )
      : t(`tools.${tool}`);
  const dialog = (
    <QuotaClearDialog
      name={selected?.name ?? null}
      pending={clear.isPending}
      onClear={() => {
        if (selected) clear.mutate(selected.targets);
      }}
      onCancel={() => setSelected(null)}
    />
  );
  const quota = (tool: AgentTool, target = '') => (
    <QuotaCell
      runner={runner}
      tool={tool}
      target={target}
      now={now}
      onClear={(targets) =>
        setSelected({ name: nameOf(tool, target), targets })
      }
    />
  );
  const limit = (tool: AgentTool) => (
    <ToolLimitInput
      id={`ag-runner-tool-slots-${tool}`}
      tool={tool}
      draft={limits}
      invalid={invalid}
      disabled={!editable}
      onChange={onLimits}
    />
  );
  const toggle = (tool: AgentTool) => (
    <Switch
      checked={enabledTools.includes(tool)}
      disabled={
        runner.status === 'revoked' || !(runner.canManageTools ?? editable)
      }
      aria-label={t('runtimes.tool.enableLabel', {
        tool: t(`tools.${tool}`),
        name: runner.name,
      })}
      onCheckedChange={(value) => onSwitch(tool, value)}
    />
  );
  const state = (tool: AgentTool, tagClassName?: string) => (
    <span className='flex min-w-0 items-center gap-1'>
      <ToolStateTag
        className={tagClassName}
        state={toolState({ enabledTools, tools: runner.tools }, tool)}
      />
      <ModelDetectionWarning
        info={runner.tools.find((item) => item.kind === tool)}
      />
    </span>
  );
  if (!tools.length)
    return (
      <p className='text-sm text-muted-foreground'>{t('runtimes.noTools')}</p>
    );
  if (phone)
    return (
      <div className='space-y-3'>
        {dialog}
        {tools.map((tool) => (
          <div
            key={tool}
            data-testid={`runner-tool-${tool}`}
            data-enabled={enabledTools.includes(tool)}
            className='min-w-0 overflow-hidden rounded-lg border'
          >
            <div className='flex items-center gap-2 p-3'>
              <span className='min-w-0 font-medium'>{t(`tools.${tool}`)}</span>
              {state(tool)}
              <span className='ml-auto flex items-center'>{toggle(tool)}</span>
            </div>
            <div className='border-t p-3'>{quota(tool)}</div>
            {quotaTargets(runner, tool).map((target) => (
              <div key={target} className='border-t bg-muted/30 p-3'>
                <div className='mb-1 text-xs font-medium text-muted-foreground'>
                  {nameOf(tool, target)}
                </div>
                {quota(tool, target)}
              </div>
            ))}
            <div className='flex items-center justify-between gap-3 border-t px-3 py-2 text-xs'>
              <label
                className='flex min-w-0 items-center gap-2'
                htmlFor={`ag-runner-tool-slots-${tool}`}
              >
                <span className='shrink-0 text-muted-foreground'>
                  {t('runtimes.toolTable.limit')}
                </span>
                {limit(tool)}
              </label>
              <span className='shrink-0 text-muted-foreground'>
                {t('runtimes.toolTable.active')}{' '}
                <span className='text-foreground'>
                  {runner.activeByTool?.[tool] ?? 0}
                </span>
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className='w-full rounded-lg border'>
      {dialog}
      <Table className='table-fixed'>
        <colgroup>
          <col className='w-36' />
          <col className='w-14' />
          <col className='w-36' />
          <col />
          <col className='w-40' />
          <col className='w-20' />
        </colgroup>
        <TableHeader>
          <TableRow>
            {['tool', 'enabled', 'state'].map((key) => (
              <TableHead
                key={key}
                className={key === 'state' ? 'px-1!' : undefined}
              >
                {t(`runtimes.toolTable.${key}`)}
              </TableHead>
            ))}
            <TableHead>{t('runtimes.quota.title')}</TableHead>
            <TableHead>{t('runtimes.toolTable.limit')}</TableHead>
            <TableHead className='text-right whitespace-normal'>
              {t('runtimes.toolTable.active')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tools.map((tool) => (
            <Fragment key={tool}>
              <TableRow
                data-testid={`runner-tool-${tool}`}
                data-enabled={enabledTools.includes(tool)}
              >
                <TableCell className='whitespace-normal'>
                  <span
                    className={
                      enabledTools.includes(tool)
                        ? 'font-medium'
                        : 'font-medium text-muted-foreground'
                    }
                  >
                    {t(`tools.${tool}`)}
                  </span>
                  {runner.tools.find((item) => item.kind === tool)?.version ? (
                    <span
                      title={
                        runner.tools.find((item) => item.kind === tool)?.path
                      }
                      className='block text-xs text-muted-foreground'
                    >
                      {runner.tools.find((item) => item.kind === tool)?.version}
                    </span>
                  ) : null}
                </TableCell>
                <TableCell>
                  <div className='flex items-center'>{toggle(tool)}</div>
                </TableCell>
                {/* Tight padding, important over the theme's unlayered table-cell padding, keeps every English state and a warning after it on one line in the w-36 column. */}
                <TableCell className='px-px!'>
                  {state(tool, 'px-[3px]')}
                </TableCell>
                <TableCell>
                  <div className='flex items-center'>{quota(tool)}</div>
                </TableCell>
                <TableCell>
                  <div className='flex items-center'>{limit(tool)}</div>
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  <div className='flex items-center justify-end'>
                    {runner.activeByTool?.[tool] ?? 0}
                  </div>
                </TableCell>
              </TableRow>
              {quotaTargets(runner, tool).map((target) => (
                <TableRow key={target} className='bg-muted/30'>
                  <TableCell
                    colSpan={3}
                    className='pl-6 text-xs text-muted-foreground'
                  >
                    <div className='flex items-center'>
                      {nameOf(tool, target)}
                    </div>
                  </TableCell>
                  <TableCell colSpan={3}>
                    <div className='flex items-center'>
                      {quota(tool, target)}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
