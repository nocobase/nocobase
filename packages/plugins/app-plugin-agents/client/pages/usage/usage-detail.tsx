/**
 * The breakdown: by agent, member or model (other groupings under More), one row per group with its runs and their
 * share, its tokens and its estimated cost ("Unpriced" links to the prices), and a totals row. A row opens to its
 * tokens by kind, its run time and failed runs, and, by agent or member, a button narrowing the page to it.
 */
import { useHasRoute } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { ChevronRightIcon } from 'lucide-react';
import { Fragment, useState, type ReactElement } from 'react';
import { Link } from 'react-router';

import {
  USAGE_GROUP_BYS,
  type UsageGroupBy,
  type UsageReport,
  type UsageRow,
} from '../../../shared/reports.js';
import { agentsKeys } from '../../api/keys.js';
import { Button } from '../../components/ui/button.js';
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
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useVocabulary } from '../../hooks/use-vocabulary.js';
import { useAgentsMount } from '../../mount.js';
import { cn } from 'cn';
import {
  DETAIL_GROUP_BYS,
  formatCost,
  formatDuration,
  formatTokens,
  rowLink,
  totalTokens,
} from './model.js';
import { useRowText } from './use-usage-names.js';

const MORE = '__more__';

export function UsageDetail({
  report,
  groupLabel,
  onGroupBy,
  onOnly,
  onSetPrices,
}: {
  readonly report: UsageReport;
  readonly groupLabel: (group: UsageGroupBy) => string;
  readonly onGroupBy: (group: UsageGroupBy) => void;
  /** Narrows the page to one agent or person. */
  readonly onOnly: (groupBy: 'agent' | 'person', key: string) => void;
  /** Opens the prices; absent for who may not read them. */
  readonly onSetPrices?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const { subjects } = useVocabulary();
  const { agentLink, agentRouteId } = useAgentsMount();
  const hasAgentPage = useHasRoute(agentRouteId);
  const linkToAgent =
    agentRouteId === undefined || hasAgentPage ? agentLink : () => null;
  const groupBy = report.groupBy;
  const rowText = useRowText(groupBy);
  const agents = useQuery({
    queryKey: agentsKeys.allAgents,
    queryFn: () => api.agents({ include: 'online' }),
    enabled: groupBy === 'agent',
    retry: false,
  });
  const kinds = new Map(
    (agents.data ?? []).map((agent) => [agent.id, agent.source]),
  );
  const [open, setOpen] = useState<string | null>(null);
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const total = report.totals.runs;
  const more = USAGE_GROUP_BYS.filter(
    (group) => !DETAIL_GROUP_BYS.includes(group),
  );
  const subline = (row: UsageRow): string | null => {
    if (groupBy !== 'agent') return null;
    const kind = kinds.get(row.key);
    return kind === 'online' || kind === 'runner'
      ? t(`usagePage.detail.kinds.${kind}`)
      : null;
  };
  const cost = (row: UsageRow): ReactElement | string =>
    row.cost === null && row.runs > 0 ? (
      onSetPrices ? (
        <Button
          variant='link'
          className='h-auto p-0 text-sm'
          onClick={onSetPrices}
        >
          {t('usagePage.detail.unpriced')}
        </Button>
      ) : (
        <span className='text-muted-foreground'>
          {t('usagePage.detail.unpriced')}
        </span>
      )
    ) : (
      formatCost(row.cost, locale)
    );

  return (
    <section className='flex flex-col gap-3' aria-labelledby='ag-usage-detail'>
      <div className='flex flex-wrap items-center gap-2'>
        <h2 id='ag-usage-detail' className='font-medium'>
          {t('usagePage.detail.title')}
        </h2>
        <div className='ml-auto flex items-center gap-2'>
          <span className='text-sm text-muted-foreground'>
            {t('usagePage.detail.by')}
          </span>
          <Tabs
            value={DETAIL_GROUP_BYS.includes(groupBy) ? groupBy : MORE}
            onValueChange={(next) => {
              if (next !== MORE) onGroupBy(next as UsageGroupBy);
            }}
          >
            <TabsList aria-label={t('usagePage.detail.by')}>
              {DETAIL_GROUP_BYS.map((group) => (
                <TabsTrigger key={group} value={group}>
                  {groupLabel(group)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Select
            items={[
              { value: MORE, label: t('usagePage.detail.more') },
              ...more.map((group) => ({
                value: group,
                label: groupLabel(group),
              })),
            ]}
            value={more.includes(groupBy) ? groupBy : MORE}
            onValueChange={(next: string | null) => {
              if (next && next !== MORE) onGroupBy(next as UsageGroupBy);
            }}
          >
            <SelectTrigger
              size='sm'
              className='w-auto'
              aria-label={t('usagePage.detail.more')}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {more.map((group) => (
                <SelectItem key={group} value={group}>
                  {groupLabel(group)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className='overflow-hidden rounded-xl border bg-card'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='px-3'>{groupLabel(groupBy)}</TableHead>
              <TableHead>{t('usagePage.detail.runs')}</TableHead>
              <TableHead className='hidden sm:table-cell'>
                {t('usagePage.detail.tokens')}
              </TableHead>
              <TableHead>{t('usagePage.detail.cost')}</TableHead>
              <TableHead className='w-10' />
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.rows.map((row) => {
              const id = row.key || '__none__';
              const expanded = open === id;
              const share = total > 0 ? row.runs / total : 0;
              const name = rowText(row);
              const link = rowLink(groupBy, row.key, subjects, linkToAgent);
              const sub = subline(row);
              return (
                <Fragment key={id}>
                  <TableRow
                    className='cursor-pointer'
                    data-testid={`usage-row-${row.key}`}
                    onClick={() => setOpen(expanded ? null : id)}
                  >
                    <TableCell className='max-w-56 px-3 py-2.5'>
                      <div className='truncate font-medium'>
                        {link ? (
                          <Link
                            to={link}
                            className='hover:underline'
                            onClick={(event) => event.stopPropagation()}
                          >
                            {name}
                          </Link>
                        ) : (
                          name
                        )}
                      </div>
                      {sub ? (
                        <div className='truncate text-xs text-muted-foreground'>
                          {sub}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className='flex items-center gap-2 tabular-nums'>
                        <span className='w-12'>{number.format(row.runs)}</span>
                        <span
                          className='hidden h-1.5 w-28 overflow-hidden rounded-full bg-muted md:block'
                          aria-hidden='true'
                        >
                          <span
                            className='block h-full rounded-full bg-primary'
                            style={{ width: `${Math.round(share * 100)}%` }}
                          />
                        </span>
                        <span className='hidden text-xs text-muted-foreground md:inline'>
                          {percent.format(share)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className='hidden tabular-nums sm:table-cell'>
                      {formatTokens(totalTokens(row), locale)}
                    </TableCell>
                    <TableCell className='tabular-nums'>{cost(row)}</TableCell>
                    <TableCell className='w-10 pr-3'>
                      <Button
                        variant='ghost'
                        size='icon-sm'
                        aria-expanded={expanded}
                        aria-label={t('usagePage.detail.expand', { name })}
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpen(expanded ? null : id);
                        }}
                      >
                        <ChevronRightIcon
                          className={cn(
                            'text-muted-foreground transition-transform',
                            expanded && 'rotate-90',
                          )}
                        />
                      </Button>
                    </TableCell>
                  </TableRow>
                  {expanded ? (
                    <TableRow className='bg-muted/30 hover:bg-muted/30'>
                      <TableCell
                        colSpan={5}
                        className='px-3 py-3 whitespace-normal'
                      >
                        <RowFacts row={row} />
                        {groupBy === 'agent' || groupBy === 'person' ? (
                          <Button
                            variant='outline'
                            size='sm'
                            className='mt-3'
                            disabled={!row.key}
                            onClick={() => onOnly(groupBy, row.key)}
                          >
                            {t('usagePage.detail.only', { name })}
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ) : null}
                </Fragment>
              );
            })}
            <TableRow className='bg-muted/50 font-medium hover:bg-muted/50'>
              <TableCell className='px-3'>{t('usage.total')}</TableCell>
              <TableCell className='tabular-nums'>
                {number.format(report.totals.runs)}
              </TableCell>
              <TableCell className='hidden tabular-nums sm:table-cell'>
                {formatTokens(totalTokens(report.totals), locale)}
              </TableCell>
              <TableCell className='tabular-nums'>
                {formatCost(report.totals.cost, locale)}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

/** A row's tokens by kind, run time and failed runs. */
function RowFacts({ row }: { readonly row: UsageRow }): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const tokens = (value: number) => formatTokens(value, locale);
  const facts: [string, string][] = [
    [t('usage.columns.input'), tokens(row.inputTokens)],
    [t('usage.columns.output'), tokens(row.outputTokens)],
    [t('usage.columns.cacheRead'), tokens(row.cacheReadTokens)],
    [t('usage.columns.cacheWrite'), tokens(row.cacheWriteTokens)],
    [t('usage.columns.duration'), formatDuration(row.durationMs, locale)],
    ...(row.failedRuns === undefined
      ? []
      : [
          [
            t('usagePage.detail.failed'),
            new Intl.NumberFormat(locale).format(row.failedRuns),
          ] as [string, string],
        ]),
  ];
  return (
    <dl className='grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6'>
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className='text-xs text-muted-foreground'>{label}</dt>
          <dd className='tabular-nums'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
