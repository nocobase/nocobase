/**
 * Pieces the department pickers share: a dialog that is centred on wide screens and a full-height sheet rising from
 * the bottom on phones, a search field whose text stays 16px on phones so the browser does not zoom, and the states a
 * list shows while loading, when empty and after a failure.
 */
import { useSwipeDismiss } from '@nocobase/app-client';
import { cn } from 'cn';
import { SearchIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { usePhoneSheet } from '../hooks/use-mobile.js';
import { useDepartmentTranslation } from '../lib/i18n.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Empty, EmptyDescription, EmptyHeader } from './ui/empty.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from './ui/input-group.js';
import { Skeleton } from './ui/skeleton.js';

export interface PickerDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly footer: ReactNode;
  readonly children: ReactNode;
  readonly wide?: boolean;
}

export function PickerDialog({
  open,
  onOpenChange,
  title,
  footer,
  children,
  wide = false,
}: PickerDialogProps): ReactElement {
  const docked = usePhoneSheet();
  const swipeRef = useSwipeDismiss({
    side: docked ? 'bottom' : undefined,
    onDismiss: () => onOpenChange(false),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={swipeRef}
        // The shell opens with no field focused so a phone keyboard does not cover the list.
        initialFocus={false}
        className={cn(
          'flex max-h-[min(48rem,calc(100dvh-2rem))] flex-col gap-4 overflow-hidden',
          wide ? 'sm:max-w-4xl' : 'sm:max-w-xl',
          'max-sm:inset-x-0 max-sm:top-12 max-sm:bottom-0 max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none',
        )}
      >
        <DialogHeader>
          <DialogTitle className='text-lg'>{title}</DialogTitle>
        </DialogHeader>
        <div className='flex min-h-0 flex-1 flex-col gap-3'>{children}</div>
        <DialogFooter className='max-sm:flex-row max-sm:justify-end'>
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function PickerSearch({
  value,
  onChange,
  placeholder,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
}): ReactElement {
  return (
    <InputGroup>
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        type='search'
        value={value}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
}

export function ListLoading(): ReactElement {
  return (
    <div className='flex flex-col gap-2 p-2' aria-busy='true'>
      <Skeleton className='h-6 w-3/4' />
      <Skeleton className='h-6 w-1/2' />
      <Skeleton className='h-6 w-2/3' />
    </div>
  );
}

export function ListEmpty({ text }: { readonly text: string }): ReactElement {
  return (
    <Empty className='border-0 p-6'>
      <EmptyHeader>
        <EmptyDescription>{text}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export function ListFailed({
  onRetry,
}: {
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useDepartmentTranslation();
  return (
    <div
      role='alert'
      className='flex flex-col items-center gap-2 p-6 text-sm text-muted-foreground'
    >
      {t('common.loadFailed')}
      <Button variant='outline' size='sm' onClick={onRetry}>
        {t('common.retry')}
      </Button>
    </div>
  );
}
