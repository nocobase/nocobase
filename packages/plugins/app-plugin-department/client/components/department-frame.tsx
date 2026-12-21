import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import {
  useDepartmentTabAllowed,
  useModuleTabs,
} from '../hooks/use-module-tabs.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { PageContainer } from './page-container.js';
import { PageHeader } from './page-header.js';
import { Skeleton } from './ui/skeleton.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs.js';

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
  const navigate = useNavigate();
  const activeRef = useRef<HTMLButtonElement>(null);
  // On a phone the tab bar scrolls sideways; keep the current tab in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [routeId]);
  // The not-found page is no tab; its content still sits in the frame.
  const value = routeId ?? 'department-content';
  return (
    <PageContainer>
      <PageHeader
        title={t('page.title')}
        description={t('page.description')}
        actions={actions}
      />
      <Tabs
        className='gap-6'
        value={value}
        onValueChange={(next) => {
          const tab = tabs.find((candidate) => candidate.id === next);
          if (tab && tab.id !== routeId)
            void navigate({ pathname: tab.path, search: '' });
        }}
      >
        {tabs.length > 1 ? (
          // Many tabs scroll sideways on a narrow screen instead of widening the page.
          <div className='-mx-1 max-w-full overflow-x-auto px-1'>
            <TabsList variant='line' aria-label={t('page.tabs')}>
              {tabs.map((tab) => (
                <DepartmentTabGate key={tab.id} route={tab}>
                  <TabsTrigger
                    ref={tab.id === routeId ? activeRef : undefined}
                    value={tab.id}
                  >
                    {tab.navigation?.title
                      ? t(tab.navigation.title, {
                          ns: tab.packageName,
                          defaultValue: tab.navigation.title,
                        })
                      : tab.name}
                  </TabsTrigger>
                </DepartmentTabGate>
              ))}
            </TabsList>
          </div>
        ) : null}
        <TabsContent value={value} className='space-y-4 sm:space-y-6'>
          {children}
        </TabsContent>
      </Tabs>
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
