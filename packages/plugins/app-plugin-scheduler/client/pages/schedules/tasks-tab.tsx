/**
 * The Tasks tab: a banner for the tasks whose latest run failed, four totals that also filter, the task type as
 * segments, a status select and a search, and every task with its rule, next and last run and what can be done with it.
 * Every task is read-only by default; the controls show only where its code and the reader's permission allow them.
 */
import { useLocale } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  CalendarClockIcon,
  ChevronRightIcon,
  SearchIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import type {
  ScheduleCounts,
  ScheduleView,
  ScheduleVisibility,
} from '../../lib/api.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import { useCronDescriber } from '../../lib/cron.js';
import {
  describeRule,
  formatFullTime,
  formatRelative,
  formatTime,
  isCommonCron,
  ruleExpression,
} from '../../lib/format.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import {
  matchesSearch,
  matchesState,
  needsAttention,
  nextToRun,
  STATE_FILTERS,
  type StateFilter,
} from '../../lib/schedule-state.js';
import { reasonText } from './occurrence-text.js';
import {
  ResetButton,
  Rich,
  Segments,
  StatusTag,
  VisibilityTag,
} from './parts.js';
import { ScheduleActions } from './schedule-actions.js';

type VisibilityFilter = 'all' | ScheduleVisibility;

/** The link that opens a task's detail, keeping the rest of the page's URL as it is. */
function scheduleHref(id: string): string {
  return `?schedule=${encodeURIComponent(id)}`;
}

export interface TasksTabProps {
  readonly schedules: readonly ScheduleView[];
  readonly counts: ScheduleCounts;
  readonly now: number;
  readonly canManage: boolean;
  readonly onOpen: (id: string) => void;
  readonly onChanged: () => void;
}

export function TasksTab({
  schedules,
  counts,
  now,
  canManage,
  onOpen,
  onChanged,
}: TasksTabProps): ReactElement {
  const { t } = useSchedulerTranslation();
  const { locale } = useLocale();
  const isPhone = useIsPhone();
  const [visibility, setVisibility] = useState<VisibilityFilter>('all');
  const [state, setState] = useState<StateFilter>('all');
  const [search, setSearch] = useState('');
  if (schedules.length === 0) return <EmptySchedules />;
  const failing = schedules.filter(needsAttention);
  const next = nextToRun(schedules);
  const shown = schedules.filter(
    (schedule) =>
      (visibility === 'all' || schedule.visibility === visibility) &&
      matchesState(schedule, state) &&
      matchesSearch(schedule, search),
  );
  const filtered = visibility !== 'all' || state !== 'all' || search !== '';
  const filterCount =
    (visibility !== 'all' ? 1 : 0) + (state !== 'all' ? 1 : 0);
  const visibilityOptions = [
    {
      value: 'all' as const,
      label: t('tasks.segments.all'),
      count: counts.all,
    },
    {
      value: 'business' as const,
      label: t('tasks.segments.business'),
      count: counts.business,
    },
    {
      value: 'system' as const,
      label: t('tasks.segments.system'),
      count: counts.system,
    },
  ];
  const stateItems = STATE_FILTERS.map((value) => ({
    value,
    label: t(`tasks.state.${value}`),
  }));
  return (
    <div className='space-y-4'>
      {failing.length > 0 ? (
        <AttentionBanner schedules={failing} onOpen={onOpen} />
      ) : null}
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <Kpi
          active={state === 'all'}
          onClick={() => setState('all')}
          label={t('tasks.kpi.all')}
          value={counts.all}
          sub={t('tasks.kpi.allSub', {
            business: counts.business,
            system: counts.system,
          })}
        />
        <Kpi
          active={state === 'enabled'}
          onClick={() => setState('enabled')}
          label={t('tasks.kpi.enabled')}
          value={counts.enabled}
          sub={t('tasks.kpi.enabledSub', { paused: counts.paused })}
        />
        <Kpi
          active={state === 'attention'}
          onClick={() => setState('attention')}
          label={t('tasks.kpi.attention')}
          value={counts.attention}
          danger={counts.attention > 0}
          sub={
            counts.attention > 0
              ? t('tasks.kpi.attentionSub')
              : t('tasks.kpi.healthy')
          }
        />
        <Kpi
          onClick={next ? () => onOpen(next.id) : undefined}
          label={t('tasks.kpi.next')}
          value={
            next
              ? (formatRelative(next.nextRunAt, locale, now) ?? '')
              : t('tasks.kpi.nextNone')
          }
          small
          sub={next?.title ?? ''}
        />
      </div>
      {isPhone ? (
        <div className='flex items-center gap-2'>
          <div className='relative min-w-0 flex-1'>
            <SearchIcon className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              type='search'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('tasks.search')}
              aria-label={t('tasks.search')}
              className='pl-8'
            />
          </div>
          <MobileFilterSheet
            title={t('page.filters')}
            count={filterCount}
            clearLabel={t('page.reset')}
            onClear={() => {
              setVisibility('all');
              setState('all');
              setSearch('');
            }}
          >
            <MobileFilterField label={t('tasks.segments.label')}>
              <Segments
                label={t('tasks.segments.label')}
                value={visibility}
                onChange={setVisibility}
                options={visibilityOptions}
              />
            </MobileFilterField>
            <MobileFilterField label={t('tasks.state.label')}>
              <Select
                items={stateItems}
                value={state}
                onValueChange={(value) => {
                  if (value) setState(value);
                }}
              >
                <SelectTrigger
                  aria-label={t('tasks.state.label')}
                  className='w-full font-normal'
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATE_FILTERS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`tasks.state.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
      ) : (
        <div className='flex flex-wrap items-center gap-2'>
          <Segments
            label={t('tasks.segments.label')}
            value={visibility}
            onChange={setVisibility}
            options={visibilityOptions}
          />
          <Select
            items={stateItems}
            value={state}
            onValueChange={(value) => {
              if (value) setState(value);
            }}
          >
            <SelectTrigger
              aria-label={t('tasks.state.label')}
              className='font-normal'
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATE_FILTERS.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`tasks.state.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {filtered ? (
            <ResetButton
              onClick={() => {
                setVisibility('all');
                setState('all');
                setSearch('');
              }}
            />
          ) : null}
          <div className='relative w-full sm:ml-auto sm:w-72'>
            <SearchIcon className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              type='search'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('tasks.search')}
              aria-label={t('tasks.search')}
              className='pl-8'
            />
          </div>
        </div>
      )}
      <TaskTable
        schedules={shown}
        now={now}
        canManage={canManage}
        onOpen={onOpen}
        onChanged={onChanged}
      />
      <p className='text-xs text-muted-foreground'>
        <Rich text={t('tasks.note')} />
      </p>
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  active = false,
  danger = false,
  small = false,
  onClick,
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly sub: string;
  readonly active?: boolean;
  readonly danger?: boolean;
  readonly small?: boolean;
  readonly onClick?: () => void;
}): ReactElement {
  return (
    <button
      type='button'
      disabled={!onClick}
      aria-pressed={onClick ? active : undefined}
      onClick={onClick}
      className={cn(
        'rounded-xl border bg-card p-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:cursor-pointer enabled:hover:bg-muted/40 disabled:cursor-default',
        active && 'border-foreground/60 ring-1 ring-foreground/20',
      )}
    >
      <div className='text-xs text-muted-foreground'>{label}</div>
      <div
        className={cn(
          'mt-1 font-semibold tabular-nums',
          small ? 'text-base' : 'text-2xl',
          danger && 'text-destructive',
        )}
      >
        {value}
      </div>
      <div className='mt-1 truncate text-xs text-muted-foreground'>{sub}</div>
    </button>
  );
}

function AttentionBanner({
  schedules,
  onOpen,
}: {
  readonly schedules: readonly ScheduleView[];
  readonly onOpen: (id: string) => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const first = schedules[0];
  const reason = reasonText(t, first.lastRun?.reason);
  return (
    <div
      role='alert'
      className='flex flex-col gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between'
    >
      <div className='flex min-w-0 items-start gap-2'>
        <TriangleAlertIcon className='mt-0.5 size-4 shrink-0 text-destructive' />
        <span className='min-w-0'>
          <strong className='font-medium'>
            {t('tasks.attention.title', { count: schedules.length })}
          </strong>{' '}
          <span className='text-muted-foreground'>
            {reason
              ? t('tasks.attention.first', { title: first.title, reason })
              : first.title}
          </span>
        </span>
      </div>
      <Link
        to={scheduleHref(first.id)}
        onClick={(event) => {
          event.preventDefault();
          onOpen(first.id);
        }}
        className='inline-flex shrink-0 items-center gap-1 font-medium text-destructive underline-offset-4 hover:underline'
      >
        {t('tasks.attention.open')}
        <ChevronRightIcon className='size-4' />
      </Link>
    </div>
  );
}

function TaskTable({
  schedules,
  now,
  canManage,
  onOpen,
  onChanged,
}: {
  readonly schedules: readonly ScheduleView[];
  readonly now: number;
  readonly canManage: boolean;
  readonly onOpen: (id: string) => void;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const { locale } = useLocale();
  const describer = useCronDescriber(
    schedules.some((schedule) => schedule.cron && !isCommonCron(schedule.cron)),
  );
  return (
    <div className='overflow-hidden rounded-xl border'>
      <Table>
        <TableHeader>
          <TableRow className='bg-muted/40 hover:bg-muted/40'>
            <TableHead>{t('tasks.columns.task')}</TableHead>
            <TableHead>{t('tasks.columns.rule')}</TableHead>
            <TableHead>{t('tasks.columns.next')}</TableHead>
            <TableHead>{t('tasks.columns.last')}</TableHead>
            <TableHead className='text-right'>
              {t('tasks.columns.actions')}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {schedules.length === 0 ? (
            <TableRow className='hover:bg-transparent'>
              <TableCell
                colSpan={5}
                className='py-8 text-center text-muted-foreground'
              >
                {t('tasks.noMatch')}
              </TableCell>
            </TableRow>
          ) : (
            schedules.map((schedule) => (
              <TableRow
                key={schedule.id}
                className='cursor-pointer'
                onClick={() => onOpen(schedule.id)}
              >
                <TableCell className='max-w-96'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <Link
                      to={scheduleHref(schedule.id)}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        onOpen(schedule.id);
                      }}
                      className='font-medium underline-offset-4 hover:underline focus-visible:underline'
                    >
                      {schedule.title}
                    </Link>
                    <VisibilityTag visibility={schedule.visibility} />
                  </div>
                  <div className='mt-0.5 truncate font-mono text-xs text-muted-foreground'>
                    {schedule.scope} · {schedule.jobName}
                  </div>
                </TableCell>
                <TableCell>
                  <div className='whitespace-nowrap'>
                    {describeRule(schedule, t, locale, describer)}
                  </div>
                  <div className='font-mono text-xs text-muted-foreground'>
                    {ruleExpression(schedule)}
                    {schedule.cron ? ` · ${schedule.timezone}` : ''}
                  </div>
                </TableCell>
                <TableCell
                  className='whitespace-nowrap'
                  title={formatFullTime(schedule.nextRunAt, locale)}
                >
                  {schedule.scheduleStatus === 'active' ? (
                    (formatTime(schedule.nextRunAt, locale, new Date(now)) ??
                    t('page.none'))
                  ) : (
                    <span className='text-muted-foreground'>
                      {t(`scheduleStatus.${schedule.scheduleStatus}`)}
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  {schedule.lastRun ? (
                    <>
                      <div className='flex items-center gap-1.5 whitespace-nowrap'>
                        <StatusTag status={schedule.lastRun.status} />
                        <span
                          className='text-xs text-muted-foreground'
                          title={formatFullTime(schedule.lastRunAt, locale)}
                        >
                          {formatRelative(
                            schedule.lastRun.finishedAt ?? schedule.lastRunAt,
                            locale,
                            now,
                          )}
                        </span>
                      </div>
                      {schedule.lastRun.reason ? (
                        <div className='mt-0.5 max-w-48 truncate text-xs text-muted-foreground'>
                          {reasonText(t, schedule.lastRun.reason)}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <span className='text-xs text-muted-foreground'>
                      {t('tasks.neverRan')}
                    </span>
                  )}
                </TableCell>
                <TableCell
                  className='text-right'
                  onClick={(event) => event.stopPropagation()}
                >
                  <ScheduleActions
                    schedule={schedule}
                    canManage={canManage}
                    onChanged={onChanged}
                    compact
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function EmptySchedules(): ReactElement {
  const { t } = useSchedulerTranslation();
  return (
    <Empty className='border'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <CalendarClockIcon />
        </EmptyMedia>
        <EmptyTitle>{t('empty.title')}</EmptyTitle>
        <EmptyDescription>
          <Rich text={t('empty.description')} />
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
