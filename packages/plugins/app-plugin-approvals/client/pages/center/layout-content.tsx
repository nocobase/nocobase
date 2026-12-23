/**
 * The approval center's frame (ui.md section 2): the page header with approval management and "Start an approval", and
 * a line of tabs, one per list. The tabs are the pages registered under the center that declare `navigation`, so an
 * extension's page, such as approval delegation, joins them through its route alone. The start pages and an approval's
 * page are not tabs: they take the whole page and lead back through the breadcrumb.
 */
import {
  badgeCount,
  useClientApplication,
  useHasRoute,
  usePageBreadcrumb,
} from '@nocobase/app-client';
import {
  compareNavigationOrder,
  pageAccess,
  type AppClientRegisteredRoute,
} from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { Plus, Stamp } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';

import { ButtonLink } from '#components/button-link';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { TabCount, TabStrip } from '#components/tab-strip';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { SETTINGS_APPROVALS_PAGE_ID } from '../../../shared/access.js';
import {
  ADMIN_ROUTE_ID,
  CENTER_ROUTE_ID,
  START_ROUTE_ID,
  startPath,
  tasksPath,
} from '../../paths.js';
import { ADMIN_PATH } from '../admin/paths.js';

type TabRoute = AppClientRegisteredRoute & {
  readonly navigation: NonNullable<AppClientRegisteredRoute['navigation']>;
};

/** The pages with a menu entry in a route's subtree, in menu order; a group lends its pages to its own level. */
function tabRoutes(routes: readonly AppClientRegisteredRoute[]): TabRoute[] {
  return [...routes].sort(compareNavigationOrder).flatMap((route) => {
    if (!route.navigation || !route.componentLoader)
      return tabRoutes(route.children ?? []);
    // An application may place the start page in its main menu; here the header's button opens it.
    return route.id === START_ROUTE_ID ? [] : [route as TabRoute];
  });
}

export default function ApprovalCenterLayout(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const { routes } = useClientApplication().runtime;
  const tabs = useMemo(
    () =>
      tabRoutes(
        routes.find((route) => route.id === CENTER_ROUTE_ID)?.children ?? [],
      ),
    [routes],
  );
  const { pathname } = useLocation();
  // A page nested under a tab's own path, such as a record it opens, keeps that tab.
  const current = tabs.find((tab) => `${pathname}/`.startsWith(`${tab.path}/`));
  // A page that declares its own trail replaces this one.
  usePageBreadcrumb(
    current && [
      { label: t('nav.center'), to: tasksPath('pending') },
      {
        label: tGlobal(current.navigation.title, { ns: current.packageName }),
      },
    ],
  );
  if (!current) return <Outlet />;
  return (
    <PageContainer>
      <PageHeader
        title={t('nav.center')}
        description={t('center.description')}
        actions={<CenterActions />}
      />
      <CenterTabs tabs={tabs} current={current} />
      <Outlet />
    </PageContainer>
  );
}

function CenterActions(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { can } = useCan(pageAccess(SETTINGS_APPROVALS_PAGE_ID));
  const hasAdmin = useHasRoute(ADMIN_ROUTE_ID);
  const hasStart = useHasRoute(START_ROUTE_ID);
  return (
    <>
      {can && hasAdmin ? (
        <ButtonLink variant='outline' to={ADMIN_PATH}>
          <Stamp data-icon='inline-start' aria-hidden />
          {t('nav.administration')}
        </ButtonLink>
      ) : null}
      {hasStart ? (
        <ButtonLink to={startPath()}>
          <Plus data-icon='inline-start' aria-hidden />
          {t('center.start.action')}
        </ButtonLink>
      ) : null}
    </>
  );
}

function CenterTabs({
  tabs,
  current,
}: {
  readonly tabs: readonly TabRoute[];
  readonly current: TabRoute;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const navigate = useNavigate();
  return (
    <Tabs
      value={current.path}
      onValueChange={(path) => void navigate(String(path))}
    >
      <TabStrip value={current.path} revision={useTaskCounts()}>
        <TabsList
          variant='line'
          className='min-w-max'
          aria-label={t('nav.center')}
        >
          {tabs.map((tab) => (
            <CenterTab key={tab.id} tab={tab} />
          ))}
        </TabsList>
      </TabStrip>
    </Tabs>
  );
}

const noBadge = (): undefined => undefined;

/** One list's tab with the count its route declares, for whoever may open the page. */
function CenterTab({ tab }: { readonly tab: TabRoute }): ReactElement | null {
  const { t } = useTranslation();
  const { authz, navigation, packageName, path } = tab;
  const { can } = useCan(authz === 'skip' ? undefined : authz);
  const useBadge = navigation.badge ?? noBadge;
  const badge = useBadge();
  if (authz !== 'skip' && !can) return null;
  return (
    <TabsTrigger value={path}>
      {t(navigation.title, { ns: packageName })}
      <TabCount
        className='ml-1'
        count={badgeCount(badge)}
        attention={(badge?.tone ?? 'default') !== 'default'}
      />
    </TabsTrigger>
  );
}
