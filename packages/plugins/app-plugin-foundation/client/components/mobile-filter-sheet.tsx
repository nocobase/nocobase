import { useTranslation } from '@nocobase/i18n/client';
import { FilterIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { FOUNDATION_PACKAGE } from '../../shared/access.js';
import { Button } from './ui/button.js';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from './ui/drawer.js';

export function MobileFilterField({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='flex flex-col gap-2 [&>*:last-child]:w-full'>
      <span className='text-sm font-medium text-foreground'>{label}</span>
      {children}
    </div>
  );
}

export function MobileFilterSheet({
  title,
  count,
  clearLabel,
  doneLabel,
  onClear,
  children,
}: {
  readonly title: string;
  readonly count: number;
  readonly clearLabel?: string;
  readonly doneLabel?: string;
  readonly onClear?: () => void;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(FOUNDATION_PACKAGE);
  const [open, setOpen] = useState(false);
  const hasClear = Boolean(onClear && clearLabel);
  const doneText = doneLabel ?? t('actions.done', { defaultValue: 'Done' });
  return (
    <Drawer swipeDirection='down' open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='relative shrink-0'
            aria-label={count > 0 ? `${title} (${count})` : title}
          />
        }
      >
        <FilterIcon aria-hidden='true' />
        {count > 0 ? (
          <span
            aria-hidden='true'
            className='absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground tabular-nums'
          >
            {count}
          </span>
        ) : null}
      </DrawerTrigger>
      <DrawerContent
        side='bottom'
        showCloseButton={false}
        className='max-h-[calc(100dvh-2rem)] gap-0 rounded-t-2xl'
      >
        <DrawerHeader className='items-center pt-3 pb-4 text-center'>
          <DrawerTitle className='font-heading text-base font-semibold text-foreground'>
            {title}
          </DrawerTitle>
        </DrawerHeader>
        <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-5'>
          {children}
        </div>
        <div
          className={
            hasClear
              ? 'grid shrink-0 grid-cols-2 gap-3 px-4 pt-2 pb-4'
              : 'flex shrink-0 px-4 pt-2 pb-4'
          }
        >
          {hasClear ? (
            <Button
              type='button'
              variant='outline'
              className='w-full'
              disabled={count === 0}
              onClick={() => onClear?.()}
            >
              {clearLabel}
            </Button>
          ) : null}
          <Button
            type='button'
            className='w-full'
            onClick={() => setOpen(false)}
          >
            {doneText}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
