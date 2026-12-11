import { useTranslation } from '@nocobase/i18n/client';
import { createContext, useContext, useMemo, type ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

import { Loading } from '#components/loading';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Empty, EmptyHeader, EmptyTitle } from '#components/ui/empty';
import { useSidebar } from '#components/ui/sidebar';

import { NavigationMenu } from '../../layouts/components/navigation-menu.js';
import { useRouteAccess, useRouteTree } from '../../routing/route-context.js';
import {
  buildPersonalSettingsNavigation,
  firstNavigationPage,
  selectedNavigationId,
} from '../../routing/route-navigation.js';

/** Whether the home renders inside the personal settings dialog, whose own menu is always in view. */
export const PersonalSettingsDialogScope = createContext(false);

/**
 * `/me` itself: opens the first personal settings page the viewer may open. On a phone, where the menu is not in view
 * beside the page, it is the menu instead, so a page's way back to `/me` lands on the list of pages rather than on the
 * first of them.
 */
export default function PersonalSettingsHomePage(): ReactElement {
  const { t } = useTranslation();
  const routes = useRouteTree();
  const { denied, loading } = useRouteAccess();
  const { pathname } = useLocation();
  const { isMobile } = useSidebar();
  const inDialog = useContext(PersonalSettingsDialogScope);
  const items = useMemo(
    () => buildPersonalSettingsNavigation(routes, denied),
    [routes, denied],
  );
  const target = firstNavigationPage(items);
  if (loading) return <Loading />;
  if (target && isMobile && !inDialog)
    return (
      <PageContainer>
        <PageHeader title={t('settings.personal.title')} />
        <div className='app-navigation -mx-2'>
          <NavigationMenu
            items={items}
            label={t('settings.personal.navigation')}
            selectedKey={selectedNavigationId(routes, pathname, denied, items)}
          />
        </div>
      </PageContainer>
    );
  if (target) return <Navigate replace to={target.path} />;
  return (
    <PageContainer>
      <Empty className='border border-dashed'>
        <EmptyHeader>
          <EmptyTitle>{t('settings.personal.empty')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </PageContainer>
  );
}
