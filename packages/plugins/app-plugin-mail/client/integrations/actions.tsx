import type {
  IntegrationActionLinkProps,
  IntegrationActionProps,
} from '@nocobase/app-plugin-integrations/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ComponentType, ReactElement } from 'react';

import { mailAccountsConnectPath } from '../../shared/paths.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

/**
 * Connect my mailbox, at the foot of a mail service's card on the Integrations page: once the service is saved and
 * enabled, on the page or in config.yml, a link to the personal Mail accounts page with Connect account open on it.
 * Readers see it too, since connecting their own mailbox needs no right to change the service.
 */
export function connectMailboxAction(
  type: string,
  Link: ComponentType<IntegrationActionLinkProps>,
): ComponentType<IntegrationActionProps> {
  return function ConnectMailbox({
    saved,
    enabled,
    name,
  }: IntegrationActionProps): ReactElement | null {
    const { t } = useTranslation(MAIL_PLUGIN_NS);
    if (!saved || !enabled || !name) return null;
    return (
      <Link to={mailAccountsConnectPath({ type, name })}>
        {t('integrations.connectMailbox')}
      </Link>
    );
  };
}
