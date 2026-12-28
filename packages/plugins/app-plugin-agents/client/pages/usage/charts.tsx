/**
 * The usage page's bar charts, the only part of it that needs recharts. `chart-area.tsx` downloads this module once the
 * figures are on the page; import nothing but types from it anywhere else.
 */
import type { ReactElement } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '../../components/ui/chart.js';
import type { usageChart } from './model.js';

interface BarsProps {
  readonly config: ChartConfig;
  readonly format: (value: number) => string;
  readonly dayLabel: (day: string) => string;
}

/** Each day of the range, stacked by the top groups when the report carries series. */
export function TrendBars({
  chart,
  config,
  format,
  dayLabel,
}: BarsProps & {
  readonly chart: ReturnType<typeof usageChart>;
}): ReactElement {
  const stacked = chart.series.length > 1;
  return (
    <ChartContainer config={config} className='aspect-auto size-full'>
      <BarChart accessibilityLayer data={[...chart.points]}>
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
              formatter={(value, name) => (
                <span className='flex w-full justify-between gap-3'>
                  <span className='text-muted-foreground'>
                    {config[String(name)]?.label}
                  </span>
                  <span className='font-mono tabular-nums'>
                    {format(Number(value))}
                  </span>
                </span>
              )}
            />
          }
        />
        {stacked ? <ChartLegend content={<ChartLegendContent />} /> : null}
        {chart.series.map((series, index) => (
          <Bar
            key={series.id}
            dataKey={series.id}
            stackId='day'
            fill={`var(--color-${series.id})`}
            radius={index === chart.series.length - 1 ? [3, 3, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

/** Each day's other model use. */
export function OtherUseBars({
  points,
  config,
  format,
  dayLabel,
}: BarsProps & {
  readonly points: readonly { readonly day: string; readonly value: number }[];
}): ReactElement {
  return (
    <ChartContainer config={config} className='aspect-auto size-full'>
      <BarChart accessibilityLayer data={[...points]}>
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
        <Bar dataKey='value' fill='var(--color-value)' radius={[3, 3, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
