/**
 * The node list of the flow tab: every handling, start and CC step, grouped by condition branch and by the container
 * step that holds them, with a People column,
 * a search and a filter for steps missing people. Approvals Pro adds its events column and replacing people.
 */
import { cn } from 'cn';
import { GitBranch, Search, TriangleAlert } from 'lucide-react';
import {
  Fragment,
  useCallback,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { useIsMobile } from '#hooks/use-mobile';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { PackageText } from '../lib/package-text.js';
import { recipientSummary, settlementLabel } from '../lib/flow-describe.js';
import { useApprovalSlots, type FlowDescriber } from '../extensions/slots.js';
import { useFlowDescribers } from '../hooks/use-flow-describers.js';
import { TypeChip } from '../components/flow-diagram/node-visuals.js';
import type { FlowRoleMembers } from '../components/flow-diagram/flow-diagram.js';
import type { ApprovalProblem } from '../../shared/definition.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import type { Flow } from './flow-model.js';
import {
  peopleState,
  peopleSteps,
  type PeopleState,
  type PeopleStep,
} from './people-steps.js';

const listColumns = (events: boolean) => ({
  gridTemplateColumns: events
    ? 'minmax(0, 1.3fr) minmax(0, 1fr) minmax(4rem, .55fr) 3.5rem'
    : 'minmax(0, 1.3fr) minmax(0, 1fr) minmax(4rem, .55fr)',
});

function PeopleSummary({
  step,
  state,
  roleTitle,
  describers,
}: {
  step: PeopleStep;
  state: PeopleState;
  roleTitle: (key: string) => string;
  describers: readonly FlowDescriber[];
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  if (step.allUsers)
    return <span className='text-xs'>{t('admin.start.allUsers')}</span>;
  const people = step.users ? step.people : [];
  const relative = step.applicant ? 'applicant' : undefined;
  const custom =
    step.scope
      ?.filter((condition) => !['role', 'users'].includes(condition.type))
      .map(
        ({ type, params }) =>
          describers.reduce<string | undefined>(
            (found, { scopeLabel }) => found ?? scopeLabel?.(type, params),
            undefined,
          ) ?? type,
      ) ?? [];
  const summary = [
    ...(step.roles.length || people.length || relative || !custom.length
      ? [recipientSummary(t, step.roles, people, relative)]
      : []),
    ...custom,
  ].join(t('center.people.separator'));
  const detail = [
    ...step.roles.filter(Boolean).map(roleTitle),
    ...people.map((person) => person.nickname),
  ].join(t('center.people.separator'));
  return (
    <span className='grid min-w-0 gap-0.5 text-xs'>
      {state !== 'missing' && <span>{summary}</span>}
      {detail && (
        <span className='truncate text-muted-foreground' title={detail}>
          {detail}
        </span>
      )}
      {(state === 'missing' || state === 'roleEmpty') && (
        <Badge
          variant='secondary'
          className='h-5 gap-1 bg-(--status-warning-background) px-1.5 text-xs font-normal text-(--status-warning)'
        >
          <TriangleAlert aria-hidden className='size-3' />
          {t(`admin.designerView.state_${state}`)}
        </Badge>
      )}
    </span>
  );
}

export interface FlowListViewProps {
  readonly flow: Flow | undefined;
  readonly env: ApprovalEnvView | undefined;
  readonly text: PackageText;
  readonly selected: string | undefined;
  readonly onSelect: (key: string | undefined) => void;
  readonly roleTitle: (key: string) => string;
  readonly roleMembers?: (key: string) => FlowRoleMembers | undefined;
  /** The titles of the form's fields, for people read from the form. */
  readonly fieldTitle?: ((name: string) => string) | undefined;
  readonly problems?: ReadonlyMap<string, readonly ApprovalProblem[]>;
  /** Whether a step has its own page, marked beside its name. */
  readonly customPage?: (key: string) => boolean;
  /** A step's events; without it the list has no events column. */
  readonly events?: (key: string) => ReactNode;
  /** Shown under a step's people, such as that this environment changed them. */
  readonly peopleMark?: (key: string) => ReactNode;
  /** Actions at the end of the toolbar, such as replacing people. */
  readonly actions?: ReactNode;
}

/**
 * The steps as a list (ui.md 5.4): every handling, start and CC step, grouped by condition branch, with who handles it
 * and how several decide, a search and a filter for steps missing people. Choosing a row selects the step.
 */
export function FlowListView({
  flow,
  env,
  text,
  selected,
  onSelect,
  roleTitle,
  roleMembers,
  fieldTitle,
  problems,
  customPage,
  events,
  peopleMark,
  actions,
}: FlowListViewProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const errorMark = (key: string) =>
    problems?.get(key)?.some((problem) => problem.level === 'error') ? (
      <span
        title={t('admin.designerView.errors')}
        aria-label={t('admin.designerView.errors')}
        className='size-1.5 shrink-0 rounded-full bg-destructive'
      />
    ) : null;
  const flowDescribers = useFlowDescribers(fieldTitle);
  const { nodeTypes } = useApprovalSlots();
  const mobile = useIsMobile();
  const members = useCallback(
    (key: string) => roleMembers?.(key),
    [roleMembers],
  );
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'missing'>('all');

  const steps = useMemo(
    () => (flow ? peopleSteps(t, flow, env, text, nodeTypes) : []),
    [flow, t, env, text, nodeTypes],
  );
  const states = useMemo(
    () => new Map(steps.map((step) => [step.key, peopleState(step, members)])),
    [steps, members],
  );
  const missingCount = useMemo(
    () =>
      steps.filter((step) => {
        const state = states.get(step.key);
        return state === 'missing' || state === 'roleEmpty';
      }).length,
    [steps, states],
  );
  const filtered = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    return steps.filter((step) => {
      const state = states.get(step.key);
      if (filter === 'missing' && state !== 'missing' && state !== 'roleEmpty')
        return false;
      if (!needle) return true;
      const haystack = [
        step.name,
        step.key,
        step.branch ?? '',
        step.container?.name ?? '',
        ...step.roles.map((role) => `${role} ${roleTitle(role)}`),
        ...(step.users ? step.people.map((person) => person.nickname) : []),
        ...step.roles.flatMap((role) =>
          (members(role)?.people ?? []).map((person) => person.nickname),
        ),
      ]
        .join(' ')
        .toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }, [steps, states, filter, q, roleTitle, members]);

  if (!flow)
    return (
      <p className='p-4 text-sm text-destructive'>
        {t('admin.designerView.unreadable')}
      </p>
    );

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex flex-wrap items-center gap-2 border-b bg-muted/20 px-4 py-2.5'>
        <label className='relative min-w-44 flex-1 sm:max-w-xs'>
          <Search
            aria-hidden
            className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground'
          />
          <Input
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder={t('admin.designerView.listSearch')}
            aria-label={t('admin.designerView.listSearch')}
            className='h-8 pl-8 text-sm'
          />
        </label>
        <div
          role='group'
          aria-label={t('admin.designerView.listPeopleCol')}
          className='inline-flex items-center gap-1'
        >
          <Button
            size='xs'
            variant={filter === 'all' ? 'secondary' : 'ghost'}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            {t('admin.designerView.listFilterAll', { count: steps.length })}
          </Button>
          <Button
            size='xs'
            variant={filter === 'missing' ? 'secondary' : 'ghost'}
            aria-pressed={filter === 'missing'}
            className={cn(
              missingCount > 0 &&
                filter !== 'missing' &&
                'text-(--status-warning)',
            )}
            onClick={() => setFilter('missing')}
          >
            {t('admin.designerView.listFilterMissing', { count: missingCount })}
          </Button>
        </div>
        <span aria-hidden className='flex-1' />
        {actions}
      </div>

      <div
        data-testid='flow-list-workspace'
        className={cn(
          'flex min-h-0 flex-1',
          mobile ? 'flex-col' : 'min-h-[40rem] flex-row',
        )}
      >
        <div
          className={cn('min-h-0 overflow-y-auto', !mobile && 'min-w-0 flex-1')}
        >
          {filtered.length === 0 ? (
            <p className='p-6 text-center text-sm text-muted-foreground'>
              {t('admin.designerView.listNoMatches')}
            </p>
          ) : (
            <div className='divide-y'>
              {!mobile ? (
                // Marked as a table heading so that the application's table style applies to this grid too.
                <div
                  data-slot='table-head'
                  style={listColumns(Boolean(events))}
                  className='grid h-12 items-center gap-2 bg-hover px-3 text-sm font-semibold text-foreground'
                >
                  <span className='min-w-0 flex-1'>
                    {t('admin.layout.steps')}
                  </span>
                  <span>{t('admin.designerView.listPeopleCol')}</span>
                  <span>{t('admin.designerView.listModeCol')}</span>
                  {events ? (
                    <span className='text-center'>
                      {t('admin.tabs.events')}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {filtered.map((step, index) => {
                const prevBranch =
                  index > 0 ? filtered[index - 1]?.branch : undefined;
                const showBranchHeader =
                  step.branch !== undefined && step.branch !== prevBranch;
                const { container } = step;
                const showContainer =
                  container &&
                  container.key !== filtered[index - 1]?.container?.key;
                const childLabel =
                  container &&
                  nodeTypes
                    .find((item) => item.type === container.type)
                    ?.container?.branchLabel(container.config, container.index);
                const state = states.get(step.key) ?? 'set';
                const isSelected = selected === step.key;
                const custom = customPage?.(step.key) ?? false;
                return (
                  <Fragment key={step.key}>
                    {showBranchHeader ? (
                      <div className='flex items-center gap-1.5 bg-chart-3/5 px-3 py-1.5 text-xs font-medium text-chart-3'>
                        <GitBranch aria-hidden className='size-3.5 shrink-0' />
                        <span className='truncate'>{step.branch}</span>
                      </div>
                    ) : null}
                    {showContainer ? (
                      // A container has no people of its own, so its heading is what selects it here.
                      <button
                        type='button'
                        data-step={container.key}
                        aria-current={
                          selected === container.key ? 'true' : undefined
                        }
                        onClick={() => onSelect(container.key)}
                        className={cn(
                          'flex w-full items-center gap-2 bg-muted/40 px-3 py-1.5 text-left text-xs font-medium transition-colors hover:bg-hover focus-visible:bg-muted focus-visible:outline-none',
                          step.branch && 'pl-5.5',
                          selected === container.key &&
                            'bg-accent text-primary hover:bg-accent',
                        )}
                      >
                        <TypeChip type={container.type} size='sm' />
                        <span className='truncate'>{container.name}</span>
                        {errorMark(container.key)}
                      </button>
                    ) : null}
                    <button
                      type='button'
                      data-step={step.key}
                      style={mobile ? undefined : listColumns(Boolean(events))}
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => onSelect(step.key)}
                      className={cn(
                        'relative grid w-full items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-hover focus-visible:bg-muted/60 focus-visible:outline-none',
                        mobile && 'grid-cols-1 gap-1.5',
                        isSelected &&
                          'bg-accent text-accent-foreground hover:bg-accent',
                      )}
                    >
                      {isSelected ? (
                        <span
                          aria-hidden
                          className='absolute inset-y-0 left-0 w-1 bg-primary'
                        />
                      ) : null}
                      <span
                        className={cn(
                          'flex min-w-0 flex-1 items-center gap-2',
                          step.branch && 'pl-2.5',
                          container && (step.branch ? 'pl-7.5' : 'pl-5'),
                        )}
                      >
                        <TypeChip type={step.type} size='sm' />
                        <span className='min-w-0 flex-1'>
                          <span className='flex items-center gap-1.5'>
                            <span
                              className={cn(
                                'truncate text-sm',
                                isSelected
                                  ? 'font-semibold text-primary'
                                  : 'font-medium',
                              )}
                            >
                              {step.name}
                            </span>
                            {errorMark(step.key)}
                            {custom ? (
                              <span
                                title={t('admin.layout.custom')}
                                aria-label={t('admin.layout.custom')}
                                className='size-1.5 shrink-0 rounded-full bg-primary'
                              />
                            ) : null}
                          </span>
                          <span className='block truncate font-mono text-xs text-muted-foreground'>
                            {step.key}
                          </span>
                          {childLabel ? (
                            <span className='block truncate text-xs text-muted-foreground'>
                              {childLabel}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <span className='grid min-w-0 justify-items-start gap-1'>
                        <PeopleSummary
                          step={step}
                          state={state}
                          roleTitle={roleTitle}
                          describers={flowDescribers}
                        />
                        {peopleMark?.(step.key)}
                      </span>
                      <span className='text-xs'>
                        {step.node
                          ? settlementLabel(t, step.node, flowDescribers)
                          : '—'}
                      </span>
                      {events ? (
                        <span className='flex justify-center'>
                          {events(step.key)}
                        </span>
                      ) : null}
                    </button>
                  </Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
