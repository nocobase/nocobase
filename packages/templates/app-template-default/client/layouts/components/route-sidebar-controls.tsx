import {
  resolveMenuIcon,
  resolveMenuTitle,
  useNavigationSelectionValue,
} from '@nocobase/app-client';
import type {
  AppClientRegisteredRoute,
  AppClientRouteIcon,
  AppClientRouteSidebarContentLoader,
  AppClientRouteSidebarContentProps,
  AppClientRouteSidebarLink,
} from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { Plus } from 'lucide-react';
import { Suspense, use, useCallback, useMemo, type ReactElement } from 'react';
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
        sidebarRoute.packageName,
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
 * The route sidebar's primary action below Back (`sidebar.primaryAction`): a full-width primary button, an icon button
 * with a tooltip in the desktop icon mode, and on a phone a button that closes the sheet as it navigates.
 */
export function RouteSidebarPrimaryAction({
  sidebarRoute,
}: {
  readonly sidebarRoute: AppClientRegisteredRoute;
}): ReactElement | null {
  const action = sidebarRoute.sidebar?.primaryAction;
  const links = useMemo(() => (action ? [action] : NO_LINKS), [action]);
  const [resolved] = useAllowedLinks(links);
  const labelOf = useLinkLabel(sidebarRoute);
  const { pathname } = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  if (!resolved) return null;
  const label = labelOf(resolved);
  const Icon =
    resolveMenuIcon(resolved.link.icon, menuIcons) ??
    resolved.target.navigation?.icon ??
    Plus;
  const current = Boolean(
    matchPath({ path: resolved.target.path, end: false }, pathname),
  );
  return (
    <SidebarMenu data-route-sidebar-primary-action=''>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={
            <Link
              to={resolved.target.path}
              aria-current={current ? 'page' : undefined}
              onClick={() => {
                if (isMobile) setOpenMobile(false);
              }}
            />
          }
          tooltip={{ children: label, role: 'tooltip', sideOffset: 8 }}
          className='justify-center bg-primary font-medium text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground focus-visible:ring-ring active:bg-primary/90 active:text-primary-foreground data-active:bg-primary data-active:text-primary-foreground group-data-[collapsible=icon]:justify-center'
        >
          <LinkIcon icon={Icon} />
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

// One load per loader for the page's lifetime: re-rendering the layout or coming back to the route reuses the module,
// so its component keeps its identity and the content is never remounted.
const contentModules = new WeakMap<
  AppClientRouteSidebarContentLoader,
  Promise<RouteSidebarContentModule>
>();

function loadContentModule(
  loader: AppClientRouteSidebarContentLoader,
): Promise<RouteSidebarContentModule> {
  let module = contentModules.get(loader);
  if (!module) {
    module = loader();
    contentModules.set(loader, module);
    // A failed load is tried again the next time the viewer enters the route.
    module.catch(() => contentModules.delete(loader));
  }
  return module;
}

/** Suspends until the content's module has loaded, then renders its component. */
function LoadedRouteSidebarContent({
  contentLoader,
  ...props
}: AppClientRouteSidebarContentProps & {
  readonly contentLoader: AppClientRouteSidebarContentLoader;
}): ReactElement {
  const { default: Content } = use(loadContentModule(contentLoader));
  return <Content {...props} />;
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
      <ErrorBoundary fallback={null}>
        <Suspense fallback={<RouteSidebarContentSkeleton />}>
          <LoadedRouteSidebarContent
            contentLoader={contentLoader}
            routeId={sidebarRoute.id}
            collapsed={collapsed}
            closeMobile={closeMobile}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}
