/**
 * How a reply ended when it did not finish, said once, in the reply's own place: a white card whose icon alone carries
 * the state's color — failed (red), its result not confirmed (amber), cancelled (grey) or paused at its step limit
 * (the primary color) — with a short title, what it
 * means, the original error behind "View details" when there is one, and, on the conversation's latest turn only, what
 * to do next. `RunFailureCard` is a Runner run's failure (its `runFailed` reason, a retry and the run's own record) in
 * the same card.
 */
import { copyText } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import {
  ChevronDownIcon,
  CircleAlertIcon,
  CirclePauseIcon,
  PlayIcon,
  CircleXIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import {
  useChatApi,
  useLiveRunEvents,
  type ModelFailureDetails,
} from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import { cn } from 'cn';
import { RunTranscriptRow } from '#components/agent-run-history';
import { ChatMarkdown } from './chat-markdown.js';
import { useChatTranslation, useTranscriptLabels } from './chat-i18n.js';

/**
 * How a reply ended without finishing: it failed, its result is not confirmed, it was cancelled, or it paused at its
 * turn's step limit with its progress kept.
 */
export type ReplyStatus = 'failed' | 'unknown' | 'cancelled' | 'paused';

const icons: Record<ReplyStatus, { icon: LucideIcon; className: string }> = {
  failed: { icon: CircleAlertIcon, className: 'text-destructive' },
  unknown: {
    icon: TriangleAlertIcon,
    className: 'text-amber-600 dark:text-amber-400',
  },
  cancelled: { icon: CircleXIcon, className: 'text-muted-foreground' },
  paused: { icon: CirclePauseIcon, className: 'text-primary' },
};

/** A toggle that reads like a quiet link: "View details", "View run log". */
function Disclosure({
  open,
  onToggle,
  children,
}: {
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <button
      type='button'
      className='mt-1.5 inline-flex items-center gap-1 rounded-sm text-xs text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
      aria-expanded={open}
      onClick={onToggle}
    >
      {children}
      <ChevronDownIcon
        aria-hidden='true'
        className={cn('size-3 transition-transform', open && 'rotate-180')}
      />
    </button>
  );
}

/** The original error, as it came, with a way to copy it. */
function ErrorDetail({ text }: { readonly text: string }): ReactElement {
  const { t } = useChatTranslation();
  const [copied, setCopied] = useState(false);
  return (
    <div
      className='mt-1.5 flex min-w-0 items-start gap-2 rounded-md bg-muted px-2 py-1.5'
      data-reply-status-detail
    >
      <pre className='min-w-0 flex-1 font-mono text-xs whitespace-pre-wrap text-muted-foreground wrap-anywhere'>
        {text}
      </pre>
      <Button
        type='button'
        size='xs'
        variant='outline'
        className='shrink-0'
        onClick={() => {
          void copyText(text).then((done) => setCopied(done));
        }}
      >
        {t(copied ? 'chat.code.copied' : 'chat.code.copy')}
      </Button>
    </div>
  );
}

export function ProviderDetails({
  conversationId,
  messageId,
}: {
  readonly conversationId: string;
  readonly messageId: string;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const api = useChatApi();
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<ModelFailureDetails | 'error'>();
  useEffect(() => {
    if (!open) return;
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
  }, [api, conversationId, messageId, open]);
  return (
    <div>
      <Disclosure
        open={open}
        onToggle={() => {
          setDetails(undefined);
          setOpen((shown) => !shown);
        }}
      >
        {t(open ? 'chat.failure.hideDetails' : 'chat.failure.details')}
      </Disclosure>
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

export interface ReplyStatusCardProps {
  readonly status: ReplyStatus;
  /** What it means for the person: the reason in their language, else the reminder to check before sending again. */
  readonly description: ReactNode;
  /** The original error; shown behind "View details" and copyable. */
  readonly detail?: string | null;
  /** What to do next, only on the conversation's latest turn. */
  readonly actions?: ReactNode;
  /** More the card can open, such as a run's record. */
  readonly children?: ReactNode;
  readonly className?: string;
}

/** One card for a reply that did not finish; replies, Runner runs and an unconfirmed turn all use it. */
export function ReplyStatusCard({
  status,
  description,
  detail,
  actions,
  children,
  className,
}: ReplyStatusCardProps): ReactElement {
  const { t } = useChatTranslation();
  const [open, setOpen] = useState(false);
  const { icon: Icon, className: tone } = icons[status];
  return (
    <div
      role={status === 'cancelled' || status === 'paused' ? 'status' : 'alert'}
      className={cn(
        'flex min-w-0 gap-2.5 rounded-lg border bg-card px-3.5 py-3 text-sm text-card-foreground',
        className,
      )}
      data-chat-part='reply-status'
      data-status={status}
    >
      <Icon aria-hidden='true' className={cn('mt-0.5 size-4 shrink-0', tone)} />
      <div className='min-w-0 flex-1'>
        <p className='font-medium'>{t(`chat.failure.${status}`)}</p>
        <p className='mt-1 text-[13px] leading-relaxed text-muted-foreground wrap-anywhere'>
          {description}
        </p>
        {detail ? (
          <>
            <Disclosure open={open} onToggle={() => setOpen((shown) => !shown)}>
              {t(open ? 'chat.failure.hideDetails' : 'chat.failure.details')}
            </Disclosure>
            {open ? <ErrorDetail text={detail} /> : null}
          </>
        ) : null}
        {children}
        {actions ? (
          <div className='mt-2.5 flex flex-wrap gap-2'>{actions}</div>
        ) : null}
      </div>
    </div>
  );
}

/** Send the person's last message again. */
export function ResendAction({
  onClick,
  disabled,
  variant = 'outline',
}: {
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly variant?: 'outline' | 'ghost';
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <Button
      type='button'
      size='sm'
      variant={variant}
      disabled={disabled}
      onClick={onClick}
    >
      <RotateCcwIcon data-icon='inline-start' />
      {t('chat.failure.resend')}
    </Button>
  );
}

/** Let a reply paused at its step limit go on from the tool results it already has. */
export function ContinueAction({
  onClick,
  disabled,
}: {
  readonly onClick: () => void;
  readonly disabled?: boolean;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <Button
      type='button'
      size='sm'
      variant='outline'
      disabled={disabled}
      onClick={onClick}
    >
      <PlayIcon data-icon='inline-start' />
      {t('chat.failure.continue')}
    </Button>
  );
}

/** Read the saved messages again, to see what the reply actually did. */
export function RefreshHistoryAction({
  onClick,
}: {
  readonly onClick: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <Button type='button' size='sm' variant='outline' onClick={onClick}>
      <RefreshCwIcon data-icon='inline-start' />
      {t('chat.refreshHistory')}
    </Button>
  );
}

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
      className='mt-1.5 max-h-80 overflow-y-auto rounded-md border bg-background p-2'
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
  readonly runId: string;
  /** Why the run ended (`FailureReason`); null when the server does not know. */
  readonly reason: string | null;
  /** Starts the run again with its own input; absent when that is not possible now. */
  readonly onRetry?: () => Promise<void>;
  /** No retry can carry the message over (the agent may have had it): say to send it again. */
  readonly sendAgain?: boolean;
}

/** A Runner run that ended before its agent finished. */
export function RunFailureCard({
  runId,
  reason,
  onRetry,
  sendAgain = false,
}: RunFailureCardProps): ReactElement {
  const { t } = useChatTranslation();
  const [log, setLog] = useState(false);
  const [retry, setRetry] = useState<'idle' | 'busy' | 'failed'>('idle');
  return (
    <div data-chat-part='run-failure' data-reason={reason ?? undefined}>
      <ReplyStatusCard
        status='failed'
        description={
          <>
            {reason ? `${t(`failures.${reason}`)} ` : null}
            {t('chat.failure.check')}
            {sendAgain ? (
              <span className='block' data-send-again>
                {t('chat.failure.sendAgain')}
              </span>
            ) : null}
          </>
        }
        actions={
          onRetry ? (
            <Button
              type='button'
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
          ) : null
        }
      >
        <Disclosure open={log} onToggle={() => setLog((shown) => !shown)}>
          {t(log ? 'chat.failure.hideLog' : 'chat.failure.log')}
        </Disclosure>
        {log ? <RunLog runId={runId} /> : null}
        {retry === 'failed' ? (
          <p className='mt-1.5 text-xs text-destructive' data-retry-failed>
            {t('chat.failure.retryFailed')}
          </p>
        ) : null}
      </ReplyStatusCard>
    </div>
  );
}
