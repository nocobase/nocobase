import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { NavLink } from 'react-router';

import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import {
  useDepartmentTabAllowed,
  useModuleTabs,
} from '../hooks/use-module-tabs.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { PageContainer } from './page-container.js';
import { PageHeader } from './page-header.js';
import { Skeleton } from './ui/skeleton.js';

/** Renders its children only when the viewer may see `route` as a tab. */
export function DepartmentTabGate({
  route,
  children,
}: {
  readonly route: AppClientRegisteredRoute;
  readonly children: ReactNode;
}): ReactNode {
  return useDepartmentTabAllowed(route) ? children : null;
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
                <DepartmentTabGate key={tab.id} route={tab}>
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
                </DepartmentTabGate>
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
