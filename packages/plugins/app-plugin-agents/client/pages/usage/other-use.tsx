/**
 * Below the agents' usage: the application's own model calls (embeddings, reranking, utility texts), by use, caller
 * and model, with their daily trend and a totals row; and apart, the Chat Agent conversations recorded before Chat
 * turns counted as runs, which name no agent, person or conversation and are read by caller and model only. Each says
 * so when some of its models have no price yet, with a way to the prices for who may set them.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import type {
  ModelUsageReport,
  ModelUsageRow,
} from '../../../shared/reports.js';
import { Button } from '../../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card.js';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../../components/ui/chart.js';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import {
  chartCurrency,
  formatAmount,
  formatCost,
  formatTokens,
  legacyChatOrigin,
  modelUseTotals,
  otherSourceKey,
  type ChartMetric,
} from './model.js';

function PricedNote({
  unpriced,
  onSetPrices,
}: {
  readonly unpriced: boolean;
  readonly onSetPrices?: () => void;
}): ReactElement | null {
  const { t } = useTranslation();
  if (!unpriced) return null;
  return (
    <p className='text-xs text-muted-foreground'>
      {t('usage.otherUse.unpricedNote')}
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
  );
}

/** The model of a row and, smaller, the service it was called through. */
function ModelCell({ row }: { readonly row: ModelUsageRow }): ReactElement {
  return (
    <TableCell className='max-w-64'>
      <div className='truncate font-mono text-xs'>{row.model}</div>
      <div className='truncate text-xs text-muted-foreground'>
        {row.modelService}
      </div>
    </TableCell>
  );
}

function OtherUseChart({
  report,
}: {
  readonly report: ModelUsageReport;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const currency = chartCurrency(modelUseTotals(report.rows).cost);
  const [chosen, setChosen] = useState<ChartMetric>('cost');
  const metric: ChartMetric = currency ? chosen : 'tokens';
  const points = report.daily.map((day) => ({
    day: day.day,
    value:
      metric === 'cost'
        ? (day.cost?.[currency ?? ''] ?? 0)
        : day.inputTokens + day.outputTokens,
  }));
  const config: ChartConfig = {
    value: { label: t('usage.chart.total'), color: 'var(--chart-2)' },
  };
  const format = (value: number) =>
    metric === 'cost' && currency
      ? formatAmount(value, currency, locale)
      : formatTokens(value, locale);
  const dayLabel = (day: string) =>
    new Intl.DateTimeFormat(locale, {
      month: 'numeric',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex items-center justify-between gap-2'>
        <span className='text-xs font-medium text-muted-foreground'>
          {t('usage.chart.title')}
        </span>
        <Tabs
          value={metric}
          onValueChange={(value) => setChosen(value as ChartMetric)}
        >
          <TabsList aria-label={t('usage.chart.metric')}>
            <TabsTrigger value='cost' disabled={!currency}>
              {t('usage.chart.cost')}
            </TabsTrigger>
            <TabsTrigger value='tokens'>{t('usage.chart.tokens')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <ChartContainer config={config} className='aspect-auto h-32 w-full'>
        <BarChart accessibilityLayer data={points}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey='day'
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={16}
            tickFormatter={dayLabel}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width='auto'
            tickFormatter={format}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={(label) =>
                  typeof label === 'string' ? dayLabel(label) : label
                }
                formatter={(value) => (
                  <span className='font-mono tabular-nums'>
                    {format(Number(value))}
                  </span>
                )}
              />
            }
          />
          <Bar
            dataKey='value'
            fill='var(--color-value)'
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
}

/** The application's own model calls in the range; nothing when there were none. */
export function OtherModelUse({
  report,
  onSetPrices,
}: {
  readonly report: ModelUsageReport;
  readonly onSetPrices?: () => void;
}): ReactElement | null {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (report.rows.length === 0) return null;
  const tokens = (value: number) => formatTokens(value, locale);
  const totals = modelUseTotals(report.rows);
  return (
    <Card
      size='sm'
      role='region'
      className='min-w-0'
      aria-labelledby='ag-usage-other'
    >
      <CardHeader>
        <CardTitle id='ag-usage-other'>{t('usage.otherUse.title')}</CardTitle>
        <CardDescription>{t('usage.otherUse.description')}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        <OtherUseChart report={report} />
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('usage.otherUse.purpose')}</TableHead>
                <TableHead>{t('usage.otherUse.source')}</TableHead>
                <TableHead>{t('usage.otherUse.model')}</TableHead>
                <TableHead className='text-right'>
                  {t('usage.otherUse.calls')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.otherUse.units')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.input')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.output')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.cost')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => {
                const known = otherSourceKey(row.source);
                return (
                  <TableRow
                    key={`${row.purpose}:${row.source}:${row.modelService}:${row.model}`}
                  >
                    <TableCell>
                      {t(`usage.otherUse.purposes.${row.purpose}`)}
                    </TableCell>
                    <TableCell>
                      <div>
                        {known
                          ? t(`usage.otherUse.sources.${known}`)
                          : row.source}
                      </div>
                      {known ? (
                        <div className='font-mono text-xs text-muted-foreground'>
                          {row.source}
                        </div>
                      ) : null}
                    </TableCell>
                    <ModelCell row={row} />
                    <TableCell className='text-right tabular-nums'>
                      {row.calls}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {row.units}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {tokens(row.inputTokens)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {tokens(row.outputTokens)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatCost(row.cost, locale)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className='font-semibold' colSpan={3}>
                  {t('usage.total')}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {totals.calls}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {totals.units}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {tokens(totals.inputTokens)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {tokens(totals.outputTokens)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {formatCost(totals.cost, locale)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
        <PricedNote unpriced={totals.unpriced} onSetPrices={onSetPrices} />
      </CardContent>
    </Card>
  );
}

/** The Chat Agent conversations recorded before Chat turns counted as runs; nothing when the range has none. */
export function LegacyChatUse({
  rows,
  onSetPrices,
}: {
  readonly rows: readonly ModelUsageRow[];
  readonly onSetPrices?: () => void;
}): ReactElement | null {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (rows.length === 0) return null;
  const tokens = (value: number) => formatTokens(value, locale);
  const totals = modelUseTotals(rows);
  return (
    <Card
      size='sm'
      role='region'
      className='min-w-0'
      aria-labelledby='ag-usage-legacy-chat'
    >
      <CardHeader>
        <CardTitle id='ag-usage-legacy-chat'>
          {t('usage.legacyChat.title')}
        </CardTitle>
        <CardDescription>{t('usage.legacyChat.description')}</CardDescription>
        <CardAction className='text-sm font-medium tabular-nums'>
          {formatCost(totals.cost, locale)}
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        <div className='overflow-x-auto rounded-lg border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('usage.otherUse.source')}</TableHead>
                <TableHead>{t('usage.otherUse.model')}</TableHead>
                <TableHead className='text-right'>
                  {t('usage.legacyChat.turns')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.input')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.output')}
                </TableHead>
                <TableHead className='text-right'>
                  {t('usage.columns.cost')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const origin = legacyChatOrigin(row.source);
                return (
                  <TableRow
                    key={`${row.source}:${row.modelService}:${row.model}`}
                  >
                    <TableCell>
                      <div>{t(`usage.legacyChat.origins.${origin.kind}`)}</div>
                      {origin.detail ? (
                        <div className='font-mono text-xs text-muted-foreground'>
                          {origin.detail}
                        </div>
                      ) : null}
                    </TableCell>
                    <ModelCell row={row} />
                    <TableCell className='text-right tabular-nums'>
                      {row.calls}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {tokens(row.inputTokens)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {tokens(row.outputTokens)}
                    </TableCell>
                    <TableCell className='text-right tabular-nums'>
                      {formatCost(row.cost, locale)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className='font-semibold' colSpan={2}>
                  {t('usage.total')}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {totals.calls}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {tokens(totals.inputTokens)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {tokens(totals.outputTokens)}
                </TableCell>
                <TableCell className='text-right tabular-nums'>
                  {formatCost(totals.cost, locale)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
        <PricedNote unpriced={totals.unpriced} onSetPrices={onSetPrices} />
      </CardContent>
    </Card>
  );
}
