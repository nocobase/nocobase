/**
 * The model use outside runs and conversations: embeddings, reranking and utility texts the application asked for, by
 * purpose, caller and model.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { ModelUsageReport } from '../../../shared/reports.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { formatCost, formatTokens } from './model.js';

/** Model use outside runs, one row per purpose, caller and model. */
export function OtherModelUse({
  report,
}: {
  readonly report: ModelUsageReport;
}): ReactElement | null {
  const { t } = useTranslation();
  const { locale } = useLocale();
  if (report.rows.length === 0) return null;
  const tokens = (value: number) => formatTokens(value, locale);
  return (
    <section className='space-y-2' aria-labelledby='ag-usage-other'>
      <div>
        <h2 id='ag-usage-other' className='text-sm font-medium'>
          {t('usage.otherUse.title')}
        </h2>
        <p className='text-xs text-muted-foreground'>
          {t('usage.otherUse.description')}
        </p>
      </div>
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
            {report.rows.map((row) => (
              <TableRow
                key={`${row.purpose}:${row.source}:${row.modelService}:${row.model}`}
              >
                <TableCell>
                  {t(`usage.otherUse.purposes.${row.purpose}`)}
                </TableCell>
                <TableCell className='font-mono text-xs'>
                  {row.source}
                </TableCell>
                <TableCell className='max-w-64 truncate'>
                  {row.model}{' '}
                  <span className='text-muted-foreground'>
                    ({row.modelService})
                  </span>
                </TableCell>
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
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
