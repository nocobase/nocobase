import type { MenuNode } from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { applyDocumentLocale } from '@nocobase/i18n/client';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { Inbox, Mail } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';

import {
  AppSidebar,
  AppSidebarProvider,
  AppSidebarToggle,
} from '../../client/layouts/components/app-sidebar';
import { NavigationMenu } from '../../client/layouts/components/navigation-menu';
import {
  ComposedNavigation,
  SettingsNavigation,
} from '../../client/layouts/components/settings-navigation';
import { SettingsTop } from '../../client/layouts/components/settings-top';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference';
import type { RouteNavigationItem } from '../../client/routing/route-navigation';
import '../../client/styles.css';

// The settings search over the menu, long labels beside counts and expand buttons, a long settings category name beside
// its fold arrow, and a three-level menu, in the real sidebar and application stylesheet. No backend or authentication is needed for this fixture.
// `?locale=fa-IR` shows it in a right-to-left language.
const locale = new URLSearchParams(location.search).get('locale') ?? 'en-US';
const runtime = await createTestI18nRuntime({ strict: false, locale });
applyDocumentLocale(runtime);

function page(
  name: string,
  title: string,
  count?: number,
  icon = Mail,
): AppClientRegisteredRoute {
  return {
    name,
    id: name,
    path: `/${name}`,
    auth: 'required',
    packageName: 'fixture',
    source: 'application',
    navigation: {
      title,
      icon,
      ...(count === undefined ? {} : { badge: () => ({ count }) }),
    },
    componentLoader: async () => ({ default: () => null }),
  };
}

const long = 'Personal messages and notifications received today';
const items: RouteNavigationItem[] = [
  {
    route: page('counted-parent', long, 120, Inbox),
    children: [{ route: page('counted-child', long, 7), children: [] }],
  },
  {
    route: page('plain-parent', long),
    children: [{ route: page('plain-child', 'Archive'), children: [] }],
  },
  { route: page('counted-leaf', long, 5), children: [] },
];
const settings: RouteNavigationItem[] = [
  {
    route: {
      ...page('settings-category', long, undefined, Inbox),
      submenu: true,
      defaultOpen: true,
    },
    children: [{ route: page('settings-page', 'Users'), children: [] }],
  },
];
// Three levels with counts and both kinds of arrow: drawn in a row, and an expand button beside a page's link.
const leaf = (name: string, title: string, count?: number): MenuNode => ({
  kind: 'item',
  id: name,
  item: { route: page(name, title, count), children: [] },
});
const levels: MenuNode[] = [
  leaf('workbench', '工作台', 20),
  {
    kind: 'submenu',
    id: 'assets',
    title: '资产',
    icon: Inbox,
    defaultOpen: true,
    children: [
      {
        kind: 'submenu',
        id: 'devices',
        title: '设备',
        icon: Inbox,
        defaultOpen: true,
        children: [
          leaf('mdm-check', 'MDM 核对', 12),
          leaf('repairs', '维修保养记录', 120),
          {
            kind: 'item',
            id: 'models',
            item: {
              route: page('models', '设备型号', 4),
              children: [
                { route: page('specs', '规格', 7), children: [] },
                {
                  route: {
                    ...page('parts', '配件'),
                    componentLoader: undefined,
                  },
                  children: [{ route: page('cables', '线缆'), children: [] }],
                },
              ],
            },
          },
        ],
      },
      leaf('licenses', '软件许可证', 5),
    ],
  },
  {
    kind: 'group',
    id: 'more',
    title: '更多',
    collapsible: true,
    children: [leaf('archive', '归档')],
  },
];

createRoot(document.getElementById('root')!).render(
  <TestI18nProvider runtime={runtime}>
    <MemoryRouter>
      <SidebarPreferenceProvider
        value={createAppSidebarPreferenceStore('/fixture')}
      >
        <AppSidebarProvider>
          <AppSidebar
            label='Navigation'
            top={
              <SettingsTop query='' onQueryChange={() => {}} showBack={false} />
            }
          >
            <NavigationMenu
              items={items}
              label='Menu'
              selectedKey='counted-child'
            />
            <SettingsNavigation
              items={settings}
              label='Settings'
              selectedKey='settings-page'
            />
            <ComposedNavigation
              nodes={levels}
              label='Levels'
              selectedKey='fixture:/cables:cables'
            />
          </AppSidebar>
          <AppSidebarToggle />
        </AppSidebarProvider>
      </SidebarPreferenceProvider>
    </MemoryRouter>
  </TestI18nProvider>,
);
