/**
 * The one card a failed answer shows: what stopped it, in the provider's own words when it gave any, with what can be
 * done next. The conversation offers its actions on its latest failure only (`FailureActionsContext`).
 */
import { useChatTranslation } from './chat-i18n.js';
import { CircleAlertIcon } from 'lucide-react';
import {
  Component,
  useContext,
  type ReactElement,
  type ReactNode,
} from 'react';

import { useCan } from '@nocobase/app-plugin-authorization/client';
import { Link } from 'react-router';

import { Button } from '../components/ui/button.js';
import { FailureActionsContext } from './failure-actions.js';

export function FailureCard({
  messageId,
  detail,
}: {
  readonly messageId: string;
  readonly detail?: string;
}): ReactElement {
  const { t } = useChatTranslation();
  const actions = useContext(FailureActionsContext);
  const current = actions.messageId === messageId;
  return (
    <div
      role='alert'
      data-chat-failure=''
      className='flex gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm'
    >
      <CircleAlertIcon
        className='mt-0.5 size-4 shrink-0 text-destructive'
        aria-hidden='true'
      />
      <div className='min-w-0 flex-1 space-y-1.5'>
        <p className='font-medium'>{t('chat.failure.title')}</p>
        <p className='break-words text-muted-foreground'>
          {detail ?? t('chat.failure.unknown')}
        </p>
        {current &&
        (actions.onResend || actions.onSwitchAgent || actions.servicesHref) ? (
          <div className='flex flex-wrap gap-2 pt-1'>
            {actions.onResend ? (
              <Button size='sm' variant='outline' onClick={actions.onResend}>
                {t('chat.failure.resend')}
              </Button>
            ) : null}
            {actions.onSwitchAgent ? (
              <Button
                size='sm'
                variant='outline'
                onClick={actions.onSwitchAgent}
              >
                {t('chat.failure.switchAgent')}
              </Button>
            ) : null}
            {actions.servicesHref ? (
              <PermissionBoundary>
                <ServicesLink href={actions.servicesHref} />
              </PermissionBoundary>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** "Check model services", for a manager of model services only. */
function ServicesLink({
  href,
}: {
  readonly href: string;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const canManage = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  return canManage ? (
    <Button
      size='sm'
      variant='ghost'
      nativeButton={false}
      render={<Link to={href} />}
    >
      {t('chat.failure.checkServices')}
    </Button>
  ) : null;
}

/** Renders nothing where permissions cannot be read (a conversation shown outside the application). */
class PermissionBoundary extends Component<
  { readonly children: ReactNode },
  { readonly failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
