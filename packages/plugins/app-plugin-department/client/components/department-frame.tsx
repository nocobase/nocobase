import { useClientApplication } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  useEffect,
  useMemo,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';
import { NavLink, useLocation } from 'react-router';

import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { DEPARTMENT_TABS } from '../routes.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { PageContainer } from './page-container.js';
import { PageHeader } from './page-header.js';
import { Skeleton } from './ui/skeleton.js';

function findRoutes(
  routes: readonly AppClientRegisteredRoute[],
  ids: ReadonlySet<string>,
  found: Map<string, AppClientRegisteredRoute>,
): void {
  for (const route of routes) {
    if (ids.has(route.id) && route.componentLoader) found.set(route.id, route);
    if (route.children) findRoutes(route.children, ids, found);
  }
}

/** Whether `pathname` is the tab's page or one of its drawers below it. */
function within(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

/**
 * The tabs of the Departments module that this application registered, in order: Departments & members and Positions,
 * plus Organization chart and Reporting lines when Enterprise is installed. The entry (System settings or the business
 * menu) is the one the current address belongs to, so links stay in the entry the viewer opened; a page embedded on an
 * application's own route belongs to neither and has no tabs.
 */
function useModuleTabs(): {
  readonly tabs: readonly AppClientRegisteredRoute[];
  readonly active: string | undefined;
} {
  const app = useClientApplication();
  const routes = app.runtime.routes;
  const { pathname } = useLocation();
  const all = useMemo(() => {
    const found = new Map<string, AppClientRegisteredRoute>();
    findRoutes(
      routes,
      new Set([...DEPARTMENT_TABS.settings, ...DEPARTMENT_TABS.menu]),
      found,
    );
    const pick = (ids: readonly string[]) =>
      ids.flatMap((id) => {
        const route = found.get(id);
        return route ? [route] : [];
      });
    return {
      settings: pick(DEPARTMENT_TABS.settings),
      menu: pick(DEPARTMENT_TABS.menu),
    };
  }, [routes]);
  const inMenu = all.menu.some((route) => within(pathname, route.path));
  const inSettings = all.settings.some((route) => within(pathname, route.path));
  // A page an application embedded on a route of its own shows no tabs: the other tabs belong to another entry.
  const tabs = inMenu ? all.menu : inSettings ? all.settings : [];
  return {
    tabs,
    active: tabs.find((route) => within(pathname, route.path))?.id,
  };
}

/** The header and the tab bar shared by every page of the module, the Enterprise pages included. */
export function DepartmentFrame({
  actions,
  children,
}: {
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { tabs, active: routeId } = useModuleTabs();
  const activeRef = useRef<HTMLAnchorElement>(null);
  // On a phone the tab bar scrolls sideways; keep the current tab in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [routeId]);
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={actions}
      />
      {tabs.length > 1 ? (
        <nav
          aria-label={t('page.tabs')}
          className='relative -mt-2 border-b border-border'
        >
          <div className='flex gap-1 overflow-x-auto [scrollbar-width:none] max-md:pe-8'>
            {tabs.map((tab) => {
              const active = tab.id === routeId;
              return (
                <NavLink
                  key={tab.id}
                  ref={active ? activeRef : undefined}
                  to={{ pathname: tab.path, search: '' }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm whitespace-nowrap transition-colors',
                    active
                      ? 'border-primary font-medium text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )}
                >
                  {tab.navigation?.title
                    ? t(tab.navigation.title, {
                        ns: tab.packageName,
                        defaultValue: tab.navigation.title,
                      })
                    : tab.name}
                </NavLink>
              );
            })}
          </div>
          {/* The fade on the right says the bar scrolls on a phone. */}
          <div className='pointer-events-none absolute inset-y-0 end-0 w-8 bg-linear-to-l from-background md:hidden' />
        </nav>
      ) : null}
      {children}
    </PageContainer>
  );
}

/** What a page shows when the viewer cannot read departments (`department.read`). */
export function NoAccess(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  return (
    <Alert>
      <AlertTitle>{t('access.deniedTitle')}</AlertTitle>
      <AlertDescription>{t('access.denied')}</AlertDescription>
    </Alert>
  );
}

/** A placeholder while the page's first data loads. */
export function LoadingRows({
  rows = 6,
}: {
  readonly rows?: number;
}): ReactElement {
  return (
    <div className='space-y-3 p-4' aria-hidden>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className='h-8 w-full' />
      ))}
    </div>
  );
}
