/**
 * A run that ended before its agent finished, in place of a one-line "stopped before answering": a red card that says
 * whether the reply was cut short or never started, why (the run's `runFailed` reason, such as the runtime going
 * offline), and offers to retry and to read the run's own record.
 */
import { useLocale } from '@nocobase/i18n/client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { AlertTriangleIcon, RotateCcwIcon } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import {
  useChatApi,
  useLiveRunEvents,
  type ModelFailureDetails,
  type ModelFailureReason,
} from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import { RunTranscriptRow } from '#components/agent-run-history';
import { ChatMarkdown } from './chat-markdown.js';
import { useChatTranslation, useTranscriptLabels } from './chat-i18n.js';

function renderMarkdown(text: string): ReactElement {
  return <ChatMarkdown content={text} />;
}

/** The run's own record, read when the person asks for it. */
function RunLog({ runId }: { readonly runId: string }): ReactElement {
  const { t } = useChatTranslation();
  const { locale } = useLocale();
  const labels = useTranscriptLabels();
  const events = useLiveRunEvents(runId);
  return (
    <ol
      aria-label={t('chat.failure.log')}
      className='mt-2 max-h-80 overflow-y-auto rounded-md border bg-background p-2'
      data-chat-run-log={runId}
    >
      {events.length ? (
        events.map((event) => (
          <RunTranscriptRow
            key={event.seq}
            event={event}
            renderMarkdown={renderMarkdown}
            locale={locale}
            labels={labels}
          />
        ))
      ) : (
        <li className='text-xs text-muted-foreground'>{labels.empty}</li>
      )}
    </ol>
  );
}

export interface RunFailureCardProps {
  readonly runId?: string;
  /** Why the run ended (`FailureReason`); null when the server does not know. */
  readonly reason: string | null;
  readonly modelReason?: ModelFailureReason;
  readonly modelDetails?: {
    readonly conversationId: string;
    readonly messageId: string;
  };
  /** Whether the reply had begun: "Reply interrupted" rather than "could not start replying". */
  readonly started: boolean;
  /** Starts the run again with its own input; absent when that is not possible now. */
  readonly onRetry?: () => Promise<void>;
  /** No retry can carry the message over (the agent may have had it): say to send it again. */
  readonly sendAgain?: boolean;
}

function ProviderDetails({
  conversationId,
  messageId,
}: NonNullable<RunFailureCardProps['modelDetails']>): ReactElement | null {
  const { t } = useChatTranslation();
  const { can } = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  });
  const api = useChatApi();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<ModelFailureDetails | 'error'>();
  useEffect(() => {
    if (!open || !can) return;
    const request = new AbortController();
    void api
      .modelFailureDetails(conversationId, messageId, request.signal)
      .then(
        (result) => {
          if (!request.signal.aborted) setDetails(result);
        },
        () => {
          if (!request.signal.aborted) setDetails('error');
        },
      );
    return () => request.abort();
  }, [api, can, conversationId, messageId, open]);
  if (!can) return null;
  return (
    <div className='mt-2'>
      <Button
        size='sm'
        variant='ghost'
        aria-expanded={open}
        onClick={() => {
          setDetails(undefined);
          setOpen(!open);
        }}
      >
        {t('chat.failure.details')}
      </Button>
      {open && (
        <div className='mt-1 space-y-1 text-xs text-muted-foreground'>
          {details === 'error' ? (
            <p role='status'>{t('chat.failure.detailsUnavailable')}</p>
          ) : details === undefined ? (
            <p role='status'>{t('chat.failure.detailsLoading')}</p>
          ) : (
            <>
              {details.code && (
                <p>{t('chat.failure.providerCode', { code: details.code })}</p>
              )}
              {details.status && (
                <p>
                  {t('chat.failure.providerStatus', { status: details.status })}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function RunFailureCard({
  runId,
  reason,
  modelReason,
  modelDetails,
  started,
  onRetry,
  sendAgain = false,
}: RunFailureCardProps): ReactElement {
  const { t } = useChatTranslation();
  const [log, setLog] = useState(false);
  const [retry, setRetry] = useState<'idle' | 'busy' | 'failed'>('idle');
  return (
    <div
      role='alert'
      className='rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm dark:border-red-900/70 dark:bg-red-950/30'
      data-chat-part='run-failure'
      data-reason={reason ?? undefined}
    >
      <p className='flex items-center gap-1.5 font-medium text-destructive'>
        <AlertTriangleIcon aria-hidden='true' className='size-4 shrink-0' />
        {t(started ? 'chat.failure.interrupted' : 'chat.failure.notStarted')}
      </p>
      {modelReason || reason || runId || onRetry ? (
        <p className='mt-0.5 text-xs text-muted-foreground'>
          {modelReason
            ? t(`chat.failure.model.${modelReason}`)
            : reason
              ? t(`failures.${reason}`)
              : t('chat.failure.generic')}
        </p>
      ) : null}
      {sendAgain ? (
        <p className='mt-1 text-xs text-muted-foreground' data-send-again>
          {t('chat.failure.sendAgain')}
        </p>
      ) : null}
      {onRetry || runId ? (
        <div className='mt-2 flex flex-wrap gap-2'>
          {onRetry ? (
            <Button
              size='sm'
              variant='outline'
              disabled={retry === 'busy'}
              onClick={() => {
                setRetry('busy');
                onRetry().then(
                  () => setRetry('idle'),
                  () => setRetry('failed'),
                );
              }}
            >
              <RotateCcwIcon data-icon='inline-start' />
              {t('chat.failure.retry')}
            </Button>
          ) : null}
          {runId ? (
            <Button
              size='sm'
              variant='ghost'
              className='text-muted-foreground'
              aria-expanded={log}
              onClick={() => setLog((shown) => !shown)}
            >
              {t(log ? 'chat.failure.hideLog' : 'chat.failure.log')}
            </Button>
          ) : null}
        </div>
      ) : null}
      {retry === 'failed' ? (
        <p className='mt-1.5 text-xs text-destructive' data-retry-failed>
          {t('chat.failure.retryFailed')}
        </p>
      ) : null}
      {log && runId ? <RunLog runId={runId} /> : null}
      {modelDetails ? (
        <ProviderDetails key={modelDetails.messageId} {...modelDetails} />
      ) : null}
    </div>
  );
}
