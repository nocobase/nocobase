import { lazy, type LazyExoticComponent, type ReactElement } from 'react';

import type { MailAccountsPageProps } from './features/mail-accounts.js';
import type { MailWorkspacePageProps } from './features/mail-workspace.js';

export { default } from './plugin.js';
export { MailClient } from './mail-client.js';
export { mailErrorMessage } from './mail-error-message.js';
export type * from './mail-client.js';
export { prepareMailReply } from './prepare-mail-reply.js';
export type { MailComposerRequest } from './contracts/composer.js';
export {
  useMailUnreadCount,
  type MailUnreadCountState,
} from './hooks/use-mail-unread-count.js';
export {
  htmlToPlainText,
  plainTextToMailHtml,
  renderMailTemplate,
} from './lib/mail-template.js';
export type {
  MailTemplateVariables,
  RenderedMailTemplate,
} from './lib/mail-template.js';
/** The full workspace page, loaded on first render so the entry stays small. */
export const MailWorkspacePage: LazyExoticComponent<
  (props?: MailWorkspacePageProps) => ReactElement
> = lazy(() => import('./pages/mail-workspace-page.js'));
/** The personal account page, loaded on first render so the entry stays small. */
export const MailAccountsPage: LazyExoticComponent<
  (props?: MailAccountsPageProps) => ReactElement
> = lazy(() => import('./pages/mail-accounts-page.js'));
export { MAIL_PLUGIN_NS } from './namespace.js';
export {
  MAIL_REALTIME_TOPIC,
  type MailRealtimeEvent,
} from '../shared/realtime.js';
export { mailClientToken, useMailClient } from './runtime.js';
export {
  DEFAULT_MAIL_LABEL_COLOR,
  MAIL_LABEL_COLORS,
  MAIL_VIRTUAL_FOLDER_IDS,
} from '../shared/mail.js';
export { MAIL_PROVIDER_PRESETS } from '../shared/provider-presets.js';
export type {
  MailProviderPreset,
  MailProviderPresetKey,
  MailProviderPresetServer,
} from '../shared/provider-presets.js';
export {
  MailCompletionHandlers,
  MailExtensionRegistry,
  MailExtensions,
  mailExtensionsToken,
  useMailExtensions,
} from './extensions.js';
export type {
  MailComposeToolbarProps,
  MailMessageAsideProps,
  MailProviderConnectProps,
  MailProviderTypeDefinition,
  MailSlotDefinition,
  MailTemplateVariableContext,
  MailTemplateVariableDefinition,
  MailWorkspaceActionProps,
} from './extensions.js';
export { mailRoutes } from './routes.js';
export type { MailNavigationOptions, MailRouteOptions } from './routes.js';
export type { MailClientOptions } from './plugin.js';
export { MAIL_ACCESS, MAIL_PAGES } from '../shared/access.js';
export {
  MAIL_ACCOUNTS_PAGE_PATH,
  MAIL_PAGE_PATH,
  MAIL_TEAM_PAGE_PATH,
} from '../shared/paths.js';

export type { MailWorkspacePageProps } from './features/mail-workspace.js';
export type { MailAccountsPageProps } from './features/mail-accounts.js';
export { MailReadAccess } from './components/mail-read-access.js';
