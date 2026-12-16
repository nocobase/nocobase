import {
  PageBreadcrumbProvider,
  PersonalSettingsDialogRoutes,
  usePersonalSettingsNavigation,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';
import { Route, Routes, useLocation } from 'react-router';

import { Dialog, DialogContent, DialogTitle } from '#components/ui/dialog';
import {
  SidebarExpandedScope,
  SidebarHeader,
  SidebarSeparator,
} from '#components/ui/sidebar';
import {
  personalSettingsMenu,
  resolveSettingsMenu,
} from '../config/settings-menu.js';
import PersonalSettingsHomePage from '../pages/me/personal-settings-home.js';
import { PersonalSettingsDialogScope } from './personal-settings-dialog-scope.js';
import { PersonalSettingsIdentity } from '../layouts/components/personal-settings-identity.js';
import { SettingsNavigation } from '../layouts/components/settings-navigation.js';
import {
  useRouteAccess,
  useRouteTree,
  RouteTreeProvider,
} from './route-context.js';
import { RouteLeaveBoundary } from './route-leave-boundary.js';
import {
  buildPersonalSettingsNavigation,
  selectedNavigationId,
} from './route-navigation.js';
import { renderRouteTree } from './route-tree.js';
import { isPersonalSettingsShell } from './settings-shell.js';

export function PersonalSettingsDialog() {
  const { isOpen, close } = usePersonalSettingsNavigation();
  const { t } = useTranslation();
  if (!isOpen) return null;
  return (
    <Dialog
      backDismiss={false}
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      {/* ui-component-exception: the bottom inset comes from the device safe area and has no spacing scale equivalent */}
      <DialogContent className='flex h-dvh max-h-dvh w-full max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 max-sm:pb-[env(safe-area-inset-bottom)] sm:h-[min(44rem,85dvh)] sm:max-w-[min(64rem,95vw)] sm:flex-row sm:rounded-xl'>
        <PersonalSettingsDialogRoutes>
          <DialogBody title={t('settings.personal.title')} />
        </PersonalSettingsDialogRoutes>
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({ title }: { readonly title: string }) {
  const routes = useRouteTree();
  const access = useRouteAccess();
  const { pathname } = useLocation();
  const items = useMemo(
    () =>
      access.loading
        ? []
        : buildPersonalSettingsNavigation(routes, access.denied),
    [access, routes],
  );
  const menuNodes = useMemo(
    () => resolveSettingsMenu(items, personalSettingsMenu),
    [items],
  );
  const personalRoutes = useMemo(
    () => renderRouteTree(routes.filter(isPersonalSettingsShell)),
    [routes],
  );
  return (
    <RouteTreeProvider routes={routes} access={access}>
      <PersonalSettingsDialogScope.Provider value>
        <PageBreadcrumbProvider>
          {/* On phones the body scrolls as one column, navigation then page, under the close button; from `sm` the
            navigation and the page scroll on their own, side by side. */}
          <div className='flex min-h-0 flex-1 flex-col overflow-y-auto sm:flex-row sm:overflow-hidden'>
            <div className='shrink-0 border-b sm:w-60 sm:overflow-y-auto sm:border-e sm:border-b-0'>
              {/* The dialog's menu stays expanded whatever the application sidebar's state. */}
              <SidebarExpandedScope>
                <SidebarHeader>
                  {/* The end padding keeps the title clear of the close button in the dialog's corner. */}
                  <DialogTitle className='px-2 pt-2 pe-10 sm:pt-3 sm:pe-2'>
                    {title}
                  </DialogTitle>
                  <PersonalSettingsIdentity detail='email' />
                </SidebarHeader>
                {/* The primitive's full width plus its side margins would overflow the column; keep equal margins. */}
                <SidebarSeparator className='data-horizontal:w-auto' />
                <div className='app-navigation'>
                  <SettingsNavigation
                    nodes={menuNodes}
                    label={title}
                    selectedKey={selectedNavigationId(
                      routes,
                      pathname,
                      access.denied,
                      items,
                    )}
                  />
                </div>
              </SidebarExpandedScope>
            </div>
            <section className='relative isolate min-w-0 flex-1 sm:min-h-0 sm:overflow-hidden'>
              <div className='sm:h-full sm:overflow-y-auto sm:pt-6'>
                <RouteLeaveBoundary hidden={access.loading}>
                  <Routes>
                    {personalRoutes}
                    <Route path='*' element={<PersonalSettingsHomePage />} />
                  </Routes>
                </RouteLeaveBoundary>
              </div>
            </section>
          </div>
        </PageBreadcrumbProvider>
      </PersonalSettingsDialogScope.Provider>
    </RouteTreeProvider>
  );
}
