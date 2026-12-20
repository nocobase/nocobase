import {
  defineAppRoutes,
  definePersonalSettingsRoutes,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
  type AppClientRouteNavigation,
} from '@nocobase/app-client/plugins';
import { Mail, Settings, SlidersHorizontal, UsersRound } from 'lucide-react';

import { MAIL_ACCESS, MAIL_PAGES } from '../shared/access.js';
import {
  useMailNavigationBadge,
  useMailReauthBadge,
} from './hooks/use-mail-navigation-badge.js';

/** Where a business page sits in the application's navigation; `false` leaves it out of the menu. */
export interface MailNavigationOptions {
  /** Lower first among its siblings; defaults to 0. */
  readonly order?: number;
  /** A navigation group of the application, as `packageName:name` for another package's group. */
  readonly parent?: string;
}

export interface MailRouteOptions {
  /** The Mail workspace, `/mail`, the single navigation entry of Mail. */
  readonly mail?: false | MailNavigationOptions;
  /**
   * Team mailboxes, `/mail/team`. It is a page inside the Mail workspace, linked from the Mail sidebar's footer; an
   * application that names it in its menu configuration still lists it there.
   */
  readonly mailTeam?: false | MailNavigationOptions;
}

/**
 * The plugin's pages. `mail` is the Mail workspace with its own route sidebar: Compose, accounts, folders and labels,
 * and in its footer Team mailboxes (`mailTeam`, `/mail/team`), Mail settings (`mailAccounts`, `/mail/accounts`) and
 * Mail administration in system settings (`mailSettings`, `/settings/mail`), each shown to the people its permission admits. An
 * application may move or leave out the `mail` entry (the pages and their permissions remain). The old personal
 * settings address `/me/mail` (`mailAccountsLegacy`) redirects to `/mail/accounts` with its query and hash. Each page
 * is replaceable by name with `routeComponentOverrides`.
 */
export function mailRoutes(
  options: MailRouteOptions = {},
  workspaceRoutes = true,
): readonly AppClientRouteContribution[] {
  return [
    defineAppRoutes(
      [
        {
          ...parentOf(options.mail),
          name: 'mail',
          path: '/mail',
          auth: 'required',
          // The two-pane workspace fills the whole column and its own height; the pages inside share the layout.
          layout: 'fullWidth',
          // People who may only read Team mailboxes enter through it too, and land on Team mailboxes.
          authz: [MAIL_PAGES.workspace, MAIL_PAGES.team],
          ...navigationOf(options.mail, {
            title: 'navigation.mail',
            icon: Mail,
            order: 110,
            badge: useMailNavigationBadge,
          }),
          breadcrumb: { title: 'navigation.mail' },
          sidebar: {
            contentLoader: () => import('./components/mail-route-sidebar.js'),
            footerItems: [
              // It keeps its icon here when the application leaves its menu entry out.
              { routeId: 'mailTeam', icon: UsersRound },
              { routeId: 'mailAccounts' },
              // Named apart from the Mail page itself: it opens Mail administration in system settings.
              {
                routeId: 'mailSettings',
                title: 'navigation.mailAdministration',
                icon: Settings,
              },
            ],
          },
          componentLoader: () => import('./pages/mail-page.js'),
          children: [
            {
              name: 'mailTeam',
              path: 'team',
              layout: 'fullWidth',
              authz: MAIL_PAGES.team,
              ...navigationOf(
                options.mailTeam,
                {
                  title: 'navigation.mailTeam',
                  icon: UsersRound,
                },
                'optional',
              ),
              breadcrumb: { title: 'navigation.mailTeam' },
              componentLoader: () => import('./pages/mail-team-page.js'),
            },
            {
              name: 'mailAccounts',
              path: 'accounts',
              layout: 'fullWidth',
              // Only people who may use Mail have an account to connect.
              authz: MAIL_ACCESS.workspace,
              navigation: {
                title: 'navigation.mailAccounts',
                icon: SlidersHorizontal,
                badge: useMailReauthBadge,
                visibility: 'optional',
              },
              breadcrumb: { title: 'navigation.mailAccounts' },
              componentLoader: () =>
                import('./pages/mail-accounts-settings-page.js'),
            },
          ],
        },
      ],
      { disabled: !workspaceRoutes },
    ),
    definePersonalSettingsRoutes(
      [
        {
          // The former personal settings page: old links and OAuth return addresses keep working.
          name: 'mailAccountsLegacy',
          path: '/mail',
          authz: MAIL_ACCESS.workspace,
          componentLoader: () => import('./pages/mail-accounts-legacy-page.js'),
        },
      ],
      { disabled: !workspaceRoutes },
    ),
    defineSystemSettingsRoutes([
      {
        parent: SYSTEM_SETTINGS_CATEGORIES.messages,
        name: 'mailSettings',
        path: '/mail',
        authz: MAIL_PAGES.settings,
        navigation: {
          title: 'navigation.mailSettings',
          icon: Mail,
          description: 'navigation.mailSettingsDescription',
          order: 200,
        },
        breadcrumb: { title: 'navigation.mailSettings' },
        componentLoader: () => import('./pages/mail-settings-page.js'),
      },
    ]),
  ];
}

function parentOf(option: false | MailNavigationOptions | undefined): {
  readonly parent?: string;
} {
  return option && option.parent ? { parent: option.parent } : {};
}

function navigationOf(
  option: false | MailNavigationOptions | undefined,
  navigation: AppClientRouteNavigation,
  defaultVisibility?: 'optional',
): { readonly navigation?: AppClientRouteNavigation } {
  if (option === false) return {};
  if (option === undefined)
    return {
      navigation:
        defaultVisibility === 'optional'
          ? { ...navigation, visibility: 'optional' }
          : navigation,
    };
  return {
    navigation:
      option.order === undefined
        ? navigation
        : { ...navigation, order: option.order },
  };
}
