/** What a setting's control shows beside it: that it is locked or unsaved, and the way back to its default. */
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

export function Unsaved({
  field,
  t,
}: {
  readonly field: Field;
  readonly t: Translate;
}): ReactNode {
  return field.draft ? (
    <StatusBadge tone='info'>{t('item.unsaved')}</StatusBadge>
  ) : null;
}

/** Returns a changed setting to the value the deployment or the defaults give. */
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
            size='icon-sm'
            aria-label={`${t('item.reset')}: ${label}`}
            onClick={field.reset}
          />
        }
      >
        <RotateCcw aria-hidden />
      </TooltipTrigger>
      <TooltipContent>
        {typeof base === 'string' && base
          ? t('item.willReset', { value: base })
          : t('item.reset')}
      </TooltipContent>
    </Tooltip>
  );
}
