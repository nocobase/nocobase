import { actionAccess } from '@nocobase/authorization/core';
/**
 * Route `/usage`: what Chat Agent turns and Coding Agent runs used and what they cost at the current model prices, over
 * a date range (the last 30 days by default). Key figures sit on top (estimated cost with how much of it is priced,
 * runs and turns, tokens with the cache hit rate, and the other model use); below them a daily chart of tokens or
 * cost, stacked by the top agents or models when grouped by them (`series`), and the table summed by agent, the
 * person who woke it, the group of its subject (a project, as the application names it), its subject, day, model,
 * source (model service or coding tool) or agent type, with a totals row and CSV or JSON export. One toolbar holds the
 * range, the agent type, agent, person and group filters (the group only when the application has groups), a reset,
 * and the grouping; all live in the URL (`groupBy`, agent by default). Who reads `agents.prices` (Usage · view) also
 * has the Prices tab (`?tab=prices`, `prices/`), where the prices costs are worked out from are read and, with
 * manage, set.
 *
 * The page stands behind `agents.prices` read, and its API counts every run and turn only for that reader (`GET
 * agents/usage`), other people's conversations unnamed; anyone else sees the runs they started or own, on subjects
 * they may see. Below the runs, the same reader also sees the application's other model use of the range and the Chat
 * conversations recorded before turns counted as runs (`GET agents/usage/models`, `other-use.tsx`).
 */
import { ListNoResults, useHasRoute } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import {
  keepPreviousData,
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ChartColumnIcon,
  CircleDollarSignIcon,
  DownloadIcon,
  RotateCcwIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';

import type { AgentName } from '../../../shared/agents.js';
import {
  ONLINE_TOOL,
  USAGE_AGENT_TYPES,
  USAGE_GROUP_BYS,
  parseUsageSourceKey,
  type ModelUsageReport,
  type UsageGroupBy,
  type UsageQuery,
  type UsageReport,
  type UsageRow,
} from '../../../shared/reports.js';
import { agentsKeys } from '../../api/keys.js';
import {
  AgListError,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { useFirstLoadFailure } from '../../hooks/use-first-load-failure.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { RefreshButton } from '../../components/refresh-button.js';
import {
  Combobox,
  ComboboxTrigger,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
} from '../../components/ui/combobox.js';
import { Badge } from '../../components/ui/badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import type { ChartConfig } from '../../components/ui/chart.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Spinner } from '../../components/ui/spinner.js';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import { useAgentsMount } from '../../mount.js';
import { useText, useVocabulary } from '../../hooks/use-vocabulary.js';
import {
  STACKED_GROUP_BYS,
  cacheHitRate,
  defaultRange,
  formatAmount,
  formatCost,
  formatDuration,
  formatTokens,
  modelUseTotals,
  readAgentType,
  readGroup,
  rowLink,
  tokenCount,
  usageChart,
  usageCsv,
  type ChartMetric,
} from './model.js';
import { ChartArea } from './chart-area.js';
import { DateRangePicker } from './date-range-picker.js';
import { LegacyChatUse, OtherModelUse } from './other-use.js';
import { PricesPanel } from './prices/index.js';

const ALL = '__all__';

const COLUMNS = [
  'runs',
  'duration',
  'input',
  'output',
  'cacheRead',
  'cacheWrite',
  'cost',
] as const;

interface Option {
  readonly id: string;
  readonly name: string;
  /** Read beside the name: the agent's type, and whether it was removed. */
  readonly badges?: readonly string[];
}

/** The URL parameters of the filters `Reset filters` clears. */
const FILTERS = ['type', 'agent', 'person', 'group'] as const;
const NO_FILTERS: Readonly<Record<string, null>> = Object.fromEntries(
  FILTERS.map((name) => [name, null]),
);

function useParams(): [
  UsageQuery & { readonly from: string; readonly to: string },
  (changes: Readonly<Record<string, string | null>>) => void,
] {
  const [params, setParams] = useSearchParams();
  const fallback = defaultRange();
  const text = (name: string) => params.get(name) || undefined;
  const value = {
    from: text('from') ?? fallback.from,
    to: text('to') ?? fallback.to,
    groupBy: readGroup(params.get('groupBy')),
    // The chart stacks the top agents or models, so it needs each day by group.
    ...(STACKED_GROUP_BYS.includes(readGroup(params.get('groupBy')))
      ? { series: true }
      : {}),
    ...(text('group') ? { groupId: text('group') } : {}),
    ...(readAgentType(params.get('type'))
      ? { agentType: readAgentType(params.get('type'))! }
      : {}),
    ...(text('agent') ? { agentId: text('agent') } : {}),
    ...(text('person') ? { userId: text('person') } : {}),
  };
  const update = (changes: Readonly<Record<string, string | null>>) => {
    const next = new URLSearchParams(params);
    for (const [name, change] of Object.entries(changes))
      if (change) next.set(name, change);
      else next.delete(name);
    setParams(next, { replace: true });
  };
  return [value, update];
}

function PersonFilter({
  value,
  onChange,
  className,
}: {
  readonly value: string | undefined;
  readonly onChange: (value: string | null) => void;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const selected = useQuery({
    queryKey: [...agentsKeys.users, 'selection', value],
    enabled: !!value,
    queryFn: () => api.userPage({ id: value! }),
  });
  const people = useInfiniteQuery({
    queryKey: [...agentsKeys.users, 'search', q],
    enabled: open,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      api.userPage({ q, ...(pageParam ? { pageToken: pageParam } : {}) }),
    getNextPageParam: (last) =>
      typeof last.meta?.nextPageToken === 'string'
        ? last.meta.nextPageToken
        : undefined,
  });
  const all = t('usage.filters.allPeople');
  const label = t('usage.filters.person');
  const items = [
    { id: ALL, name: all },
    ...(people.data?.pages.flatMap((page) => page.data) ?? []),
  ];
  return (
    <Combobox<string>
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQ('');
      }}
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? null : next)}
      filter={null}
      onInputValueChange={setQ}
    >
      <ComboboxTrigger
        aria-label={label}
        render={
          <Button
            variant='outline'
            className={
              className ??
              'w-full justify-between font-normal sm:w-fit sm:max-w-64 sm:min-w-44'
            }
          />
        }
      >
        <span className='truncate'>
          {value ? (selected.data?.data[0]?.name ?? value) : all}
        </span>
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput
          aria-label={label}
          placeholder={label}
          showTrigger={false}
        />
        <ComboboxList>
          {items.map((item) => (
            <ComboboxItem key={item.id} value={item.id}>
              {item.name}
            </ComboboxItem>
          ))}
        </ComboboxList>
        {people.hasNextPage && (
          <Button
            className='w-full'
            variant='ghost'
            disabled={people.isFetchingNextPage}
            onClick={() => void people.fetchNextPage()}
          >
            {t('agents.loadMore')}
          </Button>
        )}
      </ComboboxContent>
    </Combobox>
  );
}

function OptionSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
  className,
}: {
  readonly label: string;
  readonly allLabel: string;
  readonly options: readonly Option[];
  readonly value: string | undefined;
  readonly onChange: (value: string | null) => void;
  readonly className?: string;
}): ReactElement {
  const items: { value: string; label: string; badges?: readonly string[] }[] =
    [
      { value: ALL, label: allLabel },
      ...options.map((option) => ({
        value: option.id,
        label: option.name,
        badges: option.badges,
      })),
    ];
  if (value && !items.some((item) => item.value === value))
    items.push({ value, label: value });
  return (
    <Select
      items={items}
      value={value ?? ALL}
      onValueChange={(next: string | null) =>
        onChange(!next || next === ALL ? null : next)
      }
    >
      <SelectTrigger
        className={className ?? 'w-full sm:w-fit sm:max-w-64 sm:min-w-44'}
        aria-label={label}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            <span className='flex min-w-0 items-center gap-1.5'>
              <span className='truncate'>{item.label}</span>
              {item.badges?.map((badge) => (
                <Badge key={badge} variant='outline' className='shrink-0'>
                  {badge}
                </Badge>
              ))}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The badges an agent reads with: Chat or Coding, and Deleted once removed. */
function useAgentBadges(): (agent: AgentName | undefined) => string[] {
  const { t } = useTranslation();
  return (agent) =>
    agent
      ? [
          t(
            agent.type === 'chat'
              ? 'agents.kinds.badgeChat'
              : 'agents.kinds.badgeCoding',
          ),
          ...(agent.deleted ? [t('usage.agentDeleted')] : []),
        ]
      : [];
}

/**
 * The toolbar: the range, the agent type, agent, person and group filters (the group only when the application's
 * subjects have groups in the range), Reset filters once any is set, and on the right the grouping and the export.
 * On a phone the controls fall into two columns.
 */
function Toolbar({
  params,
  update,
  groupTitle,
  groupLabel,
  fetching,
  unmatched,
  exportReport,
}: {
  readonly params: ReturnType<typeof useParams>[0];
  readonly update: ReturnType<typeof useParams>[1];
  readonly groupTitle: string;
  readonly groupLabel: (group: UsageGroupBy) => string;
  readonly fetching: boolean;
  /** No use matches the filters: the message below offers to clear them. */
  readonly unmatched: boolean;
  readonly exportReport: ((format: 'csv' | 'json') => void) | null;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const badges = useAgentBadges();
  const isPhone = useIsPhone();
  const groups = useQuery({
    queryKey: agentsKeys.usageGroups(params.from, params.to),
    queryFn: () => api.usageGroups({ from: params.from, to: params.to }),
  });
  const agents = useQuery({
    queryKey: agentsKeys.agentNames,
    queryFn: () => api.agentNames(),
  });
  const groupBy = params.groupBy ?? 'agent';
  const groupings = USAGE_GROUP_BYS.map((group) => ({
    value: group,
    label: t('usage.groupByValue', { group: groupLabel(group) }),
  }));
  const types = USAGE_AGENT_TYPES.map((type) => ({
    id: type,
    name: t(type === ONLINE_TOOL ? 'agents.kinds.chat' : 'agents.kinds.coding'),
  }));
  const agentOptions = (agents.data ?? [])
    .filter(
      (agent) =>
        !params.agentType ||
        agent.type === (params.agentType === ONLINE_TOOL ? 'chat' : 'coding'),
    )
    .map((agent) => ({
      id: agent.id,
      name: agent.name,
      badges: badges(agent),
    }));
  const filterCount =
    (params.agentType ? 1 : 0) +
    (params.agentId ? 1 : 0) +
    (params.userId ? 1 : 0) +
    (params.groupId ? 1 : 0);
  const filtered = filterCount > 0;
  const hasGroups = (groups.data?.length ?? 0) > 0 || Boolean(params.groupId);
  const resetFilters = () => update(NO_FILTERS);
  if (isPhone) {
    return (
      <div className='flex items-center gap-2'>
        <div className='min-w-0 flex-1'>
          <DateRangePicker
            from={params.from}
            to={params.to}
            onChange={(range) => update(range)}
          />
        </div>
        {fetching ? (
          <Spinner
            className='size-4 shrink-0 text-muted-foreground'
            aria-label={t('common.loading')}
          />
        ) : null}
        <MobileFilterSheet
          title={t('common.filters')}
          count={filterCount}
          clearLabel={t('usage.filters.reset')}
          onClear={resetFilters}
        >
          <MobileFilterField label={t('usage.filters.agentType')}>
            <OptionSelect
              label={t('usage.filters.agentType')}
              allLabel={t('usage.filters.allTypes')}
              options={types}
              value={params.agentType}
              className='w-full'
              onChange={(value) => update({ type: value, agent: null })}
            />
          </MobileFilterField>
          <MobileFilterField label={t('usage.filters.agent')}>
            <OptionSelect
              label={t('usage.filters.agent')}
              allLabel={t('usage.filters.allAgents')}
              options={agentOptions}
              value={params.agentId}
              className='w-full'
              onChange={(value) => update({ agent: value })}
            />
          </MobileFilterField>
          <MobileFilterField label={t('usage.filters.person')}>
            <PersonFilter
              value={params.userId}
              className='w-full'
              onChange={(value) => update({ person: value })}
            />
          </MobileFilterField>
          {hasGroups ? (
            <MobileFilterField label={groupTitle}>
              <OptionSelect
                label={groupTitle}
                allLabel={t('usage.filters.allGroups', { group: groupTitle })}
                options={groups.data ?? []}
                value={params.groupId}
                className='w-full'
                onChange={(value) => update({ group: value })}
              />
            </MobileFilterField>
          ) : null}
          <MobileFilterField label={t('usage.groupBy')}>
            <Select
              items={groupings}
              value={groupBy}
              onValueChange={(next: string | null) => {
                if (next) update({ groupBy: next === 'agent' ? null : next });
              }}
            >
              <SelectTrigger className='w-full' aria-label={t('usage.groupBy')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                {USAGE_GROUP_BYS.map((group) => (
                  <SelectItem key={group} value={group}>
                    {groupLabel(group)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </MobileFilterField>
        </MobileFilterSheet>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={!exportReport}
            render={
              <Button
                variant='outline'
                size='icon'
                className='shrink-0'
                aria-label={t('usage.export.label')}
              />
            }
          >
            <DownloadIcon aria-hidden='true' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem onClick={() => exportReport?.('csv')}>
              {t('usage.export.csv')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportReport?.('json')}>
              {t('usage.export.json')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }
  return (
    <div className='grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center'>
      <div className='col-span-2 sm:col-auto'>
        <DateRangePicker
          from={params.from}
          to={params.to}
          onChange={(range) => update(range)}
        />
      </div>
      <OptionSelect
        label={t('usage.filters.agentType')}
        allLabel={t('usage.filters.allTypes')}
        options={types}
        value={params.agentType}
        onChange={(value) => update({ type: value, agent: null })}
      />
      <OptionSelect
        label={t('usage.filters.agent')}
        allLabel={t('usage.filters.allAgents')}
        options={agentOptions}
        value={params.agentId}
        onChange={(value) => update({ agent: value })}
      />
      <PersonFilter
        value={params.userId}
        onChange={(value) => update({ person: value })}
      />
      {hasGroups ? (
        <OptionSelect
          label={groupTitle}
          allLabel={t('usage.filters.allGroups', { group: groupTitle })}
          options={groups.data ?? []}
          value={params.groupId}
          onChange={(value) => update({ group: value })}
        />
      ) : null}
      {/* Without a match the message below the filters clears them. */}
      {filtered && !unmatched ? (
        <Button
          variant='ghost'
          className='justify-start sm:justify-center'
          onClick={resetFilters}
        >
          <RotateCcwIcon data-icon='inline-start' />
          {t('usage.filters.reset')}
        </Button>
      ) : null}
      <div className='col-span-2 flex items-center gap-2 sm:ml-auto'>
        {fetching ? (
          <Spinner
            className='size-4 shrink-0 text-muted-foreground'
            aria-label={t('common.loading')}
          />
        ) : null}
        <Select
          items={groupings}
          value={groupBy}
          onValueChange={(next: string | null) => {
            if (next) update({ groupBy: next === 'agent' ? null : next });
          }}
        >
          <SelectTrigger
            className='min-w-0 flex-1 sm:w-fit sm:max-w-64 sm:min-w-44 sm:flex-none'
            aria-label={t('usage.groupBy')}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
            {USAGE_GROUP_BYS.map((group) => (
              <SelectItem key={group} value={group}>
                {groupLabel(group)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={!exportReport}
            render={<Button variant='outline' />}
          >
            <DownloadIcon data-icon='inline-start' />
            {t('usage.export.label')}
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem onClick={() => exportReport?.('csv')}>
              {t('usage.export.csv')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportReport?.('json')}>
              {t('usage.export.json')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

/** What a row of `groupBy` reads as: its name, else its key as the page words it. */
function useRowText(groupBy: UsageGroupBy): (row: UsageRow) => string {
  const { t } = useTranslation();
  return (row) => {
    if (row.name) return row.name;
    if (!row.key)
      return t(groupBy === 'group' ? 'usage.noGroup' : 'usage.unknown');
    if (groupBy === 'agent' && row.key === ONLINE_TOOL)
      return t('usage.builtinChat');
    if (groupBy === 'model' || groupBy === 'tool') {
      const source = parseUsageSourceKey(groupBy, row.key);
      if (!source) return t('usage.unknown');
      const where =
        source.tool === ONLINE_TOOL
          ? (source.modelService ?? t('usage.onlineTool'))
          : t(`tools.${source.tool}`, { defaultValue: source.tool });
      return groupBy === 'tool' ? where : `${source.model ?? ''} · ${where}`;
    }
    // The Chat and Coding labels the Agent list shows: an online run is a Chat Agent's, a runner's a Coding Agent's.
    if (groupBy === 'type')
      return row.key === ONLINE_TOOL
        ? t('agents.kinds.badgeChat')
        : row.key === 'runner'
          ? t('agents.kinds.badgeCoding')
          : row.key;
    return row.key;
  };
}

const SERIES_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

/** Tokens or cost day by day over the range, stacked by the top groups when the report carries series. */
function TrendChart({
  report,
  groupBy,
}: {
  readonly report: UsageReport;
  readonly groupBy: UsageGroupBy;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const rowText = useRowText(groupBy);
  const priced = report.totals.cost !== null;
  const [chosen, setChosen] = useState<ChartMetric>('cost');
  const metric: ChartMetric = priced ? chosen : 'tokens';
  const chart = usageChart(report, metric);
  const names = new Map(report.rows.map((row) => [row.key, rowText(row)]));
  const config: ChartConfig = Object.fromEntries(
    chart.series.map((series, index) => [
      series.id,
      {
        label:
          series.id === 'total'
            ? t('usage.chart.total')
            : series.id === 'other'
              ? t('usage.chart.other')
              : (names.get(series.key ?? '') ?? series.key),
        color:
          series.id === 'other'
            ? 'var(--muted-foreground)'
            : (SERIES_COLORS[index % SERIES_COLORS.length] ?? 'var(--chart-1)'),
      },
    ]),
  );
  const format = (value: number): string =>
    metric === 'cost' && chart.currency
      ? formatAmount(value, chart.currency, locale)
      : formatTokens(value, locale);
  const dayLabel = (day: string): string =>
    new Intl.DateTimeFormat(locale, {
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
  return (
    <Card size='sm' className='min-w-0'>
      <CardHeader>
        <CardTitle>{t('usage.chart.title')}</CardTitle>
        <CardAction>
          <Tabs
            value={metric}
            onValueChange={(value) => setChosen(value as ChartMetric)}
          >
            <TabsList aria-label={t('usage.chart.metric')}>
              <TabsTrigger value='cost' disabled={!priced}>
                {t('usage.chart.cost')}
              </TabsTrigger>
              <TabsTrigger value='tokens'>
                {t('usage.chart.tokens')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartArea className='h-48'>
          {(charts) => (
            <charts.TrendBars
              chart={chart}
              config={config}
              format={format}
              dayLabel={dayLabel}
            />
          )}
        </ChartArea>
      </CardContent>
    </Card>
  );
}

function UsageTable({
  report,
  groupBy,
  groupLabel,
  agents,
}: {
  readonly report: UsageReport;
  readonly groupBy: UsageGroupBy;
  readonly groupLabel: string;
  readonly agents: ReadonlyMap<string, AgentName>;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { subjects } = useVocabulary();
  const { agentLink, agentRouteId } = useAgentsMount();
  const hasAgentPage = useHasRoute(agentRouteId);
  const badges = useAgentBadges();
  const linkToAgent =
    agentRouteId === undefined || hasAgentPage
      ? (key: string) => {
          // Only an agent of its own, still there, has a page to go to.
          const agent = agents.get(key);
          return agent && agent.hasPage && !agent.deleted
            ? agentLink(key)
            : null;
        }
      : () => null;
  const rowText = useRowText(groupBy);
  const tokens = (value: number) => formatTokens(value, locale);
  const label = (row: UsageRow): ReactElement => {
    const text = rowText(row);
    const link = rowLink(groupBy, row.key, subjects, linkToAgent);
    return (
      <span className='flex min-w-0 items-center gap-1.5'>
        {link ? (
          <Link to={link} className='truncate hover:underline'>
            {text}
          </Link>
        ) : (
          <span className='truncate'>{text}</span>
        )}
        {groupBy === 'agent'
          ? badges(agents.get(row.key)).map((badge) => (
              <Badge key={badge} variant='outline' className='shrink-0'>
                {badge}
              </Badge>
            ))
          : null}
      </span>
    );
  };
  const cells = (row: UsageRow) => (
    <>
      <TableCell className='text-right tabular-nums'>{row.runs}</TableCell>
      <TableCell className='text-right tabular-nums'>
        {formatDuration(row.durationMs, locale)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {tokens(row.inputTokens)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {tokens(row.outputTokens)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {tokens(row.cacheReadTokens)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {tokens(row.cacheWriteTokens)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {formatCost(row.cost, locale)}
      </TableCell>
    </>
  );
  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{groupLabel}</TableHead>
            {COLUMNS.map((column) => (
              <TableHead key={column} className='text-right'>
                {t(`usage.columns.${column}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TableRow key={row.key || 'none'}>
              <TableCell className='max-w-72 font-medium'>
                {label(row)}
              </TableCell>
              {cells(row)}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className='font-semibold'>{t('usage.total')}</TableCell>
            {cells(report.totals)}
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

/** The key figures of the range, from the report's totals and the other model use. */
function KeyFigures({
  report,
  otherUse,
}: {
  readonly report: UsageReport;
  readonly otherUse: ModelUsageReport | undefined;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { totals } = report;
  const rate = cacheHitRate(totals);
  const percent = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(value);
  const other = otherUse?.rows.length ? modelUseTotals(otherUse.rows) : null;
  const figures = [
    {
      key: 'cost',
      title: t('usage.kpi.cost'),
      value: formatCost(totals.cost, locale),
      note:
        totals.runs > 0
          ? t('usage.kpi.coverage', {
              priced: totals.pricedRuns,
              total: totals.runs,
            })
          : null,
    },
    {
      key: 'runs',
      title: t('usage.kpi.runs'),
      value: new Intl.NumberFormat(locale).format(totals.runs),
      note:
        totals.durationMs > 0
          ? t('usage.kpi.duration', {
              duration: formatDuration(totals.durationMs, locale),
            })
          : null,
    },
    {
      key: 'tokens',
      title: t('usage.kpi.tokens'),
      value: formatTokens(tokenCount(totals), locale),
      note:
        rate === null ? null : t('usage.kpi.cacheHit', { rate: percent(rate) }),
    },
    ...(other
      ? [
          {
            key: 'other',
            title: t('usage.kpi.other'),
            value: formatCost(other.cost, locale),
            note: t('usage.kpi.calls', { count: other.calls }),
          },
        ]
      : []),
  ];
  return (
    <div
      className='grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4'
      role='group'
      aria-label={t('usage.kpi.label')}
    >
      {figures.map((figure) => (
        <Card key={figure.key} size='sm' className='min-w-0 gap-1'>
          <CardHeader>
            <CardTitle className='text-xs font-medium text-muted-foreground'>
              {figure.title}
            </CardTitle>
          </CardHeader>
          <CardContent className='flex flex-col gap-0.5'>
            <span
              className='truncate text-xl font-semibold tabular-nums'
              data-testid={`usage-kpi-${figure.key}`}
            >
              {figure.value}
            </span>
            {figure.note ? (
              <span className='text-xs text-muted-foreground'>
                {figure.note}
              </span>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Saves `text` as a file the browser downloads. */
function download(text: string, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

import type { PageLayoutComponent } from '../page-layout.js';

/** Load usage and prices and maintain the tab in the current URL. */
export function UsageDashboard({
  layout: Layout,
}: {
  readonly layout: PageLayoutComponent;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const [params, setParams] = useSearchParams();
  const readPrices = useCan(actionAccess('agents.prices', 'read')).can;
  const managePrices = useCan(actionAccess('agents.prices', 'manage')).can;
  // `?tab=prices` (and the older `?prices=1`) opens the prices tab.
  const tab =
    readPrices &&
    (params.get('tab') === 'prices' || params.get('prices') === '1')
      ? 'prices'
      : 'usage';
  const queryClient = useQueryClient();
  // What runs used accrues as they run, and nothing announces it: Refresh reads the report again.
  const refresh = () =>
    Promise.all([
      queryClient.refetchQueries({
        queryKey: ['agents', 'usage'],
        type: 'active',
      }),
      queryClient.refetchQueries({
        queryKey: agentsKeys.prices,
        type: 'active',
      }),
      // The agent filter and badges name agents from usage too: one first used since the page opened appears.
      queryClient.refetchQueries({
        queryKey: agentsKeys.agentNames,
        type: 'active',
      }),
    ]);
  const showTab = (next: string) => {
    const search = new URLSearchParams(params);
    search.delete('prices');
    if (next === 'prices') search.set('tab', 'prices');
    else search.delete('tab');
    setParams(search, { replace: true });
  };
  // Only who may set prices is sent to them from an unpriced model.
  const setPrices = managePrices ? () => showTab('prices') : undefined;
  return (
    <Layout actions={<RefreshButton onRefresh={refresh} />}>
      {readPrices ? (
        <Tabs
          value={tab}
          onValueChange={(next: string) => showTab(next)}
          className='gap-6'
        >
          <div className='-mx-1 max-w-full overflow-x-auto px-1'>
            <TabsList variant='line' aria-label={t('usage.title')}>
              <TabsTrigger value='usage' data-testid='usage-tab-usage'>
                <ChartColumnIcon />
                {t('usage.tabs.usage')}
              </TabsTrigger>
              <TabsTrigger value='prices' data-testid='usage-tab-prices'>
                <CircleDollarSignIcon />
                {t('usage.tabs.prices')}
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='usage'>
            <UsageView onSetPrices={setPrices} />
          </TabsContent>
          <TabsContent value='prices' data-testid='usage-prices'>
            {tab === 'prices' ? <PricesPanel /> : null}
          </TabsContent>
        </Tabs>
      ) : (
        <UsageView />
      )}
    </Layout>
  );
}

/** The toolbar, the key figures, the chart, the table, and the model use outside agents. */
function UsageView({
  onSetPrices,
}: {
  /** Opens the prices; absent for who may not set them. */
  readonly onSetPrices?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const text = useText();
  const { subjects } = useVocabulary();
  const [params, update] = useParams();
  const usage = useQuery({
    queryKey: agentsKeys.usage(params),
    queryFn: () => api.usage(params),
    placeholderData: keepPreviousData,
  });
  const agents = useQuery({
    queryKey: agentsKeys.agentNames,
    queryFn: () => api.agentNames(),
  });
  // Readers of every run see rows here; anyone else gets none.
  const otherUse = useQuery({
    queryKey: agentsKeys.modelUsage(params.from, params.to),
    queryFn: () => api.modelUsage({ from: params.from, to: params.to }),
    placeholderData: keepPreviousData,
  });
  // The application names a subject's group (a project) and, when it has one kind of subject, the subject (an issue).
  const groupTitle = text(
    subjects.find((subject) => subject.groupTitle)?.groupTitle,
    t('usage.groups.group'),
  );
  const own = subjects.filter((subject) => subject.groupTitle);
  const subjectTitle =
    own.length === 1
      ? text(own[0]?.title, t('usage.groups.subject'))
      : t('usage.groups.subject');
  const groupLabel = (group: UsageGroupBy) =>
    group === 'group'
      ? groupTitle
      : group === 'subject'
        ? subjectTitle
        : t(`usage.groups.${group}`);
  const agentsById = new Map(
    (agents.data ?? []).map((agent) => [agent.id, agent] as const),
  );
  const rowText = useRowText(usage.data?.groupBy ?? params.groupBy ?? 'agent');

  // Only the report of the filters on screen, read successfully: never one kept while another loads or after a failure.
  const current = usage.isPlaceholderData ? undefined : usage.data;
  const otherCurrent = otherUse.isPlaceholderData ? undefined : otherUse.data;
  const exportReport =
    current && usage.isSuccess
      ? (format: 'csv' | 'json') => {
          const report = current;
          const name = `usage-${report.groupBy}-${report.from}-${report.to}`;
          if (format === 'json')
            download(
              `${JSON.stringify(report, null, 2)}\n`,
              `${name}.json`,
              'application/json',
            );
          else
            download(
              usageCsv(
                report,
                {
                  group: groupLabel(report.groupBy),
                  total: t('usage.total'),
                  columns: {
                    ...Object.fromEntries(
                      COLUMNS.map((column) => [
                        column,
                        t(`usage.columns.${column}`),
                      ]),
                    ),
                    duration: t('usage.export.durationMs'),
                    reasoning: t('usage.export.reasoning'),
                  },
                },
                rowText,
              ),
              `${name}.csv`,
              'text/csv;charset=utf-8',
            );
        }
      : null;

  const failure = useFirstLoadFailure(
    { ...usage, data: current },
    JSON.stringify(params),
  );
  const filtered = Boolean(
    params.agentType || params.agentId || params.userId || params.groupId,
  );
  let content: ReactElement;
  if (failure)
    content = <AgListError title={t('usage.loadFailed')} failure={failure} />;
  else if (!usage.data)
    content = <AgListSkeleton rows={4} className='bg-transparent' />;
  else {
    const report = usage.data;
    content = (
      <>
        {report.rows.length > 0 || otherCurrent?.rows.length ? (
          <KeyFigures report={report} otherUse={otherCurrent} />
        ) : null}
        {report.rows.length === 0 ? (
          // The range always applies, so no row never means nothing was ever used: the toolbar stays.
          filtered ? (
            <ListNoResults
              description={t('usage.noMatch')}
              onClear={() => update(NO_FILTERS)}
            />
          ) : (
            <ListNoResults
              icon={<ChartColumnIcon />}
              title={t('usage.empty')}
              description={t('usage.emptyHint')}
            />
          )
        ) : (
          <>
            <TrendChart report={report} groupBy={report.groupBy} />
            <div className='flex flex-col gap-2'>
              <UsageTable
                report={report}
                groupBy={report.groupBy}
                groupLabel={groupLabel(report.groupBy)}
                agents={agentsById}
              />
              {report.totals.pricedRuns < report.totals.runs ? (
                <p className='text-xs text-muted-foreground'>
                  {t('usage.pricedNote', {
                    priced: report.totals.pricedRuns,
                    total: report.totals.runs,
                    models: report.unpricedModels
                      .map((model) => model || t('usage.unknown'))
                      .join(', '),
                  })}
                  {onSetPrices ? (
                    <>
                      {' '}
                      <Button
                        variant='link'
                        className='h-auto p-0 text-xs'
                        onClick={onSetPrices}
                      >
                        {t('usage.setPrices')}
                      </Button>
                    </>
                  ) : null}
                </p>
              ) : null}
            </div>
          </>
        )}
      </>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <Toolbar
        params={params}
        update={update}
        groupTitle={groupTitle}
        groupLabel={groupLabel}
        fetching={usage.isFetching && Boolean(usage.data)}
        unmatched={!failure && usage.data?.rows.length === 0}
        exportReport={exportReport}
      />
      {usage.isError && current ? (
        // Kept from the last read, and said so: a refresh that failed never passes for the latest figures.
        <AgLoadError
          title={t('usage.refreshFailed')}
          error={usage.error}
          onRetry={() => void usage.refetch()}
        />
      ) : null}
      {content}
      {otherUse.isError ? (
        <AgLoadError
          title={t(
            otherCurrent
              ? 'usage.otherUse.refreshFailed'
              : 'usage.otherUse.loadFailed',
          )}
          error={otherUse.error}
          onRetry={() => void otherUse.refetch()}
        />
      ) : null}
      {otherCurrent ? (
        <>
          <LegacyChatUse
            rows={otherCurrent.legacyChat}
            onSetPrices={onSetPrices}
          />
          <OtherModelUse report={otherCurrent} onSetPrices={onSetPrices} />
        </>
      ) : null}
    </div>
  );
}
