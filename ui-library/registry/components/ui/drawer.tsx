import { Drawer as Primitive } from '@base-ui/react/drawer';
import { useOverlayBackDismiss } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { XIcon } from 'lucide-react';
import type { ComponentProps, ReactElement } from 'react';
import { cn } from 'cn';
import { Button } from '#components/ui/button';

/**
 * `left` and `right`, in `swipeDirection` and the content's `side`, name the start and end edges: in a right-to-left
 * language the drawer opens from the opposite edge, and a swipe towards that edge closes it.
 */
export function Drawer({
  backDismiss,
  swipeDirection,
  ...props
}: Primitive.Root.Props & { backDismiss?: boolean }): ReactElement {
  const dismiss = useOverlayBackDismiss({ ...props, backDismiss });
  const { locale, locales } = useLocale();
  const rtl =
    locales.find((item) => item.locale === locale)?.direction === 'rtl';
  return (
    <Primitive.Root
      {...props}
      swipeDirection={rtl ? mirrored(swipeDirection) : swipeDirection}
      {...dismiss}
    />
  );
}

/** Base UI reads swipes in physical directions. */
function mirrored(
  direction: Primitive.Root.Props['swipeDirection'],
): Primitive.Root.Props['swipeDirection'] {
  if (direction === 'left') return 'right';
  if (direction === 'right') return 'left';
  return direction;
}

export const DrawerTrigger: typeof Primitive.Trigger = Primitive.Trigger;
export const DrawerTitle: typeof Primitive.Title = Primitive.Title;
export const DrawerDescription: typeof Primitive.Description =
  Primitive.Description;

export function DrawerHeader({
  className,
  ...props
}: ComponentProps<'div'>): ReactElement {
  return (
    <div
      className={cn('flex flex-col gap-0.5 p-4 font-medium', className)}
      {...props}
    />
  );
}

export function DrawerContent({
  className,
  children,
  showCloseButton = true,
  side,
  container,
  ...props
}: Primitive.Popup.Props & {
  side: 'left' | 'bottom' | 'right';
  container?: Primitive.Portal.Props['container'];
  showCloseButton?: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const position = container ? 'absolute' : 'fixed';
  return (
    <Primitive.Portal container={container}>
      <Primitive.Backdrop
        forceRender
        data-slot='drawer-overlay'
        className={cn(
          position,
          'inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-200 supports-backdrop-filter:backdrop-blur-xs data-starting-style:opacity-0 data-ending-style:opacity-0',
        )}
      />
      <Primitive.Viewport
        className={cn(
          position,
          'inset-0 z-50 flex overflow-clip',
          side === 'bottom'
            ? 'items-end'
            : side === 'right'
              ? 'justify-end'
              : 'justify-start',
        )}
      >
        <Primitive.Popup
          data-slot='drawer-content'
          data-side={side}
          className={cn(
            'relative flex min-h-0 flex-col gap-4 bg-popover text-sm text-popover-foreground shadow-lg outline-none transition-transform duration-200 ease-out data-swiping:transition-none motion-reduce:transition-none max-md:pb-[env(safe-area-inset-bottom)]',
            side === 'bottom'
              ? 'w-full rounded-t-xl border-t [transform:translateY(var(--drawer-swipe-movement-y,0px))] data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)]'
              : 'h-full w-3/4 [transform:translateX(var(--drawer-swipe-movement-x,0px))]',
            side === 'left' &&
              'border-e data-ending-style:[transform:translateX(-100%)] data-starting-style:[transform:translateX(-100%)] rtl:data-ending-style:[transform:translateX(100%)] rtl:data-starting-style:[transform:translateX(100%)]',
            side === 'right' &&
              'border-s data-ending-style:[transform:translateX(100%)] data-starting-style:[transform:translateX(100%)] rtl:data-ending-style:[transform:translateX(-100%)] rtl:data-starting-style:[transform:translateX(-100%)]',
            className,
          )}
          {...props}
        >
          {side === 'bottom' && (
            <div
              aria-hidden
              data-slot='drawer-handle'
              className='mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30'
            />
          )}
          {children}
          {showCloseButton && (
            <Primitive.Close
              render={
                <Button
                  variant='ghost'
                  size='icon-sm'
                  className='absolute top-3 end-3 max-sm:top-1 max-sm:end-1 max-sm:size-[44px]'
                />
              }
            >
              <XIcon />
              <span className='sr-only'>
                {t('actions.close', { defaultValue: 'Close' })}
              </span>
            </Primitive.Close>
          )}
        </Primitive.Popup>
      </Primitive.Viewport>
    </Primitive.Portal>
  );
}
