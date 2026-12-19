import { useAuthenticationErrorResolver } from '@nocobase/app-plugin-authentication/client/actions';
import {
  getAvatarInitials,
  useClientApplication,
  usePersonalSettingsNavigation,
  useToaster,
  useUserMenuItems,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { LogOut, UserCog, UserRound } from 'lucide-react';
import {
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
} from 'react';

import {
  clearRouteOverlayUncoverHover,
  isRouteOverlayUncoverHover,
} from '#components/use-route-overlay';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';

import { useForgetPushDevice } from '#hooks/use-forget-push-device';

import { ThemeSettings } from '../../theme/index.js';
import { LanguageSwitcher } from './language-switcher.js';

export function UserMenu(): ReactElement {
  const {
    client,
    session,
    isPending: isLoading,
    refresh,
  } = useAuthentication();
  const identity = session?.user
    ? {
        id: session.user.id,
        fullName: session.user.name,
        email: session.user.email,
        avatar: session.user.image ?? undefined,
      }
    : null;
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const suppressHoverUntilLeaveRef = useRef(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { t } = useTranslation();
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const { open } = usePersonalSettingsNavigation();
  const forgetPushDevice = useForgetPushDevice();
  const { config, runtime } = useClientApplication();
  const userMenuItems = useUserMenuItems();
  const hasPersonalSettings = runtime.routes.some(
    (route) => route.surface === 'personalSettings',
  );
  const closeMenu = (): void => setMenuOpen(false);
  const handleOpenChange: NonNullable<
    ComponentProps<typeof DropdownMenu>['onOpenChange']
  > = (nextOpen, eventDetails) => {
    if (nextOpen && eventDetails.reason === 'trigger-hover') {
      if (
        suppressHoverUntilLeaveRef.current ||
        isRouteOverlayUncoverHover(triggerRef.current, eventDetails.event)
      ) {
        suppressHoverUntilLeaveRef.current = true;
        eventDetails.cancel();
        return;
      }
    } else if (nextOpen) {
      suppressHoverUntilLeaveRef.current = false;
      clearRouteOverlayUncoverHover();
    }
    setMenuOpen(nextOpen);
  };

  const name =
    identity?.fullName ||
    identity?.email ||
    t('account.fallback', { defaultValue: 'Account' });
  const initials = getAvatarInitials(name, {
    cjk: Boolean(identity?.fullName),
  });

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger
          ref={triggerRef}
          openOnHover
          delay={0}
          onMouseLeave={() => {
            if (suppressHoverUntilLeaveRef.current) {
              suppressHoverUntilLeaveRef.current = false;
              clearRouteOverlayUncoverHover();
            }
          }}
          aria-label={t('account.openMenu', {
            defaultValue: 'Open account menu',
          })}
          className='flex size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-background/60 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50'
        >
          {identity?.avatar ? (
            <img
              src={identity.avatar}
              alt=''
              className='size-full rounded-full object-cover'
            />
          ) : (
            <span className='grid size-full place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground'>
              {isLoading ? <UserRound className='size-4' /> : initials}
            </span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-64'>
          <div className='px-2 py-1.5'>
            <p className='truncate text-sm font-medium'>{name}</p>
            {identity?.email ? (
              <p className='truncate text-xs text-muted-foreground'>
                {identity.email}
              </p>
            ) : null}
          </div>
          <DropdownMenuSeparator />
          {/* Personal settings come first; Language and Theme stay below as shortcuts to the same preferences. */}
          {hasPersonalSettings && (
            <DropdownMenuItem
              className='gap-2'
              onClick={() => {
                open(
                  config.get('personalSettings.openMode') === 'dialog'
                    ? 'dialog'
                    : 'page',
                );
              }}
            >
              <UserCog className='size-4' />
              {t('settings.personal.title')}
            </DropdownMenuItem>
          )}
          {userMenuItems.map(({ name: itemName, component: ItemComponent }) => (
            <ItemComponent key={itemName} closeMenu={closeMenu} />
          ))}
          <LanguageSwitcher />
          <ThemeSettings />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={isLoggingOut}
            onClick={() => {
              void (async () => {
                setIsLoggingOut(true);
                try {
                  await forgetPushDevice();
                  // Better Auth returns API failures as data rather than throwing.
                  const result = await client.signOut();
                  if (result.error) {
                    toaster.show({
                      type: 'error',
                      title:
                        resolveError(result.error)?.message ??
                        t('account.signOutFailed', {
                          defaultValue: 'Unable to sign out. Please try again.',
                        }),
                    });
                    return;
                  }
                  await refresh();
                } catch (error) {
                  toaster.show({
                    type: 'error',
                    title:
                      resolveError(error)?.message ??
                      t('account.signOutFailed', {
                        defaultValue: 'Unable to sign out. Please try again.',
                      }),
                  });
                } finally {
                  setIsLoggingOut(false);
                }
              })();
            }}
            className='gap-2'
          >
            <LogOut className='size-4' />
            {isLoggingOut
              ? t('account.signingOut', { defaultValue: 'Signing out…' })
              : t('account.signOut', { defaultValue: 'Sign out' })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {userMenuItems.map(({ name: itemName, overlay: Overlay }) =>
        Overlay ? <Overlay key={itemName} /> : null,
      )}
    </>
  );
}
