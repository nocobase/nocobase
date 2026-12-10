import type { ServiceContainer } from '@nocobase/service-provider';
import { lazy } from 'react';

import {
  MAIL_INTEGRATION_CARDS,
  MAIL_INTEGRATION_PURPOSE,
} from '../../shared/integrations.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { connectMailboxAction } from './actions.js';

const title = (key: string) => ({
  key: `integrations.${key}`,
  ns: MAIL_PLUGIN_NS,
});

/**
 * What every kind of mail service shows on its service's card and page: that it is for mail, its services, and the
 * accounts connected through them.
 */
const shared = {
  purposes: [MAIL_INTEGRATION_PURPOSE],
  runs: false,
  entries: { title: title('services'), count: title('servicesCount') },
  usage: {
    title: title('accounts'),
    count: title('accountsCount'),
    warning: title('disableWarning'),
  },
} as const;

/**
 * Registers the settings forms of Gmail, Microsoft 365 and IMAP/SMTP services with the Integrations plugin, when the
 * application has it: its page then sets them up under System settings › Integrations, each on the card of the service
 * its credentials come from (Google, Microsoft, IMAP / SMTP). Without the plugin nothing is registered and Mail is as
 * it was.
 */
export async function registerMailIntegrationForms(
  container: ServiceContainer,
): Promise<void> {
  let integrations: typeof import('@nocobase/app-plugin-integrations/client');
  try {
    integrations = await import('@nocobase/app-plugin-integrations/client');
  } catch {
    return;
  }
  if (!container.has(integrations.integrationFormsToken)) return;
  const forms = container.resolve(integrations.integrationFormsToken);
  const load = () => import('./forms.js');
  // Each service's card ends with Connect my mailbox, opening Connect account on that service.
  const actions = (type: string) => ({
    extra: [connectMailboxAction(type, integrations.IntegrationActionLink)],
  });
  forms.register({
    ...shared,
    id: 'mail-gmail',
    family: MAIL_INTEGRATION_CARDS.gmail,
    title: title('gmail'),
    actions: actions('gmail'),
    Form: lazy(() => load().then((module) => ({ default: module.GmailForm }))),
  });
  forms.register({
    ...shared,
    id: 'mail-microsoft',
    family: MAIL_INTEGRATION_CARDS.microsoft,
    title: title('microsoft'),
    actions: actions('microsoft'),
    Form: lazy(() =>
      load().then((module) => ({ default: module.MicrosoftForm })),
    ),
  });
  forms.register({
    ...shared,
    id: 'mail-imap-smtp',
    family: MAIL_INTEGRATION_CARDS['imap-smtp'],
    title: title('imapSmtp'),
    actions: actions('imap-smtp'),
    defaultSettings: {
      imap: { port: 993, secure: true },
      smtp: { port: 465, secure: true },
    },
    Form: lazy(() =>
      load().then((module) => ({ default: module.ImapSmtpForm })),
    ),
  });
}
