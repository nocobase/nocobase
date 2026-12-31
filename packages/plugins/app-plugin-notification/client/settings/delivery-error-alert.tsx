import { cn } from 'cn';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { isNotificationTarget } from '@nocobase/notification/shared';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert.js';
import type { NotificationDeliveryError } from '../notification-client.js';
import { useNotificationText } from '../text.js';
import { deliveryErrorText } from './delivery-error.js';

/** A delivery's error: its code and cause, then how to fix it and the page that does when the channel type says so. */
export function DeliveryErrorAlert({
  error,
  failed,
  onNavigate,
}: {
  readonly error: NotificationDeliveryError;
  /** Whether it failed for certain; an outcome that may still change is a warning. */
  readonly failed: boolean;
  /** Called when the link is followed, to close a dialog the alert is shown in. */
  readonly onNavigate?: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const { code, action } = error;
  const link =
    error.link && isNotificationTarget({ type: 'route', path: error.link.path })
      ? error.link
      : undefined;
  return (
    <Alert
      variant={failed ? 'destructive' : 'default'}
      className={cn(
        failed
          ? 'border-destructive/30 bg-destructive/5'
          : 'border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)',
      )}
    >
      <TriangleAlertIcon />
      <AlertTitle className='min-w-0 break-words'>
        {code ? (
          <code className='mr-1.5 text-xs font-normal break-all'>{code}</code>
        ) : null}
        {deliveryErrorText(t, error)}
      </AlertTitle>
      {action || link ? (
        <AlertDescription className='col-start-2 mt-1 min-w-0 space-y-0.5 break-words text-foreground! md:text-wrap'>
          {action ? (
            <>
              <p className='mb-0! font-medium'>{t('deliveries.howToFix')}</p>
              <p className='mb-0!'>{action}</p>
            </>
          ) : null}
          {link ? (
            <Link
              className='inline-block font-medium'
              to={link.path}
              onClick={onNavigate}
            >
              {link.text}
            </Link>
          ) : null}
        </AlertDescription>
      ) : null}
    </Alert>
  );
}
