import {
  defineClientPlugin,
  defineHeaderActions,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import { MailHeaderAction } from './components/mail-header-action.js';
import { MailWorkspaceProvider } from './components/mail-workspace-provider.js';
import { MAIL_ROUTE_ID } from './hooks/use-mail-workspace.js';
import { useMailNavigationBadge } from './hooks/use-mail-navigation-badge.js';
import locales from './locales/index.js';
import { mailRoutes, type MailRouteOptions } from './routes.js';
import serviceProviders from './service-provider.js';

/** The optional header button's name: add it via `headerAction('mail')` in `client/config/header-menu.ts` or customize it via `headerActionOverrides`. */
export const MAIL_HEADER_ACTION = 'mail';

export interface MailClientOptions {
  /**
   * Register the Mail workspace and the pages inside it (`/mailboxes`, `/mailboxes/team`, `/mailboxes/accounts`), with
   * the former addresses that redirect to them (`/mail`, `/mail/team`, `/mail/accounts` and `/me/mail`). Defaults to true.
   */
  readonly workspaceRoutes?: boolean;
  /** Where the Mail entry appears in the navigation, or `false` to leave it out of it. */
  readonly routes?: MailRouteOptions;
  /**
   * Controls the Mail button with the unread count beside the account menu. By default (`undefined`), the button is
   * registered with `visibility: 'optional'` so it stays out of the header until placed in `client/config/header-menu.ts`.
   * Pass `true` to show it in the default header, or `false` to omit it completely. Never added when `workspaceRoutes` is `false`.
   */
  readonly headerAction?: boolean;
}

const mail: AppClientPluginFactory<MailClientOptions> =
  defineClientPlugin<MailClientOptions>({
    packageName: '@nocobase/app-plugin-mail',
    locales,
    serviceProviders,
    routes: (options) => mailRoutes(options?.routes, options?.workspaceRoutes),
    // The Mail navigation the route sidebar and the Mail pages share; it loads nothing outside them.
    reactProviders: (options) =>
      options?.workspaceRoutes === false
        ? []
        : [
            {
              name: 'mailWorkspace',
              component: MailWorkspaceProvider,
              layer: 'extension',
            },
          ],
    headerActions: (options) =>
      options?.workspaceRoutes === false || options?.headerAction === false
        ? []
        : defineHeaderActions([
            {
              name: MAIL_HEADER_ACTION,
              order: 80,
              placement: 'beforeAccount',
              routeId: MAIL_ROUTE_ID,
              component: MailHeaderAction,
              badge: useMailNavigationBadge,
              ...(options?.headerAction === true
                ? {}
                : { visibility: 'optional' as const }),
            },
          ]),
  });

export default mail;
