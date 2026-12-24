import { useAuthenticationErrorResolver } from '@nocobase/app-plugin-authentication/client/actions';
import {
  collectUserMenuItems,
  getAvatarInitials,
  resolveMenuTitle,
  resolveUserMenu,
  useClientApplication,
  useHiddenUserMenuItems,
  usePersonalSettingsNavigation,
  useToaster,
  useUserMenuItems,
  type AppClientRegisteredUserMenuItem,
  type UserMenuConfig,
  type UserMenuNode,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { LogOut, UserCog, UserRound } from 'lucide-react';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import manifest from '../../../package.json' with { type: 'json' };
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';

import { useForgetPushDevice } from '#hooks/use-forget-push-device';

import { userMenu as defaultUserMenu } from '../../config/header-menu.js';
import { useAllowedPageIds } from '../../routing/route-context.js';
import { ThemeSettings } from '../../theme/index.js';
import { LanguageSwitcher } from './language-switcher.js';

/** Personal settings, in the dialog or on the page `personalSettings.openMode` names. */
function PersonalSettingsMenuItem(): ReactElement {
  const { t } = useTranslation();
  const { open } = usePersonalSettingsNavigation();
  const { config } = useClientApplication();
  return (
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
  );
}

function LanguageMenuItem(): ReactElement | null {
  return <LanguageSwitcher />;
}

function ThemeMenuItem(): ReactElement {
  return <ThemeSettings />;
}

interface SignOutState {
  readonly isSigningOut: boolean;
  readonly signOut: () => void;
}

/**
 * Sign out lives in UserMenu, which stays mounted, rather than in the entry, which unmounts with the popup: reopening
 * the menu while the request is pending still shows Signing out… and cannot start a second request.
 */
const SignOutContext = createContext<SignOutState | null>(null);

function useSignOut(): SignOutState {
  const { client, signedOut } = useAuthentication();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const pending = useRef(false);
  const { t } = useTranslation();
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const forgetPushDevice = useForgetPushDevice();
  const signOut = (): void => {
    if (pending.current) return;
    pending.current = true;
    setIsSigningOut(true);
    void (async () => {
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
        // The server confirmed it: nobody is signed in here any more, even if reading the session
        // again would fail.
        signedOut();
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
        pending.current = false;
        setIsSigningOut(false);
      }
    })();
  };
  return { isSigningOut, signOut };
}

function SignOutMenuItem(): ReactElement | null {
  const state = useContext(SignOutContext);
  const { t } = useTranslation();
  if (!state) return null;
  return (
    <DropdownMenuItem
      disabled={state.isSigningOut}
      onClick={state.signOut}
      className='gap-2'
    >
      <LogOut className='size-4' />
      {state.isSigningOut
        ? t('account.signingOut', { defaultValue: 'Signing out…' })
        : t('account.signOut', { defaultValue: 'Sign out' })}
    </DropdownMenuItem>
  );
}

function builtIn(
  name: string,
  component: AppClientRegisteredUserMenuItem['component'],
): AppClientRegisteredUserMenuItem {
  return Object.freeze({
    name,
    order: 0,
    component,
    packageName: manifest.name,
    source: 'application',
  });
}

/**
 * The account menu's built-in entries, by the names `userMenu` (`client/config/header-menu.ts`) places them with.
 * `personalSettings` joins only when the application has Personal settings pages.
 */
const PERSONAL_SETTINGS_ITEM = builtIn(
  'personalSettings',
  PersonalSettingsMenuItem,
);
const LANGUAGE_ITEM = builtIn('language', LanguageMenuItem);
const THEME_ITEM = builtIn('theme', ThemeMenuItem);
const SIGN_OUT_ITEM = builtIn('signOut', SignOutMenuItem);

/**
 * The signed-in person's account menu: their name and email at the top, then the built-in entries and those the
 * application and its plugins register (`userMenuItems`), composed by `userMenu`. An item's overlay stays mounted
 * beside the menu, and only for items the composed menu holds.
 */
export function UserMenu({
  menu = defaultUserMenu,
}: {
  /** Replaces `userMenu` from `client/config/header-menu.ts`, for tests or custom shells. */
  readonly menu?: UserMenuConfig;
} = {}): ReactElement {
  const { session, isPending: isLoading } = useAuthentication();
  const identity = session?.user
    ? {
        id: session.user.id,
        fullName: session.user.name,
        email: session.user.email,
        avatar: session.user.image ?? undefined,
      }
    : null;
  const [menuOpen, setMenuOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const { runtime } = useClientApplication();
  const registered = useUserMenuItems();
  const hiddenItems = useHiddenUserMenuItems();
  const allowedPages = useAllowedPageIds();
  const hasPersonalSettings = runtime.routes.some(
    (route) => route.surface === 'personalSettings',
  );
  const nodes = useMemo(
    () =>
      resolveUserMenu(
        [
          ...(hasPersonalSettings ? [PERSONAL_SETTINGS_ITEM] : []),
          ...registered.filter(
            ({ routeId }) => routeId === undefined || allowedPages.has(routeId),
          ),
          LANGUAGE_ITEM,
          THEME_ITEM,
          SIGN_OUT_ITEM,
        ].filter(({ name }) => !hiddenItems.has(name)),
        menu,
      ),
    [allowedPages, hasPersonalSettings, hiddenItems, menu, registered],
  );
  const overlays = useMemo(
    () => collectUserMenuItems(nodes).filter(({ overlay }) => overlay),
    [nodes],
  );
  const closeMenu = (): void => setMenuOpen(false);
  const signOut = useSignOut();
  // The popup mounts while the menu is open; tidy it whenever an entry renders or stops rendering something.
  const [popup, setPopup] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (!popup) return;
    hideEmptySections(popup);
    const observer = new MutationObserver(() => hideEmptySections(popup));
    observer.observe(popup, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [popup]);

  const name =
    identity?.fullName ||
    identity?.email ||
    t('account.fallback', { defaultValue: 'Account' });
  const initials = getAvatarInitials(name, {
    cjk: Boolean(identity?.fullName),
  });

  const renderNode = (node: UserMenuNode): ReactNode => {
    if (node.kind === 'divider')
      return <DropdownMenuSeparator key={node.id} data-user-menu-divider='' />;
    if (node.kind === 'group')
      return (
        <DropdownMenuGroup key={node.id} data-user-menu-group={node.id}>
          <DropdownMenuLabel>
            {resolveMenuTitle(
              node.title,
              t,
              i18n.language,
              node.titleNamespace,
            )}
          </DropdownMenuLabel>
          {node.children.map(renderNode)}
        </DropdownMenuGroup>
      );
    const { component: ItemComponent } = node.item;
    return <ItemComponent key={node.id} closeMenu={closeMenu} />;
  };

  return (
    <SignOutContext.Provider value={signOut}>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger
          openOnHover
          delay={0}
          aria-label={t('account.openMenu', {
            defaultValue: 'Open account menu',
          })}
          className='flex size-10 max-md:size-9 cursor-pointer items-center justify-center rounded-full border border-border bg-background/60 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50'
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
        <DropdownMenuContent ref={setPopup} align='end' className='w-64'>
          <div className='px-2 py-1.5'>
            <p className='truncate text-sm font-medium'>{name}</p>
            {identity?.email ? (
              <p className='truncate text-xs text-muted-foreground'>
                {identity.email}
              </p>
            ) : null}
          </div>
          <DropdownMenuSeparator data-user-menu-divider='' />
          {nodes.map(renderNode)}
        </DropdownMenuContent>
      </DropdownMenu>
      {overlays.map(({ name: itemName, overlay: Overlay }) =>
        Overlay ? <Overlay key={itemName} /> : null,
      )}
    </SignOutContext.Provider>
  );
}

/**
 * Entries may render nothing for this viewer, such as Language with one language or a plugin item the viewer cannot
 * use. Hides the groups left without a menu item and the dividers left at either end or next to another, in place, so
 * no wrapper element changes the menu's structure or keyboard navigation.
 */
function hideEmptySections(container: Element): void {
  for (const group of container.querySelectorAll<HTMLElement>(
    '[data-user-menu-group]',
  )) {
    const empty = !group.querySelector('[role^="menuitem"]');
    if (group.hidden !== empty) group.hidden = empty;
  }
  for (const group of container.querySelectorAll<HTMLElement>(
    '[data-user-menu-group]',
  ))
    trimDividers(group, { skipLabels: true });
  trimDividers(container);
}

/**
 * Inside a group the title is not an entry, so a divider right below it is stray; at the top level the identity heading
 * does count, keeping the line under the name and email.
 */
function trimDividers(
  parent: Element,
  { skipLabels = false }: { readonly skipLabels?: boolean } = {},
): void {
  const isDivider = (element: Element) =>
    element.hasAttribute('data-user-menu-divider');
  let previous: Element | undefined;
  let pendingDivider: HTMLElement | undefined;
  for (const child of parent.children) {
    if (!(child instanceof HTMLElement)) continue;
    if (isDivider(child)) {
      // Hidden until the next visible entry shows that it separates two.
      if (!child.hidden) child.hidden = true;
      if (previous && !pendingDivider) pendingDivider = child;
      continue;
    }
    if (child.hidden) continue;
    if (skipLabels && child.dataset.slot === 'dropdown-menu-label') continue;
    if (pendingDivider && pendingDivider.hidden) pendingDivider.hidden = false;
    pendingDivider = undefined;
    previous = child;
  }
}
