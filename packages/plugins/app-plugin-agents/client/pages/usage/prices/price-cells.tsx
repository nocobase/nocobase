/**
 * A compact, read-only price table: the model, then what it costs per million tokens of input, output, cache reads
 * and cache writes in its currency, then where the price comes from ("unpriced", or the pattern it matched) and, for
 * who may change prices, the button that opens the price dialog (`price-dialog.tsx`). It scrolls sideways on a narrow
 * screen rather than squeezing the model's name.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { PencilIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import type { ModelPrice } from '../../../../shared/reports.js';
import { Badge } from '../../../components/ui/badge.js';
import { Button } from '../../../components/ui/button.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table.js';
import { priceText } from './model.js';

export function PriceRow({
  label,
  model,
  price,
  exact,
  full = true,
  canEdit,
  onEdit,
  actions,
}: {
  /** The row's name for assistive technology and the edit button (`Team · gpt-5`). */
  readonly label: string;
  /** The model cell's content. */
  readonly model: ReactNode;
  /** The price that applies, saved for this model or matched by a pattern; null when none does. */
  readonly price: ModelPrice | null;
  /** Whether `price` was saved for this model itself rather than matched by a pattern. */
  readonly exact: boolean;
  /** Whether output and cache are priced too (a chat model or a coding tool's), or the input only. */
  readonly full?: boolean;
  readonly canEdit: boolean;
  readonly onEdit: () => void;
  readonly actions?: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const via = price && !exact ? price.model : null;
  const amount = (value: number | undefined, shown = true) =>
    price && shown && value !== undefined ? (
      priceText(value, price.currency, locale)
    ) : (
      <span className='text-muted-foreground'>—</span>
    );
  return (
    <TableRow aria-label={label}>
      <TableCell className='min-w-48 px-3'>{model}</TableCell>
      <TableCell className='text-right tabular-nums'>
        {amount(price?.inputPerM)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {amount(price?.outputPerM, full)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {amount(price?.cacheReadPerM, full)}
      </TableCell>
      <TableCell className='text-right tabular-nums'>
        {amount(price?.cacheWritePerM, full)}
      </TableCell>
      <TableCell className='pr-3'>
        <div className='flex items-center justify-end gap-1'>
          {!price ? (
            <Badge variant='outline' title={t('prices.price.unpricedHint')}>
              {t('prices.price.unpriced')}
            </Badge>
          ) : via ? (
            <Badge
              variant='secondary'
              className='max-w-40 font-mono'
              title={t('prices.price.viaHint', { pattern: via })}
            >
              <span className='truncate'>
                {t('prices.price.via', { pattern: via })}
              </span>
            </Badge>
          ) : null}
          {canEdit ? (
            <Button
              variant='ghost'
              size='icon-sm'
              aria-label={t('prices.price.edit', { model: label })}
              title={t('prices.price.edit', { model: label })}
              onClick={onEdit}
            >
              <PencilIcon />
            </Button>
          ) : null}
          {actions}
        </div>
      </TableCell>
    </TableRow>
  );
}

/** The model column, then the amounts per million tokens, then the row's state and actions. */
export function PriceTable({
  label,
  model,
  children,
}: {
  readonly label: string;
  /** The first column's heading. */
  readonly model: string;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='overflow-x-auto rounded-lg border'>
      <Table aria-label={label}>
        <TableHeader>
          <TableRow className='hover:bg-transparent'>
            <TableHead className='px-3'>{model}</TableHead>
            <TableHead className='text-right'>
              {t('prices.price.input')}
            </TableHead>
            <TableHead className='text-right'>
              {t('prices.price.output')}
            </TableHead>
            <TableHead className='text-right'>
              {t('prices.price.cacheRead')}
            </TableHead>
            <TableHead className='text-right'>
              {t('prices.price.cacheWrite')}
            </TableHead>
            <TableHead className='w-24 pr-3'>
              <span className='sr-only'>{t('prices.price.state')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}
