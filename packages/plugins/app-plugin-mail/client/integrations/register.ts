import type { ServiceContainer } from '@nocobase/service-provider';
import { lazy } from 'react';

import { MAIL_PLUGIN_NS } from '../namespace.js';

const title = (key: string) => ({
  key: `integrations.${key}`,
  ns: MAIL_PLUGIN_NS,
});

/** What every kind of mail service shows on the Mail card and page: services, and the accounts connected through them. */
const shared = {
  family: 'mail',
  runs: false,
  purposes: ['mail'],
  entries: { title: title('services'), count: title('servicesCount') },
  usage: {
    title: title('accounts'),
    count: title('accountsCount'),
    warning: title('disableWarning'),
  },
} as const;

/**
 * Registers the settings forms of Gmail, Microsoft 365 and IMAP/SMTP services with the Integrations plugin, when the
 * application has it: its page then sets them up under System settings › Integrations › Mail. Without the plugin
 * nothing is registered and Mail is as it was.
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
  forms.register({
    ...shared,
    id: 'mail-gmail',
    title: title('gmail'),
    Form: lazy(() => load().then((module) => ({ default: module.GmailForm }))),
  });
  forms.register({
    ...shared,
    id: 'mail-microsoft',
    title: title('microsoft'),
    Form: lazy(() =>
      load().then((module) => ({ default: module.MicrosoftForm })),
    ),
  });
  forms.register({
    ...shared,
    id: 'mail-imap-smtp',
    title: title('imapSmtp'),
    defaultSettings: {
      imap: { port: 993, secure: true },
      smtp: { port: 465, secure: true },
    },
    Form: lazy(() =>
      load().then((module) => ({ default: module.ImapSmtpForm })),
    ),
  });
}
