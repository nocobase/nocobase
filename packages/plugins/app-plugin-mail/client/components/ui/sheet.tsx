import {
  OverlayActionsContext,
  useOverlayBackDismiss,
  useSwipeDismiss,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import * as React from 'react';
import { Dialog as SheetPrimitive } from '@base-ui/react/dialog';
import { cn } from 'cn';

import { Button } from './button.js';
import { XIcon } from 'lucide-react';

function Sheet({
  backDismiss,
  ...props
}: SheetPrimitive.Root.Props & { backDismiss?: boolean }): React.JSX.Element {
  const dismiss = useOverlayBackDismiss({ ...props, backDismiss });
  return (
    <OverlayActionsContext value={dismiss.actionsRef}>
      <SheetPrimitive.Root data-slot='sheet' {...props} {...dismiss} />
    </OverlayActionsContext>
  );
}

function SheetTrigger({
  ...props
}: SheetPrimitive.Trigger.Props): React.JSX.Element {
  return <SheetPrimitive.Trigger data-slot='sheet-trigger' {...props} />;
}

function SheetClose({
  ...props
}: SheetPrimitive.Close.Props): React.JSX.Element {
  return <SheetPrimitive.Close data-slot='sheet-close' {...props} />;
}

function SheetPortal({
  ...props
}: SheetPrimitive.Portal.Props): React.JSX.Element {
  return <SheetPrimitive.Portal data-slot='sheet-portal' {...props} />;
}

function SheetOverlay({
  className,
  ...props
}: SheetPrimitive.Backdrop.Props): React.JSX.Element {
  return (
    <SheetPrimitive.Backdrop
      data-slot='sheet-overlay'
      className={cn(
        'fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs',
        className,
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  closeLabel,
  ref,
  ...props
}: SheetPrimitive.Popup.Props & {
  side?: 'top' | 'right' | 'bottom' | 'left';
  showCloseButton?: boolean;
  closeLabel?: string;
}): React.JSX.Element {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const swipeRef = useSwipeDismiss({ side, ref });
  return (
    <SheetPortal>
      {/* Base UI leaves out the backdrop of a dialog opened inside another one; render it anyway, so the layer below
          takes no taps or clicks while this one is open. */}
      <SheetOverlay forceRender />
      <SheetPrimitive.Popup
        ref={swipeRef}
        data-slot='sheet-content'
        data-side={side}
        className={cn(
          'fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 max-md:data-[side=bottom]:pb-[env(safe-area-inset-bottom)] max-md:data-[side=right]:pb-[env(safe-area-inset-bottom)] max-md:data-[side=left]:pb-[env(safe-area-inset-bottom)] data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm',
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot='sheet-close'
            render={
              <Button
                variant='ghost'
                className='absolute top-3 right-3 max-sm:top-1 max-sm:right-1 max-sm:size-[44px]'
                size='icon-sm'
              />
            }
          >
            <XIcon />
            <span className='sr-only'>
              {closeLabel ?? t('dev.closePanel', { defaultValue: 'Close' })}
            </span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

function SheetHeader({
  className,
  ...props
}: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot='sheet-header'
      className={cn('flex flex-col gap-0.5 p-4', className)}
      {...props}
    />
  );
}

function SheetFooter({
  className,
  ...props
}: React.ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot='sheet-footer'
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: SheetPrimitive.Title.Props): React.JSX.Element {
  return (
    <SheetPrimitive.Title
      data-slot='sheet-title'
      className={cn(
        'font-heading text-base font-medium text-foreground',
        className,
      )}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props): React.JSX.Element {
  return (
    <SheetPrimitive.Description
      data-slot='sheet-description'
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
