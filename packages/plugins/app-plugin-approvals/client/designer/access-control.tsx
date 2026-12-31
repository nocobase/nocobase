/**
 * A field's access at one step (ui.md 5.6): hidden, read, edit or required, as a coloured pill with a menu in the
 * matrix, or as four segments where the steps are listed one at a time (the node panel, a phone). A relation field is
 * only hidden or read; a CC step only reads.
 */
import { cn } from 'cn';
import { Check, ChevronDown, EyeOff } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { FieldAccess } from '../../shared/definition.js';
import { SegmentedControl } from './segmented-control.js';
import { ACCESS } from './access.js';

const PILL: Readonly<Record<FieldAccess, string>> = {
  req: 'border-primary bg-primary text-primary-foreground',
  edit: 'border-primary/35 bg-accent text-accent-foreground',
  read: 'border-input bg-card text-foreground',
  hide: 'border-transparent bg-muted font-normal text-muted-foreground',
};

const SEGMENT: Readonly<Record<FieldAccess, string>> = {
  hide: 'aria-pressed:bg-muted aria-pressed:text-foreground',
  read: 'aria-pressed:bg-foreground aria-pressed:text-background',
  edit: 'aria-pressed:bg-accent aria-pressed:text-accent-foreground',
  req: 'aria-pressed:bg-primary aria-pressed:text-primary-foreground',
};

/** The cell of the matrix: the access as a pill, a menu with what each one means, a dot when it changed. */
export function AccessPill({
  value,
  choices,
  label,
  changed,
  disabled,
  onChange,
}: {
  value: FieldAccess;
  choices: readonly FieldAccess[];
  label: string;
  changed: boolean;
  disabled: boolean;
  onChange: (access: FieldAccess) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        aria-label={label}
        data-access={value}
        className={cn(
          'relative inline-flex h-7 min-w-24 items-center justify-between gap-1.5 rounded-md border pr-1.5 pl-2 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default',
          PILL[value],
        )}
      >
        <span className='inline-flex items-center gap-1.5'>
          {value === 'hide' ? (
            <EyeOff aria-hidden className='size-3.5' />
          ) : null}
          {t(`admin.designerView.access.${value}`)}
        </span>
        {disabled ? null : (
          <ChevronDown aria-hidden className='size-3.5 opacity-50' />
        )}
        {changed ? (
          <span
            aria-label={t('admin.designerView.changed')}
            className='absolute -top-1 -right-1 size-2 rounded-full border-2 border-card bg-(--status-warning)'
          />
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-60'>
        {ACCESS.map((choice) => (
          <DropdownMenuItem
            key={choice}
            disabled={!choices.includes(choice)}
            onClick={() => onChange(choice)}
            className='items-start'
          >
            <Check
              aria-hidden
              className={cn('mt-0.5', choice !== value && 'invisible')}
            />
            <span>
              <span className='block'>
                {t(`admin.designerView.access.${choice}`)}
              </span>
              <span className='block text-xs text-muted-foreground'>
                {t(`admin.designerView.accessHint.${choice}`)}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The access as four segments, for one step at a time. */
export function AccessSegments({
  value,
  choices,
  label,
  disabled,
  onChange,
}: {
  value: FieldAccess;
  choices: readonly FieldAccess[];
  label: string;
  disabled: boolean;
  onChange: (access: FieldAccess) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <SegmentedControl
      label={label}
      value={value}
      disabled={disabled}
      onChange={onChange}
      options={ACCESS.map((choice) => ({
        value: choice,
        label: t(`admin.designerView.access.${choice}`),
        disabled: !choices.includes(choice),
        className: SEGMENT[choice],
      }))}
    />
  );
}
