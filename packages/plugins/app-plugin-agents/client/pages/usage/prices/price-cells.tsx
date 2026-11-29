/**
 * A model's price row cells on the Prices tab: its input, cache read and output prices per million tokens, typed into
 * the page's draft (saved together from the bar at the bottom; Enter in a field saves too), then where the price comes
 * from ("unpriced", "priced", or the pattern it matched). Read-only, the amounts show as text. `actions` adds buttons to
 * the last cell.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { KeyboardEvent, ReactElement, ReactNode } from 'react';

import type { ModelPrice } from '../../../../shared/reports.js';
import { AgTag } from '../../../components/ag-tag.js';
import { Badge } from '../../../components/ui/badge.js';
import { Input } from '../../../components/ui/input.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table.js';
import { amountText, parseAmount, type AmountTexts } from './model.js';

export function PriceCells({
  model,
  price,
  exact,
  canEdit,
  texts,
  onChange,
  onSubmit,
  recent,
  actions,
}: {
  readonly model: string;
  /** The price that applies, saved for this model or matched by a pattern; null when none does. */
  readonly price: ModelPrice | null;
  /** Whether `price` was saved for this model itself rather than matched by a pattern. */
  readonly exact: boolean;
  readonly canEdit: boolean;
  /** What the fields hold. */
  readonly texts: AmountTexts;
  readonly onChange: (texts: AmountTexts) => void;
  /** Enter in a field: save the page. */
  readonly onSubmit: () => void;
  /** The "last 30 days" cell's text; the column is left out when undefined. */
  readonly recent?: string;
  readonly actions?: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  const via = price && !exact ? price.model : null;
  const source = !price ? (
    <AgTag tone='warning' dot title={t('prices.price.unpricedHint')}>
      {t('prices.price.unpriced')}
    </AgTag>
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
  ) : (
    <AgTag tone='success' dot>
      {t('prices.price.priced')}
    </AgTag>
  );
  const recentCell =
    recent === undefined ? null : (
      <TableCell className='hidden text-right text-muted-foreground tabular-nums md:table-cell'>
        {recent}
      </TableCell>
    );

  if (!canEdit)
    return (
      <>
        <TableCell className='text-right tabular-nums'>
          {price ? amountText(price.inputPerM) : '—'}
        </TableCell>
        <TableCell className='hidden text-right tabular-nums sm:table-cell'>
          {price ? amountText(price.cacheReadPerM) : '—'}
        </TableCell>
        <TableCell className='text-right tabular-nums'>
          {price ? amountText(price.outputPerM) : '—'}
        </TableCell>
        {recentCell}
        <TableCell className='text-right'>{source}</TableCell>
      </>
    );

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSubmit();
    }
  };
  const amount = (
    field: keyof AmountTexts,
    label: string,
    placeholder: string,
    unpriced: boolean,
  ) => {
    const value = texts[field];
    return (
      <Input
        className='ml-auto h-7 w-24 text-right tabular-nums'
        data-unpriced={(unpriced && !value.trim()) || undefined}
        inputMode='decimal'
        placeholder={placeholder}
        aria-label={label}
        aria-invalid={parseAmount(value) === null || undefined}
        value={value}
        onChange={(event) =>
          onChange({ ...texts, [field]: event.target.value })
        }
        onKeyDown={onKeyDown}
      />
    );
  };

  return (
    <>
      <TableCell>
        {amount('input', t('prices.price.inputOf', { model }), '—', !price)}
      </TableCell>
      <TableCell className='hidden sm:table-cell'>
        {amount(
          'cacheRead',
          t('prices.price.cacheReadOf', { model }),
          '—',
          false,
        )}
      </TableCell>
      <TableCell>
        {amount('output', t('prices.price.outputOf', { model }), '—', !price)}
      </TableCell>
      {recentCell}
      <TableCell>
        <div className='flex items-center justify-end gap-1'>
          {source}
          {actions}
        </div>
      </TableCell>
    </>
  );
}

/** A price table: the model column, the input, cache read and output prices, optionally the last 30 days, the state. */
export function PriceTable({
  label,
  model,
  recent = false,
  children,
}: {
  readonly label: string;
  /** The first column's heading. */
  readonly model: string;
  /** Whether rows have a "last 30 days" cell. */
  readonly recent?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow className='hover:bg-transparent'>
          <TableHead className='px-3'>{model}</TableHead>
          <TableHead className='w-28 text-right'>
            {t('prices.price.input')}
          </TableHead>
          <TableHead className='hidden w-28 text-right sm:table-cell'>
            {t('prices.price.cacheRead')}
          </TableHead>
          <TableHead className='w-28 text-right'>
            {t('prices.price.output')}
          </TableHead>
          {recent ? (
            <TableHead className='hidden w-32 text-right md:table-cell'>
              {t('prices.price.recent')}
            </TableHead>
          ) : null}
          <TableHead className='w-32 pr-3 text-right'>
            {t('prices.price.status')}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  );
}
