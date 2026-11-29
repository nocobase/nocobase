/**
 * The one card a failed answer shows: what stopped it, in the provider's own words when it gave any, with what can be
 * done next. The conversation offers its actions on its latest failure only (`FailureActionsContext`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon } from 'lucide-react';
import { useContext, type ReactElement } from 'react';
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
  const { t } = useTranslation();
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
        {current && (actions.onResend || actions.servicesHref) ? (
          <div className='flex flex-wrap gap-2 pt-1'>
            {actions.onResend ? (
              <Button size='sm' variant='outline' onClick={actions.onResend}>
                {t('chat.failure.resend')}
              </Button>
            ) : null}
            {actions.servicesHref ? (
              <Button
                size='sm'
                variant='ghost'
                nativeButton={false}
                render={<Link to={actions.servicesHref} />}
              >
                {t('chat.failure.checkServices')}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
