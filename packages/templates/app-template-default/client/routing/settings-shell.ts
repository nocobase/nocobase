import {
  isPersonalSettingsRoute,
  isSystemSettingsRoute,
  PERSONAL_SETTINGS_ROUTE_PATH,
  SYSTEM_SETTINGS_ROUTE_PATH,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { Settings, UserRound } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Context,
} from 'react';
import { useLocation } from 'react-router';

/** The application's own group holding every system settings route, named like the navigation helpers expect. */
export const SETTINGS_SHELL_GROUP = 'settings';

/** The application's own group holding every personal settings route. */
export const PERSONAL_SETTINGS_SHELL_GROUP = 'personalSettings';

interface ShellSpec {
  readonly name: string;
  readonly path: string;
  readonly title: string;
  readonly icon: typeof Settings;
  readonly order: number;
  readonly belongs: (
    route: Pick<AppClientRegisteredRoute, 'surface'>,
  ) => boolean;
  readonly surface: NonNullable<AppClientRegisteredRoute['surface']>;
}

const SHELLS: readonly ShellSpec[] = [
  {
    name: SETTINGS_SHELL_GROUP,
    path: SYSTEM_SETTINGS_ROUTE_PATH,
    title: 'settings.title',
    icon: Settings,
    order: 100,
    belongs: isSystemSettingsRoute,
    surface: 'systemSettings',
  },
  {
    name: PERSONAL_SETTINGS_SHELL_GROUP,
    path: PERSONAL_SETTINGS_ROUTE_PATH,
    title: 'settings.personal.title',
    icon: UserRound,
    order: 110,
    belongs: isPersonalSettingsRoute,
    surface: 'personalSettings',
  },
];

/**
 * Gathers the system settings routes into one application-owned group at `/settings`, and the personal settings routes
 * into another at `/me`. Each group carries its title, icon and breadcrumb in the application's own locale namespace
 * (that of its routes). The registered routes stay as they are; only the tree the router, menus and breadcrumbs read
 * gains these parents.
 */
export function withSettingsShell(
  routes: readonly AppClientRegisteredRoute[],
): readonly AppClientRegisteredRoute[] {
  // The application's own namespace holds the entries' titles; every application declares routes of its own.
  const packageName = routes.find(
    (route) => route.source === 'application',
  )?.packageName;
  if (!packageName) return routes;
  let result = routes;
  for (const spec of SHELLS) {
    // Already gathered: the shell is the only route of its surface left at the root.
    if (result.some((route) => isShell(route, spec))) continue;
    const members = result.filter(spec.belongs);
    if (!members.length) continue;
    const shell: AppClientRegisteredRoute = Object.freeze({
      id: `${packageName}:${spec.name}`,
      name: spec.name,
      path: spec.path,
      auth: 'required',
      authz: 'skip',
      packageName,
      source: 'application',
      surface: spec.surface,
      navigation: Object.freeze({
        title: spec.title,
        icon: spec.icon,
        order: spec.order,
      }),
      breadcrumb: Object.freeze({ title: spec.title }),
      children: Object.freeze(members),
    });
    result = Object.freeze([
      ...result.filter((route) => !spec.belongs(route)),
      shell,
    ]);
  }
  return result;
}

function isShell(route: AppClientRegisteredRoute, spec: ShellSpec): boolean {
  return (
    spec.belongs(route) &&
    route.source === 'application' &&
    route.name === spec.name &&
    !route.componentLoader
  );
}

/** Whether a route is the application's system settings group (`withSettingsShell`). */
export function isSystemSettingsShell(
  route: AppClientRegisteredRoute,
): boolean {
  return isShell(route, SHELLS[0]);
}

/** Whether a route is the application's personal settings group (`withSettingsShell`). */
export function isPersonalSettingsShell(
  route: AppClientRegisteredRoute,
): boolean {
  return isShell(route, SHELLS[1]);
}

const RETURN_KEY = 'nocobase:settings-return-to';
const RETURN_STACK_KEY = 'nocobase:sidebar-return-stack';
const PERSONAL_SETTINGS_OVERLAY_PARAM = 'personalSettings';

/** Identifies which sidebar owns the current page: the main app menu, a settings surface, or a route workspace. */
export type SidebarReturnArea =
  'app' | 'systemSettings' | 'personalSettings' | `workspace:${string}`;

export interface SidebarReturnEntry {
  readonly area: SidebarReturnArea;
  readonly to: string;
}

export interface SidebarReturnState {
  readonly area: SidebarReturnArea;
  readonly url: string;
  readonly stack: readonly SidebarReturnEntry[];
}

function isUnder(pathname: string, base: string): boolean {
  const lower = pathname.toLowerCase();
  return lower === base || lower.startsWith(`${base}/`);
}

/** Whether a location is a system settings page: everything under `/settings`. */
export function isSettingsPath(pathname: string): boolean {
  return isUnder(pathname, SYSTEM_SETTINGS_ROUTE_PATH);
}

/** Whether a location is a personal settings page: everything under `/me`. */
export function isPersonalSettingsPath(pathname: string): boolean {
  return isUnder(pathname, PERSONAL_SETTINGS_ROUTE_PATH);
}

/** Whether a location is any settings page, system or personal. */
export function isAnySettingsPath(pathname: string): boolean {
  return isSettingsPath(pathname) || isPersonalSettingsPath(pathname);
}

/**
 * `value` when it is a path inside this application, normalized the way the browser reads it; otherwise undefined. A
 * value that resolves to another origin, such as `//host` or `/\host`, which browsers read as `//host`, is refused.
 */
export function inApplication(value: string | null): string | undefined {
  if (!value?.startsWith('/')) return undefined;
  const base = 'http://application.invalid';
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return undefined;
  }
  if (url.origin !== base || url.pathname.startsWith('//')) return undefined;
  return `${url.pathname}${url.search}${url.hash}`;
}

function isSidebarReturnArea(value: unknown): value is SidebarReturnArea {
  return (
    value === 'app' ||
    value === 'systemSettings' ||
    value === 'personalSettings' ||
    (typeof value === 'string' &&
      value.startsWith('workspace:') &&
      value.length > 'workspace:'.length)
  );
}

function cleanLocationUrl(location: {
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
}): string {
  let { search } = location;
  if (search) {
    const params = new URLSearchParams(search);
    if (params.has(PERSONAL_SETTINGS_OVERLAY_PARAM)) {
      params.delete(PERSONAL_SETTINGS_OVERLAY_PARAM);
      const query = params.toString();
      search = query ? `?${query}` : '';
    }
  }
  return inApplication(`${location.pathname}${search}${location.hash}`) ?? '/';
}

/** Reads the persisted area-level return stack for this tab, ignoring malformed or cross-origin entries. */
export function readSidebarReturnState(): SidebarReturnState | null {
  try {
    const raw = sessionStorage.getItem(RETURN_STACK_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Record<string, unknown>;
    if (!isSidebarReturnArea(record.area)) return null;
    const url =
      typeof record.url === 'string' ? inApplication(record.url) : undefined;
    if (!url || !Array.isArray(record.stack)) return null;
    const seen = new Set<SidebarReturnArea>([record.area]);
    const stack: SidebarReturnEntry[] = [];
    for (const item of record.stack) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const to =
        typeof entry.to === 'string' ? inApplication(entry.to) : undefined;
      if (isSidebarReturnArea(entry.area) && to && !seen.has(entry.area)) {
        seen.add(entry.area);
        stack.push({ area: entry.area, to });
      }
    }
    return { area: record.area, url, stack };
  } catch {
    return null;
  }
}

function writeSidebarReturnState(state: SidebarReturnState): void {
  try {
    sessionStorage.setItem(RETURN_STACK_KEY, JSON.stringify(state));
    const top = state.stack.at(-1)?.to;
    if (top) sessionStorage.setItem(RETURN_KEY, top);
    else if (state.area === 'app')
      sessionStorage.setItem(RETURN_KEY, state.url);
    else sessionStorage.removeItem(RETURN_KEY);
  } catch {
    // Storage can be unavailable, as in a private window; Back then leads home.
  }
}

/** Where leaving the current alternate sidebar leads: the top of the area return stack, or the home page. */
export function readSettingsReturn(): string {
  const stacked = readSidebarReturnState()?.stack.at(-1)?.to;
  if (stacked) return stacked;
  try {
    return inApplication(sessionStorage.getItem(RETURN_KEY)) ?? '/';
  } catch {
    return '/';
  }
}

/**
 * Whether a location is the one the document opened on: React Router keys it `default`. A settings page opened directly
 * from the address bar or an external link — even in a tab that showed application pages before — has nothing to return
 * to, whereas a reload of the same page preserves this tab's area return stack (`isReloadNavigation`).
 */
export function isOpeningLocation(location: { readonly key: string }): boolean {
  return location.key === 'default';
}

/** Whether the current document load is a page reload or history traversal rather than a fresh direct navigation. */
export function isReloadNavigation(): boolean {
  try {
    if (typeof performance === 'undefined') return false;
    const entries = performance.getEntriesByType?.('navigation');
    const nav = entries?.[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload' || nav?.type === 'back_forward';
  } catch {
    return false;
  }
}

/**
 * Pure transition for the area-level sidebar return stack.
 *
 * Moving between pages inside the same sidebar area keeps the return target fixed, so Back always leaves the whole
 * area in one step. Crossing into another alternate sidebar pushes the previous area's last URL; returning to an area
 * already on the stack truncates back to it, preventing A <-> B loops. Direct document opens clear the stack unless the
 * load is a reload/back-forward traversal in the same tab.
 */
export function transitionSidebarReturn(
  previous: SidebarReturnState | null,
  current: {
    readonly area: SidebarReturnArea;
    readonly url: string;
    readonly opening: boolean;
    readonly preserveOnOpen?: boolean;
  },
): SidebarReturnState {
  const { area, url, opening, preserveOnOpen = false } = current;
  if (opening) {
    if (preserveOnOpen && previous) {
      if (previous.area === area) {
        return { area, url, stack: previous.stack };
      }
      const existingIndex = previous.stack.findIndex(
        (entry) => entry.area === area,
      );
      if (existingIndex >= 0) {
        return { area, url, stack: previous.stack.slice(0, existingIndex) };
      }
    }
    return { area, url, stack: [] };
  }
  if (!previous) {
    return { area, url, stack: [] };
  }
  if (previous.area === area) {
    return { area, url, stack: previous.stack };
  }
  const existingIndex = previous.stack.findIndex(
    (entry) => entry.area === area,
  );
  if (existingIndex >= 0) {
    return {
      area,
      url,
      stack: previous.stack.slice(0, existingIndex),
    };
  }
  if (area === 'app') {
    return { area, url, stack: [] };
  }
  return {
    area,
    url,
    stack: [
      ...previous.stack,
      { area: previous.area, to: inApplication(previous.url) ?? '/' },
    ],
  };
}

/** Publishes the current sidebar area's return target to `SettingsBack` and `SystemSettingsButton`. */
export const SidebarReturnContext: Context<string | undefined> = createContext<
  string | undefined
>(undefined);

/** Returns the layout-computed return target for the active sidebar area, or undefined outside `AppLayout`. */
export function useSidebarReturnTarget(): string | undefined {
  return useContext(SidebarReturnContext);
}

/**
 * Tracks the area-level return stack for `AppLayout` and returns the URL Back should lead to on the current render.
 * Strips the Personal settings dialog overlay parameter so opening that modal never pollutes the remembered URL.
 */
export function useSidebarReturn(area: SidebarReturnArea): string {
  const location = useLocation();
  const url = cleanLocationUrl(location);
  const [state, setState] = useState<SidebarReturnState>(() => {
    const opening = isOpeningLocation(location);
    return transitionSidebarReturn(readSidebarReturnState(), {
      area,
      url,
      opening,
      preserveOnOpen: opening && isReloadNavigation(),
    });
  });
  // After the initial mount, revisiting even the opening history entry (key === 'default') is an in-SPA transition.
  const next =
    state.area === area && state.url === url
      ? state
      : transitionSidebarReturn(state, {
          area,
          url,
          opening: false,
        });
  if (next !== state) {
    setState(next);
  }
  useEffect(() => {
    writeSidebarReturnState(next);
  }, [next]);
  return next.stack.at(-1)?.to ?? '/';
}

/**
 * Remembers the last application page outside settings, in this tab, so leaving settings returns to it. Retained for
 * compatibility with custom shells that track only a binary in-settings / out-of-settings boundary; `AppLayout` uses
 * `useSidebarReturn` for area-level return stacks.
 */
export function useRememberSettingsReturn(
  inSettings: (pathname: string) => boolean = isAnySettingsPath,
): void {
  const location = useLocation();
  const { pathname, search, hash } = location;
  const opening = isOpeningLocation(location);
  const settings = inSettings(pathname);
  useEffect(() => {
    try {
      if (!settings)
        sessionStorage.setItem(RETURN_KEY, `${pathname}${search}${hash}`);
      else if (opening && !isReloadNavigation())
        sessionStorage.removeItem(RETURN_KEY);
    } catch {
      // Storage can be unavailable, as in a private window; Back then leads home.
    }
  }, [pathname, search, hash, opening, settings]);
}
