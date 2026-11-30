/**
 * Export CSV: the breakdown or the days of the report the page shows, for its range and filters, built in the browser.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { DownloadIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import { dailyCsv, download, rowsCsv, type CsvWords } from './export.js';
import { formatDayRange, presetOf } from './model.js';
import { useGroupLabel } from './use-group-label.js';
import { useUsageParams } from './use-usage-params.js';
import { useUsageReport } from './use-usage-report.js';
import { useFilterOptions, useRowText } from './use-usage-names.js';

export function ExportMenu(): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [params] = useUsageParams();
  const report = useUsageReport(params);
  const { groupLabel } = useGroupLabel();
  const options = useFilterOptions(params);
  const rowText = useRowText(params.groupBy ?? 'agent');
  const data = report.data;
  const preset = presetOf(params.from, params.to);
  const range =
    preset === 'custom'
      ? formatDayRange(params.from, params.to, locale)
      : t(`usagePage.presets.${preset}`);
  const nameOf = (list: readonly { id: string; name: string }[], id: string) =>
    list.find((option) => option.id === id)?.name ?? id;
  const scope = [
    range,
    ...(params.groupId ? [nameOf(options.groups, params.groupId)] : []),
    ...(params.agentId ? [nameOf(options.agents, params.agentId)] : []),
    ...(params.userId ? [nameOf(options.people, params.userId)] : []),
  ].join(' · ');
  const words: CsvWords = {
    name: groupLabel(params.groupBy ?? 'agent'),
    day: t('usagePage.export.columns.day'),
    runs: t('usagePage.export.columns.runs'),
    failedRuns: t('usagePage.export.columns.failedRuns'),
    hours: t('usagePage.export.columns.hours'),
    input: t('usagePage.export.columns.input'),
    output: t('usagePage.export.columns.output'),
    cacheRead: t('usagePage.export.columns.cacheRead'),
    cacheWrite: t('usagePage.export.columns.cacheWrite'),
    cost: t('usagePage.export.columns.cost'),
    currency: t('usagePage.export.columns.currency'),
  };
  const file = (kind: string) =>
    `usage-${kind}-${params.from}-${params.to}.csv`;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant='outline' disabled={!data} />}
        data-testid='usage-export'
      >
        <DownloadIcon data-icon='inline-start' />
        {t('usagePage.export.button')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-72'>
        <DropdownMenuItem
          onClick={() => {
            if (data)
              download(
                rowsCsv(data, words, rowText, t('usage.total')),
                file(data.groupBy),
              );
          }}
        >
          <DownloadIcon />
          <span className='whitespace-normal'>
            {t('usagePage.export.rows', {
              group: groupLabel(params.groupBy ?? 'agent'),
              scope,
            })}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            if (data) download(dailyCsv(data, words), file('daily'));
          }}
        >
          <DownloadIcon />
          <span className='whitespace-normal'>
            {t('usagePage.export.daily', { scope })}
          </span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <p className='px-1.5 py-1 text-xs text-muted-foreground'>
          {t('usagePage.export.hint')}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
