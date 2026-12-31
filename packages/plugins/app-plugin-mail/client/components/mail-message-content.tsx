import { useState, type ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import type { MailMessage } from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';
import { MailTextBody } from './mail-text-body.js';
import { MailHtmlBody } from './mail-html-body.js';

interface MailMessageContentProps {
  readonly message: MailMessage;
  readonly title: string;
  /**
   * Whether an incomplete body offers to download it again, which only the account's owner can do. Without it, as on
   * another member's message, the body says it can be read after the owner's next synchronization.
   */
  readonly canRetry?: boolean;
  /** Which API serves the body's inline images; another member's message is read through `management`. */
  readonly scope?: 'personal' | 'management';
  /** Receives the message once a retry has downloaded its body, so its holder can show the new attachments too. */
  readonly onLoaded?: (message: MailMessage) => void;
}

export function MailMessageContent(
  props: MailMessageContentProps,
): ReactElement {
  if (
    props.message.contentStatus === 'deferred' ||
    props.message.contentStatus === 'failed'
  )
    return <IncompleteContent key={props.message.id} {...props} />;
  return props.message.html ? (
    <MailHtmlBody
      message={props.message}
      scope={props.scope}
      title={props.title}
    />
  ) : (
    <MailTextBody text={props.message.text ?? props.message.preview ?? ''} />
  );
}

function IncompleteContent({
  message,
  title,
  canRetry = true,
  scope,
  onLoaded,
}: MailMessageContentProps): ReactElement {
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [loaded, setLoaded] = useState<MailMessage>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const current = loaded?.id === message.id ? loaded : message;
  const incomplete =
    current.contentStatus === 'deferred' || current.contentStatus === 'failed';
  const retry = async (): Promise<void> => {
    setBusy(true);
    setError(false);
    try {
      const next = await mail.retryMessageContent(
        message.accountId,
        message.id,
      );
      setLoaded(next);
      onLoaded?.(next);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className='space-y-3'>
      {incomplete ? (
        <Alert role='status'>
          <AlertTitle>
            {current.contentError === 'IMAP_DETAIL_BODY_TOO_LARGE'
              ? t('content.tooLarge')
              : canRetry
                ? t(
                    current.contentStatus === 'deferred'
                      ? 'content.deferred'
                      : 'content.failed',
                  )
                : t('content.memberSyncPending', {
                    defaultValue:
                      'The body has not finished downloading. It can be read after the member’s next synchronization.',
                  })}
          </AlertTitle>
          {current.size !== undefined ? (
            <AlertDescription>
              {t('content.size', {
                size: (current.size / 1024 / 1024).toFixed(1),
              })}
            </AlertDescription>
          ) : null}
          {canRetry ? (
            <Button
              className='mt-1 w-fit'
              disabled={
                busy || current.contentError === 'IMAP_DETAIL_BODY_TOO_LARGE'
              }
              onClick={() => void retry()}
              variant='outline'
            >
              {t(busy ? 'content.loading' : 'content.retry')}
            </Button>
          ) : null}
          {error ? (
            <p className='text-destructive' role='alert'>
              {t('content.retryFailed')}
            </p>
          ) : null}
        </Alert>
      ) : null}
      {current.html ? (
        <MailHtmlBody message={current} scope={scope} title={title} />
      ) : (
        <MailTextBody text={current.text ?? current.preview ?? ''} />
      )}
    </div>
  );
}
