/**
 * The daily chart: one bar a day of the estimated cost, the tokens or the runs, weekends lighter; its title says the
 * highest day, and hovering a bar shows its day, cost and runs.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';

import type { UsageReport } from '../../../shared/reports.js';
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
  type ChartConfig,
} from '../../components/ui/chart.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import {
  formatAmount,
  formatTokens,
  usageChart,
  type ChartMetric,
  type ChartPoint,
} from './model.js';

const METRICS: readonly ChartMetric[] = ['cost', 'tokens', 'runs'];

export function UsageChart({
  report,
}: {
  readonly report: UsageReport;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const priced = report.totals.cost !== null;
  const [chosen, setChosen] = useState<ChartMetric>('cost');
  const metric: ChartMetric = priced || chosen !== 'cost' ? chosen : 'tokens';
  const chart = usageChart(report, metric);
  const number = new Intl.NumberFormat(locale);
  const value = (amount: number, as: ChartMetric = metric): string =>
    as === 'cost'
      ? chart.currency
        ? formatAmount(amount, chart.currency, locale)
        : '—'
      : as === 'tokens'
        ? formatTokens(amount, locale)
        : number.format(amount);
  const dayLabel = (day: string): string =>
    new Intl.DateTimeFormat(locale, {
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
  const config: ChartConfig = {
    value: {
      label: t(`usagePage.chart.metrics.${metric}`),
      color: 'var(--primary)',
    },
  };
  const first = chart.points[0];
  const middle = chart.points[Math.floor(chart.points.length / 2)];
  const last = chart.points[chart.points.length - 1];
  return (
    <Card size='sm' className='min-w-0' data-testid='usage-chart'>
      <CardHeader>
        <CardTitle>{t(`usagePage.chart.titles.${metric}`)}</CardTitle>
        <CardDescription>
          {chart.peak
            ? t('usagePage.chart.peak', {
                value: value(chart.peak.value),
                day: dayLabel(chart.peak.day),
              })
            : t('usagePage.chart.nothing')}
        </CardDescription>
        <CardAction>
          <Tabs
            value={metric}
            onValueChange={(next) => setChosen(next as ChartMetric)}
          >
            <TabsList aria-label={t('usagePage.chart.metric')}>
              {METRICS.map((item) => (
                <TabsTrigger
                  key={item}
                  value={item}
                  disabled={item === 'cost' && !priced}
                >
                  {t(`usagePage.chart.metrics.${item}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className='aspect-auto h-44 w-full sm:h-52'
        >
          <BarChart
            accessibilityLayer
            data={[...chart.points]}
            margin={{ left: 0, right: 0 }}
          >
            <CartesianGrid vertical={false} strokeDasharray='3 3' />
            <XAxis dataKey='day' hide />
            <YAxis hide domain={[0, 'auto']} />
            <ChartTooltip
              cursor={false}
              content={({ active, payload }) => {
                const point = payload?.[0]?.payload as ChartPoint | undefined;
                if (!active || !point) return null;
                return (
                  <div className='rounded-md bg-foreground px-2 py-1 text-xs text-background shadow-md'>
                    {t('usagePage.chart.tooltip', {
                      day: dayLabel(point.day),
                      value:
                        metric === 'runs'
                          ? value(point.cost, 'cost')
                          : value(point.value),
                      runs: number.format(point.runs),
                    })}
                  </div>
                );
              }}
            />
            <Bar dataKey='value' radius={[3, 3, 0, 0]} maxBarSize={40}>
              {chart.points.map((point) => (
                <Cell
                  key={point.day}
                  fill='var(--color-value)'
                  fillOpacity={point.weekend ? 0.45 : 1}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
        <div className='mt-1.5 flex justify-between text-xs text-muted-foreground'>
          <span>{first ? dayLabel(first.day) : null}</span>
          {chart.points.length > 2 && middle ? (
            <span className='hidden sm:inline'>{dayLabel(middle.day)}</span>
          ) : null}
          <span>{last && last !== first ? dayLabel(last.day) : null}</span>
        </div>
      </CardContent>
    </Card>
  );
}
