/**
 * The Usage tab: the toolbar; four figures (estimated cost, runs, tokens, run time), each compared with the period of
 * the same length before; an alert naming the models without a price; the daily chart; the breakdown; and the model use
 * outside runs and conversations. Without a run in the range, an empty state offers the last 90 days and the chat.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3Icon,
  ClockIcon,
  DollarSignIcon,
  LayersIcon,
  PlayIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import type { UsageReport, UsageRow } from '../../../shared/reports.js';
import { agentsKeys } from '../../api/keys.js';
import { useChatPanel } from '../../chat/provider.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Card, CardContent } from '../../components/ui/card.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { cn } from 'cn';
import {
  amountIn,
  cacheHitRate,
  chartCurrency,
  change,
  formatCost,
  formatDuration,
  formatTokens,
  presetRange,
  previousRange,
  rangeLength,
  splitSourceLabel,
  totalTokens,
} from './model.js';
import { OtherModelUse } from './other-use.js';
import { useGroupLabel } from './use-group-label.js';
import { useUsageParams } from './use-usage-params.js';
import { useUsageReport } from './use-usage-report.js';
import { UsageChart } from './usage-chart.js';
import { UsageDetail } from './usage-detail.js';
import { UsageToolbar } from './usage-toolbar.js';

function Tile({
  icon,
  title,
  value,
  children,
  testId,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly value: string;
  readonly children: ReactNode;
  readonly testId: string;
}): ReactElement {
  return (
    <Card size='sm' className='min-w-0' data-testid={testId}>
      <CardContent className='flex flex-col gap-1.5'>
        <div className='flex items-center gap-1.5 text-sm text-muted-foreground [&_svg]:size-3.5'>
          {icon}
          {title}
        </div>
        <div className='truncate text-2xl font-semibold tabular-nums'>
          {value}
        </div>
        <div className='text-xs text-muted-foreground'>{children}</div>
      </CardContent>
    </Card>
  );
}

/** "↑ 12%" or "↓ 3%", or nothing without an earlier period to compare with. */
function Change({ value }: { readonly value: number | null }): ReactNode {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (value === null) return null;
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(Math.abs(value));
  return (
    <span
      className={cn(
        value >= 0
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-red-600 dark:text-red-400',
      )}
    >
      {t(value >= 0 ? 'usagePage.tiles.up' : 'usagePage.tiles.down', {
        value: percent,
      })}
    </span>
  );
}

function Tiles({
  report,
  previous,
  byType,
}: {
  readonly report: UsageReport;
  readonly previous: UsageReport | undefined;
  readonly byType: UsageReport | undefined;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const totals = report.totals;
  const currency = chartCurrency(totals.cost);
  const days = rangeLength(report.from, report.to);
  const costChange = previous
    ? change(
        amountIn(totals.cost, currency),
        amountIn(previous.totals.cost, currency),
      )
    : null;
  const runChange = previous ? change(totals.runs, previous.totals.runs) : null;
  const hit = cacheHitRate(totals);
  const runner = byType?.rows.find((row) => row.key === 'runner');
  const failed = totals.failedRuns ?? 0;
  const join = (...parts: ReactNode[]) =>
    parts
      .filter((part) => part !== null && part !== false && part !== '')
      .flatMap((part, index) => (index ? [' · ', part] : [part]));
  return (
    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
      <Tile
        testId='usage-tile-cost'
        icon={<DollarSignIcon />}
        title={t('usagePage.tiles.cost')}
        value={formatCost(totals.cost, locale)}
      >
        {join(
          costChange === null ? null : (
            <span key='change'>
              <Change value={costChange} />{' '}
              {t('usagePage.tiles.vsPrevious', { count: days })}
            </span>
          ),
          report.unpricedModels.length
            ? t('usagePage.tiles.excludes', {
                count: report.unpricedModels.length,
              })
            : null,
        )}
      </Tile>
      <Tile
        testId='usage-tile-runs'
        icon={<PlayIcon />}
        title={t('usagePage.tiles.runs')}
        value={t('usagePage.tiles.runsValue', {
          count: totals.runs,
          value: number.format(totals.runs),
        })}
      >
        {join(
          runChange === null ? null : <Change key='change' value={runChange} />,
          totals.failedRuns === undefined
            ? null
            : t('usagePage.tiles.failed', {
                count: failed,
                value: number.format(failed),
                percent: percent.format(totals.runs ? failed / totals.runs : 0),
              }),
        )}
      </Tile>
      <Tile
        testId='usage-tile-tokens'
        icon={<LayersIcon />}
        title={t('usagePage.tiles.tokens')}
        value={formatTokens(totalTokens(totals), locale)}
      >
        {join(
          t('usagePage.tiles.input', {
            value: formatTokens(
              totals.inputTokens +
                totals.cacheReadTokens +
                totals.cacheWriteTokens,
              locale,
            ),
          }),
          t('usagePage.tiles.output', {
            value: formatTokens(totals.outputTokens, locale),
          }),
          hit === null
            ? null
            : t('usagePage.tiles.cacheHit', {
                value: new Intl.NumberFormat(locale, {
                  style: 'percent',
                  maximumFractionDigits: 0,
                }).format(hit),
              }),
        )}
      </Tile>
      <Tile
        testId='usage-tile-duration'
        icon={<ClockIcon />}
        title={t('usagePage.tiles.duration')}
        value={formatDuration(totals.durationMs, locale)}
      >
        {runner
          ? t('usagePage.tiles.runnerShare', {
              value: formatDuration(runner.durationMs, locale),
            })
          : t('usagePage.tiles.durationHint')}
      </Tile>
    </div>
  );
}

/** The models without a price, as people read them: a coding tool's by the tool's name. */
function useUnpricedNames(): (labels: readonly string[]) => string {
  const { t } = useTranslation();
  const { locale } = useLocale();
  return (labels) => {
    const names = labels.map((label) => {
      if (!label) return t('usage.unknown');
      const { model, source } = splitSourceLabel(label);
      const tool = source ? t(`tools.${source}`, { defaultValue: '' }) : '';
      return tool ? `${tool} / ${model}` : model;
    });
    try {
      return new Intl.ListFormat(locale, { type: 'conjunction' }).format(names);
    } catch {
      return names.join(', ');
    }
  };
}

function UnpricedAlert({
  report,
  modelRows,
  onSetPrices,
}: {
  readonly report: UsageReport;
  readonly modelRows: readonly UsageRow[] | undefined;
  readonly onSetPrices?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const names = useUnpricedNames();
  const count = report.unpricedModels.length;
  const tokens = modelRows
    ? modelRows
        .filter((row) => row.cost === null)
        .reduce((sum, row) => sum + totalTokens(row), 0)
    : null;
  return (
    <Alert
      className='border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
      data-testid='usage-unpriced'
    >
      <TriangleAlertIcon />
      <AlertTitle>{t('usagePage.unpriced.title', { count })}</AlertTitle>
      <AlertDescription className='text-amber-900/90 dark:text-amber-200/90'>
        <p>
          {tokens
            ? t('usagePage.unpriced.descriptionTokens', {
                models: names(report.unpricedModels),
                tokens: formatTokens(tokens, locale),
              })
            : t('usagePage.unpriced.description', {
                models: names(report.unpricedModels),
              })}
          {onSetPrices ? (
            <>
              {' '}
              <Button
                variant='link'
                className='h-auto p-0 align-baseline'
                onClick={onSetPrices}
              >
                {t('usagePage.unpriced.setPrices')}
              </Button>
            </>
          ) : null}
        </p>
      </AlertDescription>
    </Alert>
  );
}

function NoRuns({ onLast90 }: { readonly onLast90: () => void }): ReactElement {
  const { t } = useTranslation();
  const panel = useChatPanel();
  return (
    <Empty className='border border-dashed' data-testid='usage-empty'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <BarChart3Icon />
        </EmptyMedia>
        <EmptyTitle>{t('usagePage.empty.title')}</EmptyTitle>
        <EmptyDescription>{t('usagePage.empty.description')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className='flex-row justify-center'>
        <Button variant='outline' onClick={onLast90}>
          {t('usagePage.empty.last90')}
        </Button>
        {panel.available ? (
          <Button
            variant='ghost'
            onClick={() => panel.openChat({ conversationId: null })}
          >
            {t('usagePage.empty.chat')}
          </Button>
        ) : null}
      </EmptyContent>
    </Empty>
  );
}

export function UsageView({
  onSetPrices,
}: {
  /** Opens the prices; absent for who may not read them. */
  readonly onSetPrices?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const [params, update] = useUsageParams();
  const { groupTitle, groupLabel } = useGroupLabel();
  const usage = useUsageReport(params);
  const before = previousRange(params.from, params.to);
  const previous = useUsageReport(params, { groupBy: 'type', ...before });
  const byType = useUsageReport(params, { groupBy: 'type' });
  const unpriced = (usage.data?.unpricedModels.length ?? 0) > 0;
  const byModel = useUsageReport(params, {
    groupBy: 'model',
    enabled: unpriced,
  });
  const models = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
  });
  const hasModels = (models.data?.services.length ?? 0) > 0;
  const otherUse = useQuery({
    queryKey: [
      ...agentsKeys.modelUsage(params.from, params.to),
      'unattributed',
    ],
    enabled: hasModels,
    queryFn: () =>
      api.modelUsage({ from: params.from, to: params.to, unattributed: true }),
  });
  // What runs used accrues as they run, and nothing announces it: Refresh reads the reports again.
  const refresh = () =>
    Promise.all([
      queryClient.refetchQueries({
        queryKey: ['agents', 'usage'],
        type: 'active',
      }),
      queryClient.refetchQueries({
        queryKey: agentsKeys.models,
        type: 'active',
      }),
    ]);

  let content: ReactElement;
  if (usage.isError && !usage.data)
    content = (
      <AgLoadError
        title={t('usage.loadFailed')}
        error={usage.error}
        onRetry={() => void usage.refetch()}
      />
    );
  else if (!usage.data) content = <AgListSkeleton rows={4} />;
  else if (usage.data.totals.runs === 0 && usage.data.rows.length === 0)
    content = <NoRuns onLast90={() => update(presetRange('last90'))} />;
  else {
    const report = usage.data;
    const since = report.conversationsSince;
    content = (
      <div className='flex flex-col gap-4'>
        <Tiles report={report} previous={previous.data} byType={byType.data} />
        {report.unpricedModels.length ? (
          <UnpricedAlert
            report={report}
            modelRows={byModel.data?.rows}
            {...(onSetPrices ? { onSetPrices } : {})}
          />
        ) : null}
        <UsageChart report={report} />
        <UsageDetail
          report={report}
          groupLabel={groupLabel}
          onGroupBy={(group) =>
            update({ groupBy: group === 'agent' ? null : group })
          }
          onOnly={(group, key) =>
            update(group === 'agent' ? { agent: key } : { person: key })
          }
          {...(onSetPrices ? { onSetPrices } : {})}
        />
        <p className='text-xs text-muted-foreground'>
          {t('usagePage.detail.help')}
          {since
            ? ` ${t('usagePage.detail.conversationsSince', {
                day: new Intl.DateTimeFormat(locale, {
                  dateStyle: 'medium',
                  timeZone: 'UTC',
                }).format(new Date(`${since}T00:00:00Z`)),
              })}`
            : ''}
        </p>
        {hasModels && otherUse.data ? (
          <OtherModelUse report={otherUse.data} />
        ) : null}
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      <UsageToolbar
        params={params}
        update={update}
        groupTitle={groupTitle}
        updatedAt={usage.dataUpdatedAt}
        onRefresh={refresh}
      />
      {content}
    </div>
  );
}
