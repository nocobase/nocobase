/**
 * Adding agents that run on the team's machines: one dialog listing each coding tool the runtimes reported, its
 * models as "tool / model" rows to tick, and for every ticked row what the new agent is good at, prefilled from the
 * catalog's suggestion. "Add N agents" creates them all; the rows that fail stay ticked with their own reason, the
 * others are added. A combined search (tool and model name) and a status filter defaulting to "Available" keep a tool
 * reporting hundreds of models readable. With no runtime online, it says how to connect one instead.
 *
 * The application's recommended combinations never show a checkbox here: a runner reporting one signed in creates
 * and enables it on its own. Only the tools a runtime has checked are ever detected.
 */
import type { AgentTool } from '@nocobase/agent-protocol';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { CheckIcon, RefreshCwIcon, ServerIcon } from 'lucide-react';
import { useMemo, useRef, useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import type {
  AvailableModel,
  AvailableModelGroup,
  ModelAvailabilityStatus,
} from '../../../../shared/agents.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../../components/ag-states.js';
import { Button } from '../../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../../components/ui/empty.js';
import { Input } from '../../../components/ui/input.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { errorText, useNotify } from '../../../hooks/use-notify.js';
import { modelSuggestion } from '../../../model-suggestion.js';
import { DEFAULT_EXPAND_THRESHOLD, rowKey, STATUS_FILTERS } from './model.js';
import { ToolGroup, type RowSelection } from './tool-group.js';

/** On a phone the dialog rises from the bottom edge, full width. */
const PHONE_SHEET =
  'max-sm:top-auto max-sm:bottom-0 max-sm:max-w-full max-sm:translate-y-0 max-sm:rounded-b-none max-sm:max-h-[90dvh]';

export interface AddMachineAgentsDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function AddMachineAgentsDialog({
  open,
  onClose,
}: AddMachineAgentsDialogProps): ReactElement {
  const { t, i18n } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<
    ReadonlySet<ModelAvailabilityStatus>
  >(() => new Set(['available']));
  const [toggled, setToggled] = useState<ReadonlySet<AgentTool>>(
    () => new Set(),
  );
  const [selected, setSelected] = useState<ReadonlyMap<string, AvailableModel>>(
    () => new Map(),
  );
  const [groupSearches, setGroupSearches] = useState<
    ReadonlyMap<AgentTool, string>
  >(() => new Map());
  const [drafts, setDrafts] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  const [rowErrors, setRowErrors] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  const submittingRef = useRef(false);
  const q = search.trim();
  // Each status already has a server-side model filter and count. Empty (or all four) means no filter.
  const filters = useMemo<readonly (ModelAvailabilityStatus | undefined)[]>(
    () =>
      statuses.size === 0 || statuses.size === STATUS_FILTERS.length
        ? [undefined]
        : STATUS_FILTERS.filter((status) => statuses.has(status)),
    [statuses],
  );

  const runners = useQuery({
    queryKey: [...agentsKeys.runners, 'overview'],
    queryFn: () => api.runnersOverview(),
    enabled: open,
  });
  const noneOnline =
    runners.data !== undefined &&
    !runners.data.runners.some((runner) => runner.status === 'online');

  const reset = (): void => {
    setSearch('');
    setStatuses(new Set(['available']));
    setToggled(new Set());
    setGroupSearches(new Map());
    setSelected(new Map());
    setDrafts(new Map());
    setRowErrors(new Map());
  };
  const close = (): void => {
    reset();
    onClose();
  };

  const entries = [...selected.values()];
  const incomplete = entries.some(
    (model) =>
      (drafts.get(rowKey(model.tool, model.model)) ?? '').trim() === '',
  );
  // Every dismissal and the submit share one request owner. The ref also closes the same-tick submit race.
  const bulkCreate = useMutation({
    mutationFn: () =>
      Promise.all(
        entries.map((model) => {
          const key = rowKey(model.tool, model.model);
          return api
            .createRunnerAgent({
              tool: model.tool,
              model: model.model,
              ...(model.displayModel
                ? { displayModel: model.displayModel }
                : {}),
              description: (drafts.get(key) ?? '').trim(),
            })
            .then(
              () => ({ key, ok: true as const }),
              (error: unknown) => ({ key, ok: false as const, error }),
            );
        }),
      ),
    onSuccess: (results) => {
      const succeeded = new Set(results.filter((r) => r.ok).map((r) => r.key));
      const failed = results.filter((r) => !r.ok);
      void queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.availableModelsAll,
      });
      if (failed.length === 0) {
        notify.success(
          t('agents.available.addedCount', { count: succeeded.size }),
        );
        close();
        return;
      }
      // Partial (or total) failure: drop only what succeeded, so the failed rows stay ticked with what was typed and
      // their own reason, instead of discarding everything and closing.
      setRowErrors(
        new Map(
          failed.map((r) => [
            r.key,
            errorText(t, r.error, t('common.requestFailed')),
          ]),
        ),
      );
      const keep = <V,>(current: ReadonlyMap<string, V>) =>
        new Map([...current].filter(([key]) => !succeeded.has(key)));
      setSelected(keep);
      setDrafts(keep);
      notify.error(
        undefined,
        succeeded.size === 0
          ? t('agents.available.addFailed', { failed: failed.length })
          : t('agents.available.addedPartial', {
              succeeded: succeeded.size,
              failed: failed.length,
            }),
      );
    },
    onError: (error) => notify.error(error),
    onSettled: () => {
      submittingRef.current = false;
    },
  });
  const submit = (): void => {
    if (submittingRef.current || entries.length === 0 || incomplete) return;
    submittingRef.current = true;
    bulkCreate.mutate();
  };

  const groupQueries = useQueries({
    queries: filters.map((status) => ({
      queryKey: agentsKeys.availableModelGroups(q, status ?? ''),
      queryFn: () => api.availableModelGroups({ q: q || undefined, status }),
      enabled: open && !noneOnline,
    })),
  });
  const mergedGroups = new Map<AgentTool, AvailableModelGroup>();
  for (const query of groupQueries)
    for (const group of query.data?.data ?? []) {
      const previous = mergedGroups.get(group.tool);
      mergedGroups.set(
        group.tool,
        previous
          ? {
              ...group,
              modelCount: previous.modelCount + group.modelCount,
              recommendedCount:
                previous.recommendedCount + group.recommendedCount,
            }
          : group,
      );
    }
  const groups = groupQueries.every((query) => query.data !== undefined)
    ? [...mergedGroups.values()].sort((a, b) => a.tool.localeCompare(b.tool))
    : undefined;
  const groupsError = groupQueries.find((query) => query.isError)?.error;
  const refetch = () => {
    void queryClient.invalidateQueries({
      queryKey: agentsKeys.availableModelsAll,
    });
    void runners.refetch();
  };

  const selection: RowSelection = {
    selected,
    drafts,
    errors: rowErrors,
    pending: bulkCreate.isPending,
    // The first tick prefills what it is good at from the catalog; unticking and ticking again keeps what was typed.
    onSelect: (model, checked) => {
      const key = rowKey(model.tool, model.model);
      setSelected((current) => {
        const next = new Map(current);
        if (checked) next.set(key, model);
        else next.delete(key);
        return next;
      });
      if (checked)
        setDrafts((current) =>
          current.has(key)
            ? current
            : new Map(current).set(
                key,
                modelSuggestion(model, i18n.language, t),
              ),
        );
    },
    onDraftChange: (key, value) =>
      setDrafts((current) => new Map(current).set(key, value)),
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && submittingRef.current) {
          details.cancel();
          return;
        }
        if (!next) close();
      }}
    >
      <DialogContent
        className={`flex flex-col gap-0 p-0 sm:max-w-2xl ${PHONE_SHEET}`}
        data-testid='available-models-drawer'
        aria-busy={bulkCreate.isPending}
        showCloseButton={!bulkCreate.isPending}
      >
        <DialogHeader className='shrink-0 p-6 pb-4'>
          <DialogTitle>{t('agents.available.dialogTitle')}</DialogTitle>
          <DialogDescription>
            {t('agents.available.dialogDescription')}
          </DialogDescription>
        </DialogHeader>
        {noneOnline ? (
          <div className='min-h-0 flex-1 overflow-y-auto px-6 pb-6'>
            <NoRuntime />
          </div>
        ) : (
          <>
            <div className='shrink-0 space-y-3 border-b px-6 pb-3'>
              <div className='flex gap-2'>
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('agents.display.search')}
                  aria-label={t('agents.display.search')}
                  data-testid='available-models-search'
                />
                <Button
                  type='button'
                  variant='outline'
                  onClick={refetch}
                  data-testid='available-models-refresh'
                >
                  <RefreshCwIcon data-icon='inline-start' />
                  {t('agents.available.refresh')}
                </Button>
              </div>
              <div className='flex flex-wrap gap-2'>
                {STATUS_FILTERS.map((option) => (
                  <Button
                    key={option}
                    type='button'
                    size='sm'
                    variant={statuses.has(option) ? 'default' : 'outline'}
                    aria-pressed={statuses.has(option)}
                    onClick={() =>
                      setStatuses((current) => {
                        const next = new Set(current);
                        if (next.has(option)) next.delete(option);
                        else next.add(option);
                        return next;
                      })
                    }
                    data-testid={`available-models-filter-${option}`}
                  >
                    {statuses.has(option) ? <CheckIcon aria-hidden /> : null}
                    {t(`agents.available.status.${option}`)}
                  </Button>
                ))}
              </div>
            </div>
            <div className='min-h-0 flex-1 overflow-y-auto px-6 py-3'>
              {groupsError && !groups ? (
                <AgLoadError
                  title={t('agents.loadFailed')}
                  error={groupsError}
                  onRetry={refetch}
                />
              ) : !groups ? (
                <AgListSkeleton />
              ) : groups.length === 0 ? (
                <p className='text-sm text-muted-foreground'>
                  {t('agents.noneInFilter')}
                </p>
              ) : (
                groups.map((group) => (
                  <ToolGroup
                    key={group.tool}
                    group={group}
                    q={q}
                    filters={filters}
                    groupQuery={groupSearches.get(group.tool) ?? ''}
                    onGroupQueryChange={(value) =>
                      setGroupSearches((current) =>
                        new Map(current).set(group.tool, value),
                      )
                    }
                    expanded={
                      toggled.has(group.tool) !==
                      group.modelCount <= DEFAULT_EXPAND_THRESHOLD
                    }
                    forceExpand={q !== ''}
                    onToggle={() =>
                      setToggled((current) => {
                        const next = new Set(current);
                        if (next.has(group.tool)) next.delete(group.tool);
                        else next.add(group.tool);
                        return next;
                      })
                    }
                    selection={selection}
                  />
                ))
              )}
              <details className='mt-4 text-sm'>
                <summary className='cursor-pointer text-primary'>
                  {t('agents.available.missingTool')}
                </summary>
                <p className='mt-2 text-muted-foreground'>
                  {t('agents.available.missingToolHint')}{' '}
                  <Link
                    to='../runtimes/connect'
                    relative='path'
                    className='text-primary underline-offset-4 hover:underline'
                  >
                    {t('agents.available.connectRuntime')}
                  </Link>
                </p>
              </details>
            </div>
          </>
        )}
        <DialogFooter className='m-0 shrink-0 items-center sm:justify-between'>
          <span className='text-sm text-muted-foreground'>
            {noneOnline
              ? null
              : t('agents.available.selectedCount', {
                  count: selected.size,
                })}
          </span>
          <div className='flex flex-col-reverse gap-2 sm:flex-row'>
            <Button variant='outline' onClick={close}>
              {t('actions.cancel')}
            </Button>
            <Button
              disabled={
                noneOnline ||
                selected.size === 0 ||
                incomplete ||
                bulkCreate.isPending
              }
              onClick={submit}
              data-testid='available-models-confirm-submit'
            >
              {t('agents.available.confirmAction', { count: selected.size })}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** No runtime online yet: how to connect one, where its tools then appear. */
function NoRuntime(): ReactElement {
  const { t } = useTranslation();
  return (
    <Empty className='border' data-testid='available-models-no-runtime'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <ServerIcon />
        </EmptyMedia>
        <EmptyTitle>{t('agents.available.noRuntimeTitle')}</EmptyTitle>
        <EmptyDescription>
          {t('agents.available.noRuntimeHint')}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          nativeButton={false}
          render={<Link to='../runtimes/connect' relative='path' />}
        >
          {t('agents.available.connectRuntime')}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
