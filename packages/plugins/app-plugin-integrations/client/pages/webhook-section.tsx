import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { IntegrationWebhookSectionProps } from '@nocobase/integrations/client';
import { cn } from 'cn';
import { Loader2Icon } from 'lucide-react';
import { useCallback, type ReactElement, type ReactNode } from 'react';

import { IntegrationCopyField } from '../components/copy-field.js';
import { Button } from '../components/ui/button.js';
import { INTEGRATIONS_NS } from '../constants.js';
import type { ConnectionView } from '../types.js';
import { useLoad } from './connection-utils.js';

export interface ConnectionWebhookView {
  readonly supported: boolean;
  readonly path: string;
  readonly lastReceivedAt: string | null;
  readonly pending: number;
  readonly failed: number;
  readonly lastError: string | null;
}

/**
 * Where the integration sends its webhooks; what its inbox holds shows with the runs. An integration form whose definition sets `webhookInForm` places it itself, with the secrets the webhook is signed or
 * verified with as its children, so the address and its secrets read as one; before the connection is saved it says
 * the address follows.
 */
export function IntegrationWebhookSection({
  connection,
  children,
  description,
  className,
}: IntegrationWebhookSectionProps): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  // Set apart from the fields above by a rule, unless it opens the card.
  return (
    <section
      className={cn(
        'flex flex-col gap-4 border-t pt-5 first:border-t-0 first:pt-0',
        className,
      )}
    >
      <div className='flex flex-col gap-1'>
        <h3 className='text-base font-medium'>{t('webhook.title')}</h3>
        <p className='text-sm text-muted-foreground'>
          {description ?? t('webhook.description')}
        </p>
      </div>
      {connection ? (
        <WebhookInbox connection={connection}>{children}</WebhookInbox>
      ) : (
        <div className={WEBHOOK_FIELDS}>
          <div className='flex flex-col gap-2'>
            <span className='text-sm font-medium'>{t('webhook.address')}</span>
            <p className='text-sm text-muted-foreground'>
              {t('webhook.addressLater')}
            </p>
          </div>
          {children}
        </div>
      )}
    </section>
  );
}

/** The address and the webhook's own fields, two to a row on a wide screen, like the form's fields above. */
const WEBHOOK_FIELDS = 'grid items-start gap-x-6 gap-y-4 md:grid-cols-2';

/** A saved connection's webhook address beside its fields. */
function WebhookInbox({
  connection,
  children,
}: {
  readonly connection: ConnectionView;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const load = useCallback(
    () =>
      api.request<{ data: ConnectionWebhookView }>({
        path: `integrations/connections/${encodeURIComponent(connection.id)}/webhook`,
      }),
    [api, connection.id],
  );
  const webhook = useLoad(load);
  const data = webhook.data?.data;
  const address = data ? `${window.location.origin}${data.path}` : '';
  // The secrets stay editable whatever happens to the address beside them.
  return (
    <div className={WEBHOOK_FIELDS}>
      <div className='flex min-w-0 flex-col gap-2'>
        <span className='text-sm font-medium'>{t('webhook.address')}</span>
        {webhook.error ? (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            {t('webhook.loadFailed')}
            <Button variant='outline' size='sm' onClick={webhook.reload}>
              {t('actions.retry')}
            </Button>
          </div>
        ) : !data ? (
          <Loader2Icon className='size-4 animate-spin' />
        ) : (
          <IntegrationCopyField value={address} label={t('webhook.address')} />
        )}
      </div>
      {children}
    </div>
  );
}

export type { IntegrationWebhookSectionProps };
