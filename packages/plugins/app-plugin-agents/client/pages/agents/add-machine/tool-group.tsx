/**
 * One coding tool in the add-machine-agents dialog: its models as "tool / model" rows to tick, collapsed when there
 * are many (with a search of its own once open, and a virtualized list past `VIRTUALIZE_THRESHOLD` rows). A ticked row
 * opens what the new agent is good at, prefilled from the catalog's suggestion, right under it.
 */
import type { AgentTool } from '@nocobase/agent-protocol';
import { useTranslation } from '@nocobase/i18n/client';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ChevronRightIcon } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { Virtuoso } from 'react-virtuoso';

import type {
  AvailableModel,
  AvailableModelGroup,
  ModelAvailabilityStatus,
} from '../../../../shared/agents.js';
import {
  modelLabel,
  normalizeModel,
  providerQualified,
  TOOL_LABELS,
} from '../../../../shared/model-catalog.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgLoadError } from '../../../components/ag-states.js';
import { AgTag } from '../../../components/ag-tag.js';
import { Button } from '../../../components/ui/button.js';
import { Checkbox } from '../../../components/ui/checkbox.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../components/ui/collapsible.js';
import { Field, FieldError, FieldLabel } from '../../../components/ui/field.js';
import { Input } from '../../../components/ui/input.js';
import { Textarea } from '../../../components/ui/textarea.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { cn } from 'cn';
import { GoodAtTemplates } from '../good-at-templates.js';
import {
  DEFAULT_EXPAND_THRESHOLD,
  modelName,
  PAGE_SIZE,
  rowKey,
  STATUS_TONE,
  VIRTUALIZE_THRESHOLD,
} from './model.js';
import { SetupGuidance } from './setup-guidance.js';

/** What every row of the dialog needs from it: what is ticked, what each ticked row is good at, and its errors. */
export interface RowSelection {
  readonly selected: ReadonlyMap<string, AvailableModel>;
  readonly drafts: ReadonlyMap<string, string>;
  readonly errors: ReadonlyMap<string, string>;
  readonly pending: boolean;
  readonly onSelect: (model: AvailableModel, checked: boolean) => void;
  readonly onDraftChange: (key: string, value: string) => void;
}

export function ToolGroup({
  group,
  q,
  filters,
  groupQuery,
  onGroupQueryChange,
  expanded,
  forceExpand,
  onToggle,
  selection,
}: {
  readonly group: AvailableModelGroup;
  readonly q: string;
  readonly filters: readonly (ModelAvailabilityStatus | undefined)[];
  readonly groupQuery: string;
  readonly onGroupQueryChange: (value: string) => void;
  readonly expanded: boolean;
  readonly forceExpand: boolean;
  readonly onToggle: () => void;
  readonly selection: RowSelection;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const open = forceExpand || expanded;
  const effectiveQuery = groupQuery.trim() || q;
  const rows = useInfiniteQuery({
    queryKey: agentsKeys.availableModelRows(
      group.tool,
      effectiveQuery,
      filters.join(','),
    ),
    queryFn: async ({ pageParam }) => {
      const pages = await Promise.all(
        filters.map((status) =>
          api.availableModelRows(group.tool, {
            q: effectiveQuery || undefined,
            status,
            page: pageParam,
            pageSize: PAGE_SIZE,
          }),
        ),
      );
      return {
        data: pages.flatMap((page) => page.data),
        total: pages.reduce((total, page) => total + page.meta.total, 0),
        page: pageParam,
        hasMore: pages.some(
          (page) => page.meta.page * page.meta.pageSize < page.meta.total,
        ),
      };
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: open && group.modelCount > 0,
  });
  const loaded = useMemo(
    () =>
      (rows.data?.pages.flatMap((page) => page.data) ?? []).sort((a, b) =>
        (a.displayModel ?? a.model).localeCompare(b.displayModel ?? b.model),
      ),
    [rows.data],
  );
  const row = (model: AvailableModel) => (
    <ModelRow model={model} groupStatus={group.status} selection={selection} />
  );
  return (
    <Collapsible open={open} onOpenChange={onToggle}>
      <CollapsibleTrigger
        className='group/tool flex w-full items-center gap-2 rounded-md py-2 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
        data-testid={`available-models-group-${group.tool}`}
      >
        <ChevronRightIcon
          className='size-3.5 shrink-0 transition-transform group-data-[panel-open]/tool:rotate-90'
          aria-hidden='true'
        />
        <span className='flex-1 normal-case'>
          {t('agents.available.group', {
            count: rows.data?.pages[0].total ?? group.modelCount,
            tool: TOOL_LABELS[group.tool],
            runners: t('agents.available.runners', {
              count: group.runnerCount,
            }),
          })}
        </span>
        <AgTag tone={STATUS_TONE[group.status]} dot>
          {t(`agents.available.status.${group.status}`)}
        </AgTag>
      </CollapsibleTrigger>
      <CollapsibleContent className='pb-2'>
        {/* Shown independently of modelCount: a tool that already has models with an agent can still need setup or
            be failing now, and that guidance must not disappear behind its rows. */}
        {group.status !== 'available' ? <SetupGuidance group={group} /> : null}
        {group.modelCount === 0 ? null : (
          <>
            {group.modelCount > DEFAULT_EXPAND_THRESHOLD ||
            groupQuery !== '' ? (
              <Input
                value={groupQuery}
                onChange={(event) => onGroupQueryChange(event.target.value)}
                placeholder={t('agents.available.groupSearchPlaceholder')}
                aria-label={t('agents.available.groupSearchPlaceholder')}
                className='mt-2'
                data-testid={`available-models-group-search-${group.tool}`}
              />
            ) : null}
            {rows.isError && !rows.data ? (
              <AgLoadError
                title={t('agents.loadFailed')}
                error={rows.error}
                onRetry={() => void rows.refetch()}
              />
            ) : !rows.data ? (
              <p role='status' className='pt-3 text-sm text-muted-foreground'>
                {t('common.loading')}
              </p>
            ) : loaded.length === 0 ? (
              <p className='pt-3 text-sm text-muted-foreground'>
                {t('agents.available.noModels')}
              </p>
            ) : (
              <div className='pt-2'>
                {loaded.length > VIRTUALIZE_THRESHOLD ? (
                  <Virtuoso
                    style={{ height: 320 }}
                    data={loaded}
                    computeItemKey={(_, model) =>
                      rowKey(model.tool, model.model)
                    }
                    endReached={() => {
                      if (rows.hasNextPage && !rows.isFetchingNextPage)
                        void rows.fetchNextPage();
                    }}
                    itemContent={(_, model) => (
                      <div className='py-1'>{row(model)}</div>
                    )}
                  />
                ) : (
                  <div className='space-y-2'>
                    {loaded.map((model) => (
                      <div key={rowKey(model.tool, model.model)}>
                        {row(model)}
                      </div>
                    ))}
                  </div>
                )}
                {rows.hasNextPage ? (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-2'
                    disabled={rows.isFetchingNextPage}
                    onClick={() => void rows.fetchNextPage()}
                  >
                    {t('agents.loadMore')}
                  </Button>
                ) : null}
              </div>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

function ModelRow({
  model,
  groupStatus,
  selection,
}: {
  readonly model: AvailableModel;
  readonly groupStatus: ModelAvailabilityStatus;
  readonly selection: RowSelection;
}): ReactElement {
  const { t } = useTranslation();
  const key = rowKey(model.tool, model.model);
  const added = model.agentId !== null;
  const disabled = added || model.availability !== 'available';
  const checked = selection.selected.has(key);
  const qualified = providerQualified(model.tool);
  const goodAt = selection.drafts.get(key) ?? '';
  const missing = checked && goodAt.trim() === '';
  const error = selection.errors.get(key);
  const id = `add-machine-good-at-${model.tool}-${model.model}`;
  return (
    <div
      data-testid={`available-model-${model.tool}-${model.model}`}
      data-checked={checked || undefined}
      className={cn(
        'rounded-lg border px-3 py-2.5',
        checked && 'border-primary/60 bg-primary/5',
        disabled && 'bg-muted/30',
      )}
    >
      <label
        className={cn(
          'flex items-center gap-3',
          disabled ? 'cursor-default' : 'cursor-pointer',
        )}
      >
        <Checkbox
          aria-label={t('agents.display.select', { name: modelName(model) })}
          checked={checked}
          disabled={disabled || selection.pending}
          onCheckedChange={(next) => selection.onSelect(model, next === true)}
          data-testid={`available-model-select-${model.tool}-${model.model}`}
        />
        <div className='min-w-0 flex-1'>
          {/* The group names the tool. OpenCode and Pi rows name the model without it and show the whole id with
              the provider below, since two providers can offer one model; the others keep their name and reported
              id. */}
          <div className='truncate font-medium'>
            <span className='text-muted-foreground'>
              {TOOL_LABELS[model.tool as AgentTool]} /{' '}
            </span>
            <span>
              {qualified
                ? modelLabel(model.tool, model.model)
                : modelName(model)}
            </span>
          </div>
          <div className='flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground'>
            <span
              className={
                qualified
                  ? 'font-mono break-words [overflow-wrap:anywhere]'
                  : undefined
              }
            >
              {qualified
                ? normalizeModel(model.tool, model.model)
                : model.model}
            </span>
            {model.recommended ? (
              <span>{t('agents.available.recommended')}</span>
            ) : null}
            <span>
              {t('agents.available.runners', { count: model.runners.ready })}
            </span>
          </div>
        </div>
        {model.availability !== groupStatus ? (
          <AgTag tone={STATUS_TONE[model.availability]}>
            {t(`agents.available.status.${model.availability}`)}
          </AgTag>
        ) : null}
        {added ? (
          <AgTag tone='neutral'>{t('agents.available.added')}</AgTag>
        ) : null}
      </label>
      {checked ? (
        <Field
          className='mt-3 pl-7'
          data-invalid={missing || error ? true : undefined}
        >
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <FieldLabel htmlFor={id} className='text-xs text-muted-foreground'>
              {t('agents.columns.goodAt')}
            </FieldLabel>
            <GoodAtTemplates
              value={goodAt}
              onChange={(value) => selection.onDraftChange(key, value)}
              disabled={selection.pending}
            />
          </div>
          <Textarea
            id={id}
            rows={2}
            disabled={selection.pending}
            value={goodAt}
            onChange={(event) =>
              selection.onDraftChange(key, event.target.value)
            }
            aria-invalid={missing ? true : undefined}
            placeholder={t('agents.available.goodAtNeeded')}
            data-testid={`available-model-good-at-${model.tool}-${model.model}`}
          />
          {error ? (
            <FieldError
              data-testid={`available-model-error-${model.tool}-${model.model}`}
            >
              {error}
            </FieldError>
          ) : missing ? (
            <FieldError>{t('agents.enable.goodAtRequired')}</FieldError>
          ) : null}
        </Field>
      ) : null}
    </div>
  );
}
