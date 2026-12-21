import { FilterIcon, XIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { Button } from '#components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '#components/ui/sheet';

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
  onClear,
  children,
}: {
  readonly title: string;
  readonly count: number;
  readonly clearLabel?: string;
  readonly onClear?: () => void;
  readonly children: ReactNode;
}): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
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
      </SheetTrigger>
      <SheetContent side='bottom' className='max-h-[calc(100dvh-2rem)] gap-0'>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className='flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-4'>
          {children}
        </div>
        {count > 0 && onClear && clearLabel ? (
          <div className='border-t px-4 py-3'>
            <Button
              type='button'
              variant='outline'
              className='w-full'
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              <XIcon aria-hidden='true' />
              {clearLabel}
            </Button>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
