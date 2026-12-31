import {
  resolveMenuIcon,
  resolveMenuTitle,
  useNavigationSelectionValue,
} from '@nocobase/app-client';
import type {
  AppClientRegisteredRoute,
  AppClientRouteIcon,
  AppClientRouteSidebarAction,
  AppClientRouteSidebarContentLoader,
  AppClientRouteSidebarContentProps,
  AppClientRouteSidebarLink,
} from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { Plus, RefreshCw, RotateCw } from 'lucide-react';
import {
  Suspense,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Link, matchPath, useLocation } from 'react-router';

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from '#components/ui/sidebar';

import { menuIcons } from '../../config/menu-icons.js';
import {
  useAllowedPageIds,
  useRouteTree,
} from '../../routing/route-context.js';
import {
  declaredNavigationKey,
  findRouteById,
  routeKey,
  selectedNavigationId,
} from '../../routing/route-navigation.js';
import { NavigationItem } from './navigation-menu.js';
import { SettingsBack } from './settings-back.js';

interface ResolvedLink {
  readonly link: AppClientRouteSidebarLink;
  readonly target: AppClientRegisteredRoute;
}

/**
 * The sidebar links the viewer may open: the target page exists (an excluded one is left out) and its permission check
 * admits them. Empty while that check runs, so an administration shortcut never shows before access is known.
 */
function useAllowedLinks(
  links: readonly AppClientRouteSidebarLink[],
): readonly ResolvedLink[] {
  const routes = useRouteTree();
  const allowed = useAllowedPageIds();
  return useMemo(
    () =>
      links.flatMap((link) => {
        if (!allowed.has(link.routeId)) return [];
        const target = findRouteById(routes, link.routeId);
        return target ? [{ link, target }] : [];
      }),
    [links, allowed, routes],
  );
}

/** A link's label: its own title, else the target page's menu title, else its breadcrumb title. */
function useLinkLabel(
  sidebarRoute: AppClientRegisteredRoute,
): (resolved: ResolvedLink) => string {
  const { t, i18n } = useTranslation();
  return ({ link, target }) => {
    if (link.title !== undefined)
      return resolveMenuTitle(
        link.title,
        t,
        i18n.language,
        link.namespace ?? sidebarRoute.packageName,
      );
    const key = target.navigation?.title ?? target.breadcrumb?.title ?? '';
    return t(key, { ns: target.packageName, defaultValue: key });
  };
}

function LinkIcon({
  icon: Icon,
}: {
  readonly icon: AppClientRouteIcon;
}): ReactElement {
  return <Icon />;
}

const NO_LINKS: readonly AppClientRouteSidebarLink[] = [];

/**
 * What stays above a route sidebar's menu: the primary action (`sidebar.primaryAction`), and optionally Back on the
 * same row when `showBack` is true. When the sidebar header already carries Back (`showBack={false}`), renders only
 * the primary action (full width in expanded mode, centered icon in icon mode) or `null` when there is none.
 */
export function RouteSidebarTop({
  sidebarRoute,
  backLabel,
  showBack = true,
}: {
  readonly sidebarRoute: AppClientRegisteredRoute;
  /** Replaces the translated "Back" (`sidebar.backLabel`). */
  readonly backLabel?: string | undefined;
  /** Whether to include the back control on this row; false when the sidebar header already carries back navigation. */
  readonly showBack?: boolean;
}): ReactElement | null {
  const action = sidebarRoute.sidebar?.primaryAction;
  if (!action)
    return showBack ? <SettingsBack active label={backLabel} /> : null;
  return 'useAction' in action ? (
    <ActionTop
      action={action}
      sidebarRoute={sidebarRoute}
      backLabel={backLabel}
      showBack={showBack}
    />
  ) : (
    <LinkTop
      link={action}
      sidebarRoute={sidebarRoute}
      backLabel={backLabel}
      showBack={showBack}
    />
  );
}

/** The row with a primary action that leads to a page the viewer may open. */
function LinkTop({
  link,
  sidebarRoute,
  backLabel,
  showBack,
}: {
  readonly link: AppClientRouteSidebarLink;
  readonly sidebarRoute: AppClientRegisteredRoute;
  readonly backLabel?: string | undefined;
  readonly showBack: boolean;
}): ReactElement | null {
  const links = useMemo(() => [link], [link]);
  const [resolved] = useAllowedLinks(links);
  const labelOf = useLinkLabel(sidebarRoute);
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  if (!resolved)
    return showBack ? <SettingsBack active label={backLabel} /> : null;
  const { target } = resolved;
  const current = Boolean(
    matchPath({ path: target.path, end: false }, pathname),
  );
  return (
    <TopRow backLabel={backLabel} showBack={showBack}>
      <PrimaryButton
        label={labelOf(resolved)}
        icon={
          resolveMenuIcon(link.icon, menuIcons) ??
          target.navigation?.icon ??
          Plus
        }
        render={
          <Link
            to={target.path}
            aria-current={current ? 'page' : undefined}
            onClick={() => {
              if (isMobile) setOpenMobile(false);
            }}
          />
        }
      />
    </TopRow>
  );
}

/** The row with a primary action in place, which its hook may hide or disable. */
function ActionTop({
  action,
  sidebarRoute,
  backLabel,
  showBack,
}: {
  readonly action: AppClientRouteSidebarAction;
  readonly sidebarRoute: AppClientRegisteredRoute;
  readonly backLabel?: string | undefined;
  readonly showBack: boolean;
}): ReactElement | null {
  const { t, i18n } = useTranslation();
  const { isMobile, setOpenMobile } = useSidebar();
  // The declared hook stays the same while this is mounted: the layout keys the row by its route.
  const state = action.useAction();
  if (!state)
    return showBack ? <SettingsBack active label={backLabel} /> : null;
  return (
    <TopRow backLabel={backLabel} showBack={showBack}>
      <PrimaryButton
        label={resolveMenuTitle(
          action.title,
          t,
          i18n.language,
          sidebarRoute.packageName,
        )}
        icon={resolveMenuIcon(action.icon, menuIcons) ?? Plus}
        disabled={state.disabled}
        onSelect={() => {
          if (isMobile) setOpenMobile(false);
          state.onSelect();
        }}
      />
    </TopRow>
  );
}

function TopRow({
  backLabel,
  showBack,
  children,
}: {
  readonly backLabel?: string | undefined;
  readonly showBack: boolean;
  /** The primary button. */
  readonly children: ReactNode;
}): ReactElement {
  const { isMobile, state } = useSidebar();
  if (state === 'collapsed' && !isMobile)
    return showBack ? (
      <>
        <SettingsBack active label={backLabel} />
        {children}
      </>
    ) : (
      <>{children}</>
    );
  if (!showBack)
    return (
      <div className='min-w-0' data-slot='route-sidebar-top'>
        {children}
      </div>
    );
  return (
    <div className='flex items-center gap-1' data-slot='route-sidebar-top'>
      <SettingsBack active iconOnly label={backLabel} />
      <div className='min-w-0 flex-1'>{children}</div>
    </div>
  );
}

/** The primary button, an icon with its label in a tooltip while the desktop sidebar is collapsed. */
function PrimaryButton({
  label,
  icon,
  render,
  disabled = false,
  onSelect,
}: {
  readonly label: string;
  readonly icon: AppClientRouteIcon;
  /** The link it draws; a button without one. */
  readonly render?: ReactElement;
  readonly disabled?: boolean;
  readonly onSelect?: () => void;
}): ReactElement {
  return (
    <SidebarMenu data-route-sidebar-primary-action=''>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={render}
          // Not `disabled`, which the button's tooltip keeps for its own use without disabling the button.
          aria-disabled={disabled || undefined}
          onClick={disabled ? undefined : onSelect}
          tooltip={{ children: label, role: 'tooltip', sideOffset: 8 }}
          // In the icon mode the padding centers the icon; centering would count the gap before the hidden label.
          className='justify-center bg-primary font-medium text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground focus-visible:ring-ring active:bg-primary/90 active:text-primary-foreground data-active:bg-primary data-active:text-primary-foreground group-data-[collapsible=icon]:justify-start'
        >
          <LinkIcon icon={icon} />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

/**
 * The route sidebar's shortcuts pinned above the sidebar footer (`sidebar.footerItems`), drawn like the main sidebar's
 * System settings entry, with its tooltips in the icon mode and the sheet closing on a phone.
 */
export function RouteSidebarFooterItems({
  sidebarRoute,
}: {
  readonly sidebarRoute: AppClientRegisteredRoute;
}): ReactElement | null {
  const links = sidebarRoute.sidebar?.footerItems ?? NO_LINKS;
  const resolved = useAllowedLinks(links);
  const labelOf = useLinkLabel(sidebarRoute);
  const routes = useRouteTree();
  const { pathname } = useLocation();
  const items = useMemo(
    () => resolved.map(({ target }) => ({ route: target, children: [] })),
    [resolved],
  );
  // A page may name the entry to highlight (`useNavigationSelection`), as the menu above does.
  const declaredSelection = useNavigationSelectionValue();
  if (resolved.length === 0) return null;
  const selectedKey =
    declaredNavigationKey(items, declaredSelection, sidebarRoute.packageName) ??
    selectedNavigationId(routes, pathname, undefined, items);
  return (
    <div
      className='app-navigation shrink-0 border-t border-sidebar-border'
      data-sidebar-footer-items=''
    >
      <SidebarGroup>
        <SidebarGroupContent>
          <SidebarMenu>
            {resolved.map((entry, index) => (
              <NavigationItem
                key={routeKey(entry.target)}
                item={items[index]}
                selectedKey={selectedKey}
                labelOverride={labelOf(entry)}
                iconOverride={resolveMenuIcon(entry.link.icon, menuIcons)}
              />
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </div>
  );
}

type RouteSidebarContentModule = Awaited<
  ReturnType<AppClientRouteSidebarContentLoader>
>;

// One successful load per loader for the page's lifetime: re-rendering the layout or coming back to the route reuses the
// module, so its component keeps its identity and the content is never remounted.
const contentModules = new WeakMap<
  AppClientRouteSidebarContentLoader,
  Promise<RouteSidebarContentModule>
>();

function loadContentModule(
  loader: AppClientRouteSidebarContentLoader,
): Promise<RouteSidebarContentModule> {
  let module = contentModules.get(loader);
  if (!module) {
    // Through a promise, so a loader that throws instead of rejecting fails the same way.
    module = Promise.resolve().then(loader);
    contentModules.set(loader, module);
  }
  return module;
}

/**
 * Drops a failed load once the error boundary has caught it, so the next attempt loads again. Dropping it as soon as it
 * rejects would let Suspense's re-render start a new load before the boundary sees the failure, retrying forever.
 */
function forgetContentModule(
  loader: AppClientRouteSidebarContentLoader,
  module: Promise<RouteSidebarContentModule>,
): void {
  if (contentModules.get(loader) === module) contentModules.delete(loader);
}

/** Suspends until the content's module has loaded, then renders its component. */
function LoadedRouteSidebarContent({
  module,
  ...props
}: AppClientRouteSidebarContentProps & {
  readonly module: Promise<RouteSidebarContentModule>;
}): ReactElement {
  const { default: Content } = use(module);
  return <Content {...props} />;
}

/**
 * In place of content that failed to load or render: what happened, and a way to try again without leaving. Once a
 * retry failed too it also offers a full reload, because a browser may keep answering a failed module import from its
 * module map without fetching it again, as the page's own load error does.
 */
function RouteSidebarContentError({
  onRetry,
  retried,
}: {
  readonly onRetry: () => void;
  readonly retried: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const retry = t('status.retry', { defaultValue: 'Retry' });
  const reload = t('status.reloadPage', { defaultValue: 'Reload page' });
  return (
    <SidebarGroup role='alert'>
      <p className='px-2 pb-2 text-sm text-muted-foreground group-data-[collapsible=icon]:hidden'>
        {retried
          ? t('status.retryFailedDescription', {
              defaultValue:
                'It still could not be loaded. Reloading the whole page may help; unsaved changes on this page may be lost.',
            })
          : t('navigation.contentFailed', {
              defaultValue: 'Unable to load this navigation.',
            })}
      </p>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            onClick={onRetry}
            tooltip={{ children: retry, role: 'tooltip', sideOffset: 8 }}
          >
            <RotateCw />
            <span>{retry}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        {retried ? (
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => window.location.reload()}
              tooltip={{ children: reload, role: 'tooltip', sideOffset: 8 }}
            >
              <RefreshCw />
              <span>{reload}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ) : null}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function RouteSidebarContentSkeleton(): ReactElement {
  return (
    <SidebarGroup aria-busy='true'>
      <SidebarMenu>
        {Array.from({ length: 4 }, (_, index) => (
          <SidebarMenuItem key={index}>
            <SidebarMenuSkeleton showIcon />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

/**
 * The route sidebar's own content (`sidebar.contentLoader`) in place of the menu built from the route's children: the
 * module draws navigation from its data, and learns whether the desktop sidebar is collapsed and how to close the
 * phone's drawer.
 */
export function RouteSidebarContent({
  sidebarRoute,
  contentLoader,
}: {
  readonly sidebarRoute: AppClientRegisteredRoute;
  readonly contentLoader: AppClientRouteSidebarContentLoader;
}): ReactElement {
  const { state, isMobile, setOpenMobile } = useSidebar();
  // This mount's load, held outside the Suspense boundary: re-rendering after it settles reuses it, so a failure reaches
  // the error boundary instead of starting another load. The layout keys this component by route, so leaving and
  // entering the route again starts from the cache.
  const [module, setModule] = useState(() => loadContentModule(contentLoader));
  const [retried, setRetried] = useState(false);
  const collapsed = state === 'collapsed' && !isMobile;
  const closeMobile = useCallback(() => {
    if (isMobile) setOpenMobile(false);
  }, [isMobile, setOpenMobile]);
  return (
    <div
      className='flex min-h-0 flex-1 flex-col'
      data-route-sidebar-content={sidebarRoute.id}
    >
      {/* A content that fails to load or render leaves Back, the primary action and the footer usable. */}
      <ErrorBoundary
        resetKeys={[module]}
        onError={() => forgetContentModule(contentLoader, module)}
        fallbackRender={() => (
          <RouteSidebarContentError
            retried={retried}
            onRetry={() => {
              setRetried(true);
              setModule(loadContentModule(contentLoader));
            }}
          />
        )}
      >
        <Suspense fallback={<RouteSidebarContentSkeleton />}>
          <LoadedRouteSidebarContent
            module={module}
            routeId={sidebarRoute.id}
            collapsed={collapsed}
            closeMobile={closeMobile}
            primaryActionShown
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
