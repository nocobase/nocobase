import { copyText, useToaster } from '@nocobase/app-client';
import { cn } from 'cn';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  CopyIcon,
  FileTextIcon,
  InfoIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { Spinner } from '../components/ui/spinner.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import { useNotificationChannelTypes } from '../extensions.js';
import { failureMessage, useNotificationText } from '../text.js';
import type {
  NotificationChannelTypeInfo,
  NotificationChannelView,
  NotificationDeliverySettings,
  NotificationSettingsApi,
} from './api.js';
import {
  CHANNEL_GUIDES,
  GUIDE_HIDDEN_TYPES,
  RETRY_GUIDE,
  genericGuide,
} from './channel-guide.js';
import {
  useCanManageNotifications,
  type Loaded,
  useSettingsApi,
} from './hooks.js';
import { useChannelTypeDisplay } from './channel-display.js';
import { ChannelTypeIcon, EmptyState, LoadState, ToneBadge } from './shared.js';

type ChannelsData = Awaited<ReturnType<NotificationSettingsApi['channels']>>;

/**
 * The channels in `notification.channels`, read only: each one's type, problems and last 24 hours, its configuration
 * in a dialog, a guide to changing it in `config.yml`, and a test send to the administrator alone.
 */
export function ChannelsTab({
  onShowDeliveries,
  onShowTest,
  loaded,
  reload,
}: {
  readonly loaded: Loaded<ChannelsData>;
  /** Opens the delivery log at a test send, after the test dialog. */
  readonly onShowTest: (channel: string, id: string) => void;
  /** Loads the channels again, such as for the counts after a test send. */
  readonly reload: () => void;
  /** Opens the delivery log filtered to one channel's failures. */
  readonly onShowDeliveries: (channel: string) => void;
}): ReactElement {
  const { t } = useNotificationText();
  const canManage = useCanManageNotifications();
  const [guide, setGuide] = useState<string | null>(null);
  const [viewing, setViewing] = useState<NotificationChannelView | null>(null);
  const [testing, setTesting] = useState<NotificationChannelView | null>(null);
  if (loaded.state !== 'ready')
    return <LoadState loaded={loaded} onRetry={reload} />;
  const { data: channels, meta } = loaded.data;
  const onlyBuiltIn = channels.every(
    (channel) => channel.channelType === 'in-app',
  );
  return (
    <div className='min-w-0 space-y-4'>
      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
        <h2 className='text-sm font-semibold'>
          {t('channels.configured')}{' '}
          <span className='font-normal text-muted-foreground tabular-nums'>
            {channels.length}
          </span>
        </h2>
        <p className='text-xs text-muted-foreground'>
          {t('channels.configuredHint')}
        </p>
      </div>
      {channels.length ? (
        <ul
          aria-label={t('channels.title')}
          className='divide-y overflow-hidden rounded-lg border'
        >
          {channels.map((channel) => (
            <ChannelRow
              key={channel.name}
              channel={channel}
              canManage={canManage}
              onFailures={() => onShowDeliveries(channel.name)}
              onView={() => setViewing(channel)}
              onTest={() => setTesting(channel)}
            />
          ))}
        </ul>
      ) : null}
      {onlyBuiltIn ? (
        <EmptyState
          title={t('channels.emptyTitle')}
          action={
            <Button variant='outline' size='sm' onClick={() => setGuide('')}>
              <FileTextIcon aria-hidden />
              {t('channels.howToAdd')}
            </Button>
          }
        >
          {t('channels.emptyHint')}
        </EmptyState>
      ) : null}
      <RetryFooter
        delivery={meta.delivery}
        onGuide={onlyBuiltIn ? undefined : () => setGuide('')}
      />
      {guide !== null && (
        <ChannelGuide
          channelTypes={meta.channelTypes}
          channels={channels}
          initial={guide}
          onClose={() => setGuide(null)}
        />
      )}
      <ChannelConfigDialog
        channel={viewing}
        onClose={() => setViewing(null)}
        onGuide={(type) => {
          setViewing(null);
          setGuide(type);
        }}
      />
      <TestDialog
        key={testing?.name ?? 'closed'}
        channel={testing}
        onSent={reload}
        onShowTest={onShowTest}
        onClose={() => setTesting(null)}
      />
    </div>
  );
}

/** Why a channel cannot send a test, or `undefined` when it can. */
function testBlocker(
  channel: NotificationChannelView,
  t: (key: string) => string,
): string | undefined {
  if (!channel.enabled) return t('channels.testDisabled');
  const blocking = channel.issues?.find((issue) => issue.blocksTest);
  if (blocking) return blocking.message;
  if (!channel.testable) return t('channels.testUnsupported');
  return undefined;
}

function ChannelRow({
  channel,
  canManage,
  onFailures,
  onView,
  onTest,
}: {
  readonly channel: NotificationChannelView;
  readonly canManage: boolean;
  readonly onFailures: () => void;
  readonly onView: () => void;
  readonly onTest: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const display = useChannelTypeDisplay();
  const { accepted, failed, pending, unknown } = channel.last24h;
  const issues = channel.enabled ? (channel.issues ?? []) : [];
  const blocker = testBlocker(channel, t);
  return (
    <li
      data-disabled={channel.enabled ? undefined : 'true'}
      className='grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-2 px-4 py-3 text-sm data-[disabled=true]:bg-muted/40 sm:grid-cols-[auto_1fr_auto_auto] sm:items-center'
    >
      <span
        aria-hidden
        className={cn(
          'flex size-9 items-center justify-center rounded-lg border bg-background',
          !channel.enabled && 'text-muted-foreground',
        )}
      >
        <ChannelTypeIcon channel={channel} className='size-4' />
      </span>
      <div className='min-w-0 space-y-1'>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          <Button
            variant='link'
            className={cn(
              'h-auto p-0 text-sm font-semibold text-foreground',
              !channel.enabled && 'text-muted-foreground',
            )}
            aria-label={t('channels.viewConfig', {
              channel: display.typeName(channel),
            })}
            onClick={onView}
          >
            {display.typeName(channel)}
          </Button>
          <code className='text-xs break-all text-muted-foreground'>
            {channel.name}
          </code>
          {!channel.enabled ? (
            <ToneBadge>{t('channels.disabled')}</ToneBadge>
          ) : issues.length ? (
            <ToneBadge tone='warning'>
              <TriangleAlertIcon aria-hidden />
              {t('channels.attention')}
            </ToneBadge>
          ) : null}
          {channel.channelType === 'in-app' ? (
            <ToneBadge tone='info'>{t('channels.builtinBadge')}</ToneBadge>
          ) : null}
          {channel.enabled ? (
            <ToneBadge>
              {t(
                channel.reachesUsers
                  ? 'channels.reachesUsers'
                  : 'channels.groupOnly',
              )}
            </ToneBadge>
          ) : null}
        </div>
        {issues.map((issue) => (
          <p
            key={issue.message}
            className='flex gap-1.5 text-xs text-(--status-warning)'
          >
            <CircleAlertIcon aria-hidden className='mt-0.5 size-3.5 shrink-0' />
            <span>{issue.message}</span>
          </p>
        ))}
      </div>
      <div className='col-span-2 col-start-2 row-start-2 text-xs sm:col-span-1 sm:col-start-auto sm:row-start-auto sm:text-right'>
        {channel.enabled ? (
          <>
            <p>
              <span className='text-muted-foreground'>
                {t('channels.columns.last24h')}
              </span>{' '}
              {t('channels.acceptedLabel')}{' '}
              <span className='font-semibold tabular-nums'>{accepted}</span>
            </p>
            <p className='flex flex-wrap gap-x-2 sm:justify-end'>
              {failed > 0 ? (
                <Button
                  variant='link'
                  size='sm'
                  className='h-auto p-0 text-xs text-destructive'
                  onClick={onFailures}
                >
                  {t('channels.failedCount', { count: failed })}
                  <ArrowRightIcon aria-hidden />
                </Button>
              ) : null}
              {pending > 0 ? (
                <span className='text-(--status-warning)'>
                  {t('channels.pendingCount', { count: pending })}
                </span>
              ) : null}
              {unknown > 0 ? (
                <span className='text-(--status-warning)'>
                  {t('channels.unknownCount', { count: unknown })}
                </span>
              ) : null}
              {!failed && !pending && !unknown ? (
                <span className='text-muted-foreground'>
                  {t('channels.noFailures')}
                </span>
              ) : null}
            </p>
          </>
        ) : (
          <span className='text-muted-foreground'>—</span>
        )}
      </div>
      {canManage ? (
        <div className='col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto'>
          {/* A disabled button takes no pointer events, so its wrapper carries the reason. */}
          <span title={blocker} className='inline-flex'>
            <Button
              variant='outline'
              size='sm'
              disabled={blocker !== undefined}
              aria-label={
                blocker
                  ? `${t('channels.test')}: ${blocker}`
                  : t('channels.testTitle', { channel: channel.name })
              }
              onClick={onTest}
            >
              {t('channels.test')}
            </Button>
          </span>
        </div>
      ) : null}
    </li>
  );
}

function RetryFooter({
  delivery,
  onGuide,
}: {
  readonly delivery: NotificationDeliverySettings;
  readonly onGuide: (() => void) | undefined;
}): ReactElement {
  const { t } = useNotificationText();
  const { maxAttempts, intervalMs, configured } = delivery.retry;
  return (
    <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3 text-sm'>
      <p className='flex flex-wrap items-center gap-x-2 gap-y-1'>
        <RotateCcwIcon aria-hidden className='size-4 text-muted-foreground' />
        <span>
          {maxAttempts <= 1
            ? t('channels.delivery.noRetry')
            : t('channels.delivery.retryValue', {
                count: maxAttempts,
                seconds: intervalMs / 1000,
              })}
        </span>
        <ToneBadge>
          {t(configured ? 'channels.fromConfig' : 'channels.fromDefault')}
        </ToneBadge>
      </p>
      {onGuide ? (
        <Button variant='outline' size='sm' onClick={onGuide}>
          <FileTextIcon aria-hidden />
          {t('channels.guideTitle')}
        </Button>
      ) : null}
    </div>
  );
}

/** A channel's configuration, read only: what it is, its settings with secrets shown only as set or not. */
function ChannelConfigDialog({
  channel,
  onClose,
  onGuide,
}: {
  readonly channel: NotificationChannelView | null;
  readonly onClose: () => void;
  readonly onGuide: (type: string) => void;
}): ReactElement {
  const { t, text } = useNotificationText();
  const display = useChannelTypeDisplay();
  const rows: { label: string; value: ReactElement | string }[] = channel
    ? [
        {
          label: t('channels.config.name'),
          value: <code className='break-all'>{channel.name}</code>,
        },
        {
          label: t('channels.config.type'),
          value: (
            <span className='flex flex-wrap items-baseline gap-x-2'>
              {display.typeName(channel)}
              <code className='text-xs text-muted-foreground'>
                {channel.type}
              </code>
            </span>
          ),
        },
        {
          label: t('channels.config.status'),
          value: t(
            channel.enabled
              ? 'channels.config.enabled'
              : 'channels.config.disabled',
          ),
        },
        {
          label: t('channels.config.audience'),
          // A disabled channel is not started, so who it reaches is unknown.
          value: channel.enabled
            ? t(
                channel.reachesUsers
                  ? 'channels.reachesUsers'
                  : 'channels.groupOnly',
              )
            : '—',
        },
        ...(channel.channelType === 'in-app' && !channel.summary.length
          ? [
              {
                label: t('channels.config.settings'),
                value: t('channels.builtin'),
              },
            ]
          : channel.summary.map((item) => ({
              label: text(item.label),
              value:
                item.status === 'unset' ? (
                  <span className='text-(--status-warning)'>
                    {t('channels.config.unset')}
                  </span>
                ) : item.status === 'set' ? (
                  t('channels.config.set')
                ) : (
                  <code className='break-all'>{item.value}</code>
                ),
            }))),
      ]
    : [];
  return (
    <Dialog
      open={channel !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='sm:max-w-lg'>
        {channel ? (
          <>
            <DialogHeader>
              <DialogTitle className='flex items-center gap-2'>
                <ChannelTypeIcon channel={channel} className='size-4' />
                {display.typeName(channel)}
              </DialogTitle>
              <DialogDescription>
                {t('channels.config.description', { name: channel.name })}
              </DialogDescription>
            </DialogHeader>
            <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 text-sm'>
              {rows.map((row) => (
                <div key={row.label} className='contents'>
                  <dt className='text-muted-foreground'>{row.label}</dt>
                  <dd className='min-w-0'>{row.value}</dd>
                </div>
              ))}
            </dl>
            {channel.enabled && channel.issues?.length ? (
              <Alert className='border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)'>
                <InfoIcon />
                <AlertDescription className='space-y-1 text-(--status-warning)'>
                  {channel.issues.map((issue) => (
                    <p key={issue.message}>{issue.message}</p>
                  ))}
                </AlertDescription>
              </Alert>
            ) : null}
            <p className='text-xs text-muted-foreground'>
              {t('channels.config.secretHint')}
            </p>
            <DialogFooter>
              <Button variant='outline' onClick={() => onGuide(channel.type)}>
                <FileTextIcon aria-hidden />
                {t('channels.config.howToChange')}
              </Button>
              <Button onClick={onClose}>{t('common.close')}</Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/**
 * How to add or change a channel in `config.yml`: one tab per channel type the installed plugins provide, and one for
 * the retry policy, each with an example and a prompt for a development agent, both copyable.
 */
function ChannelGuide({
  channelTypes,
  channels,
  initial,
  onClose,
}: {
  /** From the server; a server that predates it falls back to the configured channels' types. */
  readonly channelTypes: readonly NotificationChannelTypeInfo[] | undefined;
  readonly channels: readonly NotificationChannelView[];
  /** The tab to open on, a channel type; empty opens the first. */
  readonly initial: string;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  const display = useChannelTypeDisplay();
  const toaster = useToaster();
  const known = Object.keys(CHANNEL_GUIDES);
  const rank = (type: string) =>
    known.includes(type) ? known.indexOf(type) : known.length;
  const types = (channelTypes ?? channels)
    .filter(
      (item, index, list) =>
        !GUIDE_HIDDEN_TYPES.has(item.type) &&
        list.findIndex((other) => other.type === item.type) === index,
    )
    .sort((a, b) => rank(a.type) - rank(b.type));
  const tabs = [
    ...types.map((item) => ({
      key: item.type,
      label: t(`channels.guideTypes.${item.type}`, {
        defaultValue: display.typeName(item),
      }),
      name: display.typeName(item),
      guide: CHANNEL_GUIDES[item.type] ?? genericGuide(item.type),
    })),
    {
      key: 'retry',
      label: t('channels.guideTypes.retry'),
      name: t('channels.guideTypes.retry'),
      guide: RETRY_GUIDE,
    },
  ];
  const [current, setCurrent] = useState(
    tabs.some((tab) => tab.key === initial) ? initial : tabs[0].key,
  );
  const tab = tabs.find((item) => item.key === current) ?? tabs[0];
  const prompt = t(
    tab.key === 'retry' ? 'channels.retryPrompt' : 'channels.agentPrompt',
    { type: tab.name, fields: tab.guide.fields },
  );
  const copy = (value: string, done: string) => {
    void copyText(value).then((copied) =>
      toaster.show(
        copied
          ? { type: 'success', title: done }
          : { type: 'error', title: t('channels.manualCopy') },
      ),
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>{t('channels.guideTitle')}</DialogTitle>
          <DialogDescription>{t('channels.howToHint')}</DialogDescription>
        </DialogHeader>
        <Tabs
          value={tab.key}
          onValueChange={(value) => setCurrent(String(value))}
        >
          <TabsList className='h-auto max-w-full flex-wrap justify-start'>
            {tabs.map((item) => (
              <TabsTrigger key={item.key} value={item.key}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <CopyCard
          title={t('channels.yamlTitle')}
          copyLabel={t('channels.copy')}
          onCopy={() => copy(tab.guide.yaml, t('channels.yamlCopied'))}
        >
          <pre className='overflow-x-auto bg-muted p-3 font-mono text-xs leading-relaxed'>
            {tab.guide.yaml}
          </pre>
        </CopyCard>
        <CopyCard
          title={t('channels.promptTitle')}
          copyLabel={t('channels.copy')}
          onCopy={() => copy(prompt, t('channels.copied'))}
        >
          <p className='p-3 text-sm leading-relaxed break-words whitespace-pre-wrap'>
            {prompt}
          </p>
        </CopyCard>
      </DialogContent>
    </Dialog>
  );
}

function CopyCard({
  title,
  copyLabel,
  onCopy,
  children,
}: {
  readonly title: string;
  readonly copyLabel: string;
  readonly onCopy: () => void;
  readonly children: ReactElement;
}): ReactElement {
  return (
    <section
      aria-label={title}
      className='min-w-0 overflow-hidden rounded-lg border'
    >
      <div className='flex items-center justify-between gap-3 border-b bg-muted/40 px-3 py-2'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <Button variant='outline' size='sm' onClick={onCopy}>
          <CopyIcon aria-hidden />
          {copyLabel}
        </Button>
      </div>
      {children}
    </section>
  );
}

/** Who a test of the channel reaches, in a sentence. */
function useTestTarget(channel: NotificationChannelView | null): string {
  const { t, text } = useNotificationText();
  const display = useNotificationChannelTypes().get(channel?.type ?? '');
  if (!channel) return '';
  if (display?.testHint) return text(display.testHint);
  if (!channel.reachesUsers) return t('channels.testToGroup');
  switch (channel.channelType) {
    case 'in-app':
      return t('channels.testToInbox');
    case 'email':
      return t('channels.testToEmail');
    case 'sms':
      return t('channels.testToPhone');
    default:
      return t('channels.testToYou');
  }
}

function TestDialog({
  channel,
  onClose,
  onSent,
  onShowTest,
}: {
  readonly channel: NotificationChannelView | null;
  readonly onShowTest: (channel: string, id: string) => void;
  /** After the server accepted the test, so the counts can be loaded again. */
  readonly onSent: () => void;
  readonly onClose: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t } = useNotificationText();
  const target = useTestTarget(channel);
  const [state, setState] = useState<
    | { readonly state: 'idle' }
    | { readonly state: 'sending' }
    | {
        readonly state: 'sent';
        readonly notificationId: string;
        readonly status: string;
      }
    | { readonly state: 'failed'; readonly message: string }
  >({ state: 'idle' });
  const sending = state.state === 'sending';
  const close = () => {
    if (sending) return;
    setState({ state: 'idle' });
    onClose();
  };
  const send = () => {
    if (!channel) return;
    setState({ state: 'sending' });
    api.testChannel(channel.name).then(
      (result) => {
        setState({
          state: 'sent',
          notificationId: result.notificationId,
          status: result.status,
        });
        onSent();
      },
      (cause: unknown) => {
        setState({
          state: 'failed',
          message: failureMessage(cause, t('channels.testFailed')),
        });
        onSent();
      },
    );
  };
  return (
    <Dialog
      open={channel !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      disablePointerDismissal={sending}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>
            {t('channels.testTitle', { channel: channel?.name ?? '' })}
          </DialogTitle>
          <DialogDescription>{target}</DialogDescription>
        </DialogHeader>
        {state.state === 'sent' ? (
          <Alert className='border-(--status-success)/30 bg-(--status-success-background) text-(--status-success)'>
            <CheckCircle2Icon />
            <AlertDescription className='text-(--status-success)'>
              {t('channels.testSent', { id: state.notificationId })}
            </AlertDescription>
          </Alert>
        ) : state.state === 'failed' ? (
          <Alert variant='destructive'>
            <TriangleAlertIcon />
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          {state.state === 'sent' && channel && (
            <Button
              variant='link'
              onClick={() => {
                onShowTest(channel.name, state.notificationId);
                close();
              }}
            >
              {t('channels.showDeliveries')}
            </Button>
          )}
          <Button variant='outline' disabled={sending} onClick={close}>
            {t(state.state === 'sent' ? 'common.close' : 'common.cancel')}
          </Button>
          {state.state === 'sent' ? null : (
            <Button disabled={sending} onClick={send}>
              {sending ? <Spinner aria-hidden /> : null}
              {t(sending ? 'channels.testSending' : 'channels.testSend')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
