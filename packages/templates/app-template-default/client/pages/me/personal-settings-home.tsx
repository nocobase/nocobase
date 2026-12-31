import {
  firstSettingsMenuPage,
  resolveSettingsMenu,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useContext, useMemo, type ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

import { Loading } from '#components/loading';
import { PageContainer } from '#components/page-container';
import { Empty, EmptyHeader, EmptyTitle } from '#components/ui/empty';
import { useSidebar } from '#components/ui/sidebar';

import { personalSettingsMenu } from '../../config/settings-menu.js';
import { SettingsDirectory } from '../../layouts/components/settings-directory.js';
import { PersonalSettingsDialogScope } from '../../routing/personal-settings-dialog-scope.js';
import { useRouteAccess, useRouteTree } from '../../routing/route-context.js';
import {
  buildPersonalSettingsNavigation,
  selectedNavigationId,
} from '../../routing/route-navigation.js';

/**
 * `/me` itself: opens the first personal settings page the viewer may open. On a phone, where the menu is not in view
 * beside the page, it is the menu instead (`SettingsDirectory`), so a page's way back to `/me` lands on the list of pages
 * rather than on the first of them.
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
  const menuNodes = useMemo(
    () => resolveSettingsMenu(items, personalSettingsMenu),
    [items],
  );
  const target = firstSettingsMenuPage(menuNodes);
  if (loading) return <Loading />;
  if (isMobile && !inDialog)
    return (
      <SettingsDirectory
        title={t('settings.personal.title')}
        label={t('settings.personal.navigation')}
        nodes={menuNodes}
        selectedKey={selectedNavigationId(routes, pathname, denied, items)}
        empty={t('settings.personal.empty')}
      />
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
