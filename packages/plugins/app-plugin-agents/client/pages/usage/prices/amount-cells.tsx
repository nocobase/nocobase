/** The Prices tab's pieces: a price's status badge, and a row's three typed amounts. */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { Badge } from '../../../components/ui/badge.js';
import { Input } from '../../../components/ui/input.js';
import { TableCell } from '../../../components/ui/table.js';
import { cn } from 'cn';
import { amountText } from './model.js';
import { invalidAmount, type Amounts } from './price-draft.js';

export function StatusBadge({
  state,
}: {
  readonly state: 'priced' | 'unpriced' | 'subscription';
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1 border-transparent',
        state === 'priced' &&
          'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
        state === 'unpriced' &&
          'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
        state === 'subscription' && 'bg-muted text-muted-foreground',
      )}
    >
      <span className='size-1.5 rounded-full bg-current' aria-hidden='true' />
      {t(`usagePage.prices.status.${state}`)}
    </Badge>
  );
}

/** An amount being typed: right-aligned, red when it is not a number of 0 or more. */
export function AmountInput({
  value,
  label,
  placeholder,
  disabled,
  warn,
  onChange,
}: {
  readonly value: string;
  readonly label: string;
  readonly placeholder: string;
  readonly disabled: boolean;
  readonly warn?: boolean;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <Input
      className={cn(
        'h-8 w-20 text-right tabular-nums sm:w-24',
        warn && 'border-amber-400 dark:border-amber-700',
      )}
      inputMode='decimal'
      aria-label={label}
      aria-invalid={invalidAmount(value) || undefined}
      placeholder={placeholder}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

/** A row's three amounts. */
export function AmountCells({
  amounts,
  model,
  canEdit,
  warn,
  placeholder,
  onChange,
}: {
  readonly amounts: Amounts;
  readonly model: string;
  readonly canEdit: boolean;
  readonly warn: boolean;
  /** What the empty amounts show: the price that applies otherwise. */
  readonly placeholder?: Amounts;
  readonly onChange: (amounts: Amounts) => void;
}): ReactElement {
  const { t } = useTranslation();
  const field = (name: keyof Amounts) =>
    !canEdit ? (
      <span className='tabular-nums'>
        {amounts[name].trim()
          ? amountText(Number(amounts[name]))
          : name === 'cacheRead' && amounts.input.trim()
            ? amountText(Number(amounts.input))
            : '—'}
      </span>
    ) : (
      <AmountInput
        value={amounts[name]}
        label={t(`usagePage.prices.amountLabel.${name}`, { model })}
        placeholder={
          placeholder?.[name] ||
          (name === 'cacheRead' ? t('usagePage.prices.sameAsInput') : '—')
        }
        disabled={!canEdit}
        warn={warn && name !== 'cacheRead'}
        onChange={(value) => onChange({ ...amounts, [name]: value })}
      />
    );
  return (
    <>
      <TableCell>{field('input')}</TableCell>
      <TableCell className='hidden sm:table-cell'>
        {field('cacheRead')}
      </TableCell>
      <TableCell>{field('output')}</TableCell>
    </>
  );
}
