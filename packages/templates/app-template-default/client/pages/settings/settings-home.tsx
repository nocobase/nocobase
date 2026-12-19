import {
  firstSettingsMenuPage,
  promotedSettingsRouteKeys,
  resolveAppMenu,
  resolveSettingsMenu,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMemo, type ReactElement } from 'react';
import { Navigate, useLocation } from 'react-router';

import { Loading } from '#components/loading';
import { PageContainer } from '#components/page-container';
import { Empty, EmptyHeader, EmptyTitle } from '#components/ui/empty';
import { useSidebar } from '#components/ui/sidebar';

import { appMenu } from '../../config/app-menu.js';
import { systemSettingsMenu } from '../../config/settings-menu.js';
import { SettingsDirectory } from '../../layouts/components/settings-directory.js';
import { useRouteAccess, useRouteTree } from '../../routing/route-context.js';
import {
  buildAppNavigationCatalog,
  buildSettingsNavigation,
  routeKey,
  selectedNavigationId,
} from '../../routing/route-navigation.js';

/**
 * `/settings` itself: opens the first system settings page the viewer may open, in the order of the settings menu. On
 * a phone, where the menu is not in view beside the page, it is the searchable menu instead, so a page's way back to
 * `/settings` lands on the list of pages rather than on the first of them. A viewer who may open none sees an empty
 * state instead.
 */
export default function SettingsHomePage(): ReactElement {
  const { t } = useTranslation();
  const routes = useRouteTree();
  const { denied, loading } = useRouteAccess();
  const { pathname } = useLocation();
  const { isMobile } = useSidebar();
  const items = useMemo(
    () => buildSettingsNavigation(routes, denied),
    [routes, denied],
  );
  const menuNodes = useMemo(
    () => resolveSettingsMenu(items, systemSettingsMenu),
    [items],
  );
  const promotedKeys = useMemo(() => {
    if (!appMenu) return undefined;
    const appCatalog = buildAppNavigationCatalog(routes, denied);
    const appNodes = resolveAppMenu(appCatalog, appMenu, items);
    const keys = promotedSettingsRouteKeys(appNodes);
    return keys.size > 0 ? keys : undefined;
  }, [routes, denied, items]);
  // Prefer the first settings page not promoted into `appMenu`, so opening `/settings` enters the settings sidebar.
  const target =
    (promotedKeys
      ? firstSettingsMenuPage(
          menuNodes,
          (route) => !promotedKeys.has(routeKey(route)),
        )
      : undefined) ?? firstSettingsMenuPage(menuNodes);
  if (loading) return <Loading />;
  if (isMobile)
    return (
      <SettingsDirectory
        title={t('settings.title')}
        label={t('settings.navigation', {
          defaultValue: 'Settings navigation',
        })}
        nodes={menuNodes}
        selectedKey={selectedNavigationId(routes, pathname, denied, items)}
        searchable
        empty={t('settings.home.empty')}
      />
    );
  if (target) return <Navigate replace to={target.path} />;
  return (
    <PageContainer>
      <Empty className='border border-dashed'>
        <EmptyHeader>
          <EmptyTitle>{t('settings.home.empty')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    </PageContainer>
  );
}
