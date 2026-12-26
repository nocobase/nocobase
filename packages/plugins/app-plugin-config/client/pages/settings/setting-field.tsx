/** What a setting's label row shows: that it is locked, and the way back to its default. */
import { Lock, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';

import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import type { Translate } from '../../lib/format.js';
import type { Field } from './fields.js';

/** Why a control cannot be changed, when the setting itself says so. */
export function LockNote({
  field,
  t,
}: {
  readonly field: Field;
  readonly t: Translate;
}): ReactNode {
  if (field.editable || !field.item) return null;
  return (
    <StatusBadge tone={field.item.source === 'env' ? 'warning' : 'neutral'}>
      <Lock aria-hidden />
      {field.item.source === 'env' && field.item.variable
        ? field.item.variable
        : t('panel.readOnly')}
    </StatusBadge>
  );
}

/**
 * Returns a changed setting to the value the deployment or the defaults give: a small ghost button with a restore icon on
 * its label row, visible without hovering yet lighter than the form's own actions.
 */
export function ResetButton({
  field,
  label,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly t: Translate;
}): ReactNode {
  if (!field.reset) return null;
  const base = field.item?.baseValue;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='xs'
            data-reset={field.path}
            aria-label={`${t('item.reset')}: ${label}`}
            onClick={field.reset}
            className='-my-0.5 text-primary hover:bg-primary/10 hover:text-primary'
          />
        }
      >
        <RotateCcw aria-hidden data-icon='inline-start' />
        {t('item.reset')}
      </TooltipTrigger>
      <TooltipContent>
        {field.resetHint
          ? field.resetHint
          : (typeof base === 'string' && base) || typeof base === 'boolean'
            ? t('item.willReset', { value: String(base) })
            : t('item.reset')}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * A setting's label row, the same for every kind of control: its name, a quiet tag such as "Dark preview", that it is
 * locked, and on the right the way back to its default.
 */
export function FieldHeader({
  field,
  label,
  htmlFor,
  labelId,
  tag,
  control,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  /** A control that sits right after the label, such as a switch. */
  readonly control?: ReactNode;
  /** The control the label names, for a single input. */
  readonly htmlFor?: string;
  /** The label's id, for a group the label names through `aria-labelledby`. */
  readonly labelId?: string;
  readonly tag?: ReactNode;
  readonly t: Translate;
}): ReactNode {
  return (
    <div className='flex min-h-5 items-center justify-between gap-2'>
      <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
        {htmlFor ? (
          <label htmlFor={htmlFor} className='text-sm leading-5 font-medium'>
            {label}
          </label>
        ) : (
          <p id={labelId} className='text-sm leading-5 font-medium'>
            {label}
          </p>
        )}
        {tag && (
          <span className='rounded-sm bg-muted px-1.5 text-xs leading-5 text-muted-foreground'>
            {tag}
          </span>
        )}
        {control}
        <LockNote field={field} t={t} />
      </div>
      <ResetButton field={field} label={label} t={t} />
    </div>
  );
}

/** Below a control, says the last save was refused for its value. */
export function RefusedNote({
  field,
  id,
  t,
}: {
  readonly field: Field;
  readonly id?: string;
  readonly t: Translate;
}): ReactNode {
  if (!field.refused) return null;
  return (
    <p id={id} className='text-xs text-destructive'>
      {t('settings.valueRefused')}
    </p>
  );
}
