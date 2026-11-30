/**
 * An answer that failed at the model service, as one card: what the service said (its status and message, redacted,
 * when it gave one) or a general line, then sending again, sending the message to another agent, and, for who manages
 * the model services, a link to them; anyone else is asked to tell an administrator.
 */
import { ClientApplicationContext } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useChatModels } from '@nocobase/app-plugin-agents/client/chat';
import {
  CircleAlertIcon,
  ExternalLinkIcon,
  RefreshCwIcon,
  RotateCcwIcon,
} from 'lucide-react';
import { useContext, type ReactElement } from 'react';
import { Link } from 'react-router';

import { Button, buttonVariants } from '#components/ui/button';

import { useChatTranslation } from './chat-i18n.js';
import { useFailureActions } from './failure-actions.js';

const MODELS_ROUTE_ID = '@nocobase/app-plugin-agents:models';

export function FailureCard({
  params,
  messageId,
}: {
  readonly params?: Readonly<Record<string, string>> | undefined;
  /** The answer's message: only the conversation's last answer offers to send again. */
  readonly messageId: string;
}): ReactElement {
  const { t } = useChatTranslation();
  const actions = useFailureActions();
  const latest = actions.messageId === messageId;
  const app = useContext(ClientApplicationContext);
  const manages = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  const modelsPage =
    !app ||
    app.runtime.routes.some(function visit(route): boolean {
      return route.id === MODELS_ROUTE_ID || !!route.children?.some(visit);
    });
  const detail = params?.detail;
  const serviceName = params?.modelService ?? '';
  // The service's title as the administrator named it, read only when there is a detail to name it in.
  const service =
    useChatModels(!!detail).data?.find((item) => item.name === serviceName)
      ?.title || serviceName;
  return (
    <div
      role='alert'
      className='flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm'
      data-testid='chat-failure-card'
    >
      <p className='flex items-center gap-2 font-medium text-destructive'>
        <CircleAlertIcon className='size-4 shrink-0' aria-hidden='true' />
        {t('chat.panel.failure.title')}
      </p>
      <p className='text-foreground wrap-anywhere'>
        {detail
          ? t('chat.panel.failure.detail', {
              service,
              detail,
            })
          : t('chat.panel.failure.generic')}
      </p>
      {latest ? (
        <div className='flex flex-wrap items-center gap-2'>
          {actions.switchAgent ? (
            <Button variant='outline' size='sm' onClick={actions.switchAgent}>
              <RefreshCwIcon data-icon='inline-start' />
              {t('chat.panel.failure.switchAgent')}
            </Button>
          ) : null}
          {actions.retry ? (
            <Button variant='ghost' size='sm' onClick={actions.retry}>
              <RotateCcwIcon data-icon='inline-start' />
              {t('chat.panel.failure.retry')}
            </Button>
          ) : null}
          {manages && modelsPage ? (
            <>
              <Link
                to='/settings/models'
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                <ExternalLinkIcon data-icon='inline-start' />
                {t('chat.panel.failure.checkService')}
              </Link>
              <span className='text-xs text-muted-foreground'>
                {t('chat.panel.failure.adminOnly')}
              </span>
            </>
          ) : (
            <span className='text-xs text-muted-foreground'>
              {t('chat.panel.failure.askAdmin')}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
