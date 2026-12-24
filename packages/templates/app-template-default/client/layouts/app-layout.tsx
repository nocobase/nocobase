import { useSyncServerLocale } from '@nocobase/app-plugin-i18n/client';
import {
  Fragment,
  useMemo,
  useState,
  type CSSProperties,
  type ReactElement,
} from 'react';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { Outlet, useLocation } from 'react-router';

import { BrandWatermark } from '#components/brand-watermark';
import { Breadcrumbs } from '#components/breadcrumbs';
import { NetworkStatusBar } from '#components/network-status-bar';

import { PersonalSettingsDialog } from '../routing/personal-settings-dialog.js';
import { ThemeAccountSync } from '../theme/theme-account.js';
import { RouteTreeProvider } from '../routing/route-context.js';
import { RouteLeaveBoundary } from '../routing/route-leave-boundary.js';

import {
  AppAsideOutlet,
  AppLayoutProviders,
  collectMenuRouteItems,
  NavigationSelectionProvider,
  PageBreadcrumbProvider,
  PersonalSettingsBackground,
  resolveAppMenu,
  resolveMenuTitle,
  resolveSettingsMenu,
  RouteSidebarContext,
  routeKey,
  selectNavigationId,
  useMenuFolds,
  useNavigationSelectionValue,
  type AppMenuConfig,
  type SidebarMenusConfig,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { LayoutHeader } from './components/layout-header.js';
import {
  AppSidebar,
  AppSidebarProvider,
  AppSidebarToggle,
} from './components/app-sidebar.js';
import { NavigationMenu } from './components/navigation-menu.js';
import { HeaderActions } from './components/header-actions.js';
import { AppSidebarFooter } from './components/sidebar-footer.js';
import { SettingsBack } from './components/settings-back.js';
import {
  ComposedNavigation,
  SettingsNavigation,
} from './components/settings-navigation.js';
import { SettingsTop } from './components/settings-top.js';
import { PersonalSettingsIdentity } from './components/personal-settings-identity.js';
import {
  RouteSidebarContent,
  RouteSidebarFooterItems,
  RouteSidebarTop,
} from './components/route-sidebar-controls.js';
import {
  appMenu as defaultAppMenu,
  sidebarMenus as defaultSidebarMenus,
} from '../config/app-menu.js';
import {
  personalSettingsMenu,
  systemSettingsMenu,
} from '../config/settings-menu.js';
import {
  buildPersonalSettingsNavigation,
  buildRouteSidebarNavigation,
  buildSettingsNavigation,
  collapseRouteSidebars,
  declaredNavigationKey,
  findActiveRouteSidebar,
  matchRouteTree,
  routeSidebarMenu,
  promotedSettingsNavigation,
  useRouteNavigation,
  selectedNavigationId,
} from '../routing/route-navigation.js';
import { SETTINGS_HOME } from '#lib/navigation-transform';
import { brandImageSrc } from '#lib/brand-image';
import { useShellConfig } from '#lib/shell-config';
import {
  isPersonalSettingsPath,
  isSettingsPath,
  SidebarReturnContext,
  useSidebarReturn,
  withSettingsShell,
  type SidebarReturnArea,
} from '../routing/settings-shell.js';

// The width the shell gives its pages, published to them so a child page layer keeps the same width. Outside the
// shell the variable is unset, so a layer in a standalone page (`layout: 'none'`) spans the width that page gives it.
const CONTENT_WIDTH = {
  '--app-layout-content-width': 'var(--app-content-max-width)',
} as CSSProperties;
const FULL_WIDTH = { '--app-layout-content-width': 'none' } as CSSProperties;

export interface AppLayoutProps {
  readonly routes: readonly AppClientRegisteredRoute[];
  /** Optional override for `client/config/app-menu.ts`'s `appMenu` (used by tests or custom shells). */
  readonly appMenu?: AppMenuConfig;
  /** Optional override for `client/config/app-menu.ts`'s `sidebarMenus`, the menus of route sidebars. */
  readonly sidebarMenus?: SidebarMenusConfig;
}

export function AppLayout(props: AppLayoutProps): ReactElement {
  // Outside the shell so the menus read the entry a page declares with `useNavigationSelection`.
  return (
    <NavigationSelectionProvider>
      <AppLayoutShell {...props} />
    </NavigationSelectionProvider>
  );
}

function AppLayoutShell({
  routes: registered,
  appMenu = defaultAppMenu,
  sidebarMenus = defaultSidebarMenus,
}: AppLayoutProps): ReactElement {
  // The browser decides what it renders; this tells the server the same language so its messages match.
  useSyncServerLocale();

  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  // `client.systemSettings.entry` and `client.app.watermark` from config.yml, rendered into the page.
  const { systemSettings, brand } = useShellConfig();
  // The router already gathers settings pages under the Settings group; a layout given the registered routes does too.
  const routes = useMemo(() => withSettingsShell(registered), [registered]);
  const { items, catalog, denied, loading } = useRouteNavigation(
    routes,
    sidebarMenus,
  );
  const access = useMemo(() => ({ denied, loading }), [denied, loading]);
  // System and personal settings pages replace the application's menu with their own, the way back first; elsewhere
  // the single System settings entry stands apart at the bottom of the menu or in the header, as the configuration
  // places it, and personal settings open from the account menu. A System settings page explicitly placed in `appMenu`
  // stays inside the main application sidebar instead of switching into the settings sidebar.
  const hasPersonalSettings = routes.some(
    (route) => route.surface === 'personalSettings',
  );
  const hasSystemSettings = routes.some(
    (route) => route.surface === 'systemSettings',
  );
  const Background = hasPersonalSettings
    ? PersonalSettingsBackground
    : Fragment;
  const inPersonalSettings =
    hasPersonalSettings && isPersonalSettingsPath(pathname);
  const systemSettingsItems = useMemo(
    () =>
      !hasSystemSettings || loading
        ? []
        : buildSettingsNavigation(routes, denied),
    [hasSystemSettings, loading, routes, denied],
  );
  // A route with its own sidebar (`route.sidebar`) is one entry of the main menu; its children live in that sidebar.
  const appCatalog = useMemo(
    () =>
      collapseRouteSidebars(
        catalog ??
          (loading
            ? []
            : items.filter((item) => item.route.name !== SETTINGS_HOME)),
        sidebarMenus,
      ),
    [catalog, loading, items, sidebarMenus],
  );
  const appMenuNodes = useMemo(
    () =>
      loading ? [] : resolveAppMenu(appCatalog, appMenu, systemSettingsItems),
    [loading, appCatalog, appMenu, systemSettingsItems],
  );
  const appMenuRouteItems = useMemo(
    () => collectMenuRouteItems(appMenuNodes),
    [appMenuNodes],
  );
  // Which settings pages live in the main sidebar follows `appMenu` alone, not the permission check, so a promoted page
  // keeps the main sidebar while that check loads after a reload or reruns after a permission change.
  const promotedSettings = useMemo(
    () =>
      hasSystemSettings ? promotedSettingsNavigation(routes, appMenu) : [],
    [hasSystemSettings, routes, appMenu],
  );
  const promotedSettingsKeys = useMemo(
    () =>
      new Set(
        promotedSettings.flatMap((entry) => [
          routeKey(entry.route),
          ...(entry.activeRouteKeys ?? []),
        ]),
      ),
    [promotedSettings],
  );
  const promotedToAppMenu = useMemo(
    () =>
      !inPersonalSettings &&
      promotedSettings.length > 0 &&
      isSettingsPath(pathname) &&
      selectNavigationId(routes, pathname, promotedSettings) !== undefined,
    [inPersonalSettings, promotedSettings, pathname, routes],
  );
  const inSystemSettings =
    !inPersonalSettings &&
    hasSystemSettings &&
    isSettingsPath(pathname) &&
    !promotedToAppMenu;
  const inSettings = inSystemSettings || inPersonalSettings;
  // Below the settings surfaces, a route declaring `sidebar` swaps the main menu for its own subtree's menu, unless
  // `sidebarMenus` turns it off.
  const activeSidebarRoute = useMemo(
    () =>
      inSettings
        ? undefined
        : findActiveRouteSidebar(routes, pathname, sidebarMenus),
    [inSettings, routes, pathname, sidebarMenus],
  );
  const inAlternateSidebar = inSettings || Boolean(activeSidebarRoute);
  const sidebarArea: SidebarReturnArea = inPersonalSettings
    ? 'personalSettings'
    : inSystemSettings
      ? 'systemSettings'
      : activeSidebarRoute
        ? `workspace:${activeSidebarRoute.id}`
        : 'app';
  const sidebarReturnTo = useSidebarReturn(sidebarArea);
  // A route sidebar with its own content (`sidebar.contentLoader`) draws it in place of the menu of its children.
  const sidebarContentLoader = activeSidebarRoute?.sidebar?.contentLoader;
  const sidebarMenuNodes = useMemo(
    () =>
      activeSidebarRoute && !sidebarContentLoader && !loading
        ? resolveAppMenu(
            buildRouteSidebarNavigation(activeSidebarRoute, denied, routes),
            routeSidebarMenu(activeSidebarRoute, sidebarMenus) || undefined,
          )
        : [],
    [
      activeSidebarRoute,
      sidebarContentLoader,
      loading,
      denied,
      routes,
      sidebarMenus,
    ],
  );
  const sidebarRouteItems = useMemo(
    () => collectMenuRouteItems(sidebarMenuNodes),
    [sidebarMenuNodes],
  );
  const backLabel = activeSidebarRoute?.sidebar?.backLabel;
  const sidebarBackLabel =
    activeSidebarRoute && backLabel !== undefined
      ? resolveMenuTitle(
          backLabel,
          t,
          i18n.language,
          activeSidebarRoute.packageName,
        )
      : undefined;
  const settingsItems = useMemo(
    () =>
      !inSettings || loading
        ? []
        : inPersonalSettings
          ? buildPersonalSettingsNavigation(routes, denied)
          : systemSettingsItems,
    [
      inSettings,
      inPersonalSettings,
      loading,
      routes,
      denied,
      systemSettingsItems,
    ],
  );
  const settingsMenuNodes = useMemo(
    () =>
      inSettings
        ? resolveSettingsMenu(
            settingsItems,
            inPersonalSettings ? personalSettingsMenu : systemSettingsMenu,
          )
        : [],
    [inSettings, inPersonalSettings, settingsItems],
  );
  const settingsEntry = items.filter(
    (item) => item.route.name === SETTINGS_HOME,
  );
  const menuRouteItems = inSettings
    ? settingsItems
    : activeSidebarRoute
      ? sidebarRouteItems
      : appMenuRouteItems;
  // A page may name the entry to highlight, such as a detail page its list leads to (`useNavigationSelection`).
  const declaredSelection = useNavigationSelectionValue();
  const selectedKey =
    declaredNavigationKey(
      menuRouteItems,
      declaredSelection,
      activeSidebarRoute?.packageName,
    ) ?? selectedNavigationId(routes, pathname, denied, menuRouteItems);
  // A page within the theme's maximum content width unless its route spans the whole column (`layout: 'fullWidth'`).
  const fullWidth = useMemo(
    () =>
      matchRouteTree(routes, pathname)?.some(
        ({ route }) => route.layout === 'fullWidth',
      ) ?? false,
    [routes, pathname],
  );
  // The System settings search lives above the menu, outside its scrolling; leaving System settings clears it.
  const [settingsQuery, setSettingsQuery] = useState('');
  if (!inSystemSettings && settingsQuery) setSettingsQuery('');
  // What the viewer folded, held here because the phone's sheet unmounts its menu each time it closes; each menu area
  // keeps its own.
  const appFolds = useMenuFolds(
    !inAlternateSidebar ? appMenuNodes : [],
    !inAlternateSidebar ? selectedKey : undefined,
  );
  const workspaceFolds = useMenuFolds(
    activeSidebarRoute ? sidebarMenuNodes : [],
    activeSidebarRoute ? selectedKey : undefined,
  );
  const systemFolds = useMenuFolds(
    inSystemSettings ? settingsMenuNodes : [],
    inSystemSettings ? selectedKey : undefined,
  );
  const personalFolds = useMenuFolds(
    inPersonalSettings ? settingsMenuNodes : [],
    inPersonalSettings ? selectedKey : undefined,
  );
  const sidebarTitle =
    activeSidebarRoute?.navigation?.title ??
    activeSidebarRoute?.breadcrumb?.title;
  const navigationLabel = inPersonalSettings
    ? t('settings.personal.navigation')
    : inSettings
      ? t('settings.navigation', { defaultValue: 'Settings navigation' })
      : activeSidebarRoute && sidebarTitle
        ? t(sidebarTitle, {
            ns: activeSidebarRoute.packageName,
            defaultValue: sidebarTitle,
          })
        : t('navigation.label', { defaultValue: 'Application navigation' });

  const sidebarHeaderTitle = inPersonalSettings
    ? t('settings.personal.title')
    : inSettings
      ? t('settings.title')
      : activeSidebarRoute
        ? sidebarTitle
          ? navigationLabel
          : (sidebarBackLabel ?? t('settings.back', { defaultValue: 'Back' }))
        : undefined;

  return (
    // The shell owns the business route tree used by its pages and navigation; the plugins' layout providers (such as
    // the Agent panel's) wrap all of it, so the header, the pages and the asides share them.
    <AppLayoutProviders>
      {/* The signed-in person's saved color mode and preset; choices made in the shell are saved to their account. */}
      <ThemeAccountSync />
      <RouteTreeProvider
        routes={routes}
        access={access}
        promotedSettings={promotedSettingsKeys}
      >
        <RouteSidebarContext.Provider value={activeSidebarRoute?.id}>
          <SidebarReturnContext.Provider value={sidebarReturnTo}>
            <PageBreadcrumbProvider>
              <AppSidebarProvider>
                <AppSidebar
                  label={navigationLabel}
                  workspace={activeSidebarRoute?.id}
                  header={
                    sidebarHeaderTitle !== undefined ? (
                      <SettingsBack
                        active
                        title={sidebarHeaderTitle}
                        label={sidebarBackLabel}
                      />
                    ) : undefined
                  }
                  // Settings and route sidebars keep the search, identity or primary action in view above their menu.
                  top={
                    inPersonalSettings ? (
                      <PersonalSettingsIdentity detail='email' />
                    ) : inSettings ? (
                      <SettingsTop
                        query={settingsQuery}
                        onQueryChange={setSettingsQuery}
                        showBack={false}
                      />
                    ) : activeSidebarRoute ? (
                      <RouteSidebarTop
                        key={activeSidebarRoute.id}
                        sidebarRoute={activeSidebarRoute}
                        showBack={false}
                      />
                    ) : undefined
                  }
                  footer={
                    <>
                      {/* The System settings entry stays in view at the bottom of the sidebar, outside the scrolling menu, keeping the business menu's row size and alignment. */}
                      {activeSidebarRoute ? (
                        <RouteSidebarFooterItems
                          sidebarRoute={activeSidebarRoute}
                        />
                      ) : null}
                      {!inAlternateSidebar &&
                      systemSettings.entry === 'sidebar' &&
                      settingsEntry.length ? (
                        <div className='app-navigation shrink-0 border-t border-sidebar-border'>
                          <NavigationMenu
                            items={settingsEntry}
                            label={t('settings.title')}
                            selectedKey={undefined}
                          />
                        </div>
                      ) : null}
                      <AppSidebarFooter />
                    </>
                  }
                >
                  {inSettings ? (
                    <SettingsNavigation
                      // Each settings area starts with its own folded containers.
                      key={inPersonalSettings ? 'personal' : 'system'}
                      nodes={settingsMenuNodes}
                      label={navigationLabel}
                      selectedKey={selectedKey}
                      query={inSystemSettings ? settingsQuery : ''}
                      folds={inPersonalSettings ? personalFolds : systemFolds}
                    />
                  ) : activeSidebarRoute && sidebarContentLoader ? (
                    <RouteSidebarContent
                      key={activeSidebarRoute.id}
                      sidebarRoute={activeSidebarRoute}
                      contentLoader={sidebarContentLoader}
                    />
                  ) : activeSidebarRoute ? (
                    <ComposedNavigation
                      // Each route sidebar starts with its own folded containers.
                      key={activeSidebarRoute.id}
                      surface='workspace'
                      nodes={sidebarMenuNodes}
                      label={navigationLabel}
                      selectedKey={selectedKey}
                      folds={workspaceFolds}
                    />
                  ) : (
                    <ComposedNavigation
                      key='app'
                      surface='app'
                      nodes={appMenuNodes}
                      label={navigationLabel}
                      selectedKey={selectedKey}
                      folds={appFolds}
                    />
                  )}
                </AppSidebar>
                {/* shadcn's SidebarInset with its classes on a div, so the page region below stays the only main landmark:
              beside an `inset` sidebar it is a rounded card raised over the sidebar's ground, clipping the sticky
              header and the asides to its corners; beside the other variants it is the plain column. The card takes
              the theme's card color and gives it to everything inside as the background, so the header and the page
              are as light as the card while the ground around it (AppSidebarProvider) takes the page background. */}
                <div
                  data-slot='sidebar-inset'
                  className='relative flex min-h-0 min-w-0 flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:overflow-hidden md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:bg-card md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:ring-1 md:peer-data-[variant=inset]:ring-border md:peer-data-[variant=inset]:[--background:var(--card)] md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2'
                >
                  <LayoutHeader className='sticky top-0 z-40 justify-between gap-2'>
                    <div className='flex min-w-0 items-center gap-3'>
                      <AppSidebarToggle />
                      <div className='h-5 w-px shrink-0 bg-border' />
                      {/* The current page's trail: the route tree's, or the one the page declares (`usePageBreadcrumb`). */}
                      <Breadcrumbs
                        denied={denied}
                        suppressSettingsArea={promotedToAppMenu}
                      />
                    </div>
                    {/* System settings is the built-in `systemSettings` header action: shown by default with
                  `entry: header`, otherwise only where `headerActionsMenu` names it. */}
                    <HeaderActions
                      systemSettings={
                        settingsEntry.length === 0
                          ? false
                          : systemSettings.entry === 'header'
                            ? 'default'
                            : 'optional'
                      }
                    />
                  </LayoutHeader>
                  {/* A lasting network problem, in the column's flow below the header: the content row below gives up its
                height, so the notice never covers the navigation, the page or its sticky action bars. */}
                  <NetworkStatusBar />
                  {/* The content row: the page, and beside it the asides plugins register (such as the Agent panel),
            which take the width they need while the page narrows. */}
                  <div className='relative flex min-h-0 flex-1'>
                    <main className='app-brand-surface relative isolate min-h-0 min-w-0 flex-1 overflow-hidden'>
                      {brand.watermark ? (
                        <BrandWatermark
                          className='-z-10'
                          {...(brand.watermark.kind === 'image'
                            ? { src: brandImageSrc(brand.watermark.url) }
                            : {})}
                        />
                      ) : null}
                      {/* main only positions; the page scrolls in here, so a child page layer laid over main is neither
            moved by the page's scrolling nor stretched by its height. */}
                      <div className='h-full overflow-y-auto'>
                        <Background>
                          {/* Every page, a plugin's included, renders here: this is where it takes the theme's maximum
                    content width (`--app-content-max-width`), or the whole column on a full-width route. The child
                    page layers inside it re-apply the same width. It stays unpositioned, so those layers keep
                    anchoring to main, and full height, so a page can fill it. */}
                          <div
                            className='mx-auto h-full w-full max-w-(--app-layout-content-width)'
                            data-slot='app-content'
                            style={fullWidth ? FULL_WIDTH : CONTENT_WIDTH}
                          >
                            <RouteLeaveBoundary hidden={loading}>
                              <Outlet />
                            </RouteLeaveBoundary>
                          </div>
                        </Background>
                      </div>
                    </main>
                    <AppAsideOutlet />
                  </div>
                </div>
                {hasPersonalSettings && <PersonalSettingsDialog />}
              </AppSidebarProvider>
            </PageBreadcrumbProvider>
          </SidebarReturnContext.Provider>
        </RouteSidebarContext.Provider>
      </RouteTreeProvider>
    </AppLayoutProviders>
  );
}
