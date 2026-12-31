import { ListError, type ListPlaceholderDensity } from '@nocobase/app-client';
import { cn } from 'cn';
import { TriangleAlertIcon, XIcon } from 'lucide-react';
import { createElement, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Spinner } from '../components/ui/spinner.js';
import { isNotificationTarget } from '@nocobase/notification/shared';
import { useNotificationText, type RequestFailure } from '../text.js';
import {
  familyIcon,
  useChannelTypeDisplay,
  type ChannelTypeLike,
} from './channel-display.js';
import type { NotificationChannelIssue } from './api.js';
import type { Loaded } from './hooks.js';

/** Whether trying the failed request again can help; a denied or missing one stays so. */
function retryable(failure: RequestFailure): boolean {
  return failure === 'failed' || failure === 'network';
}

/** A load in progress or failed, with a retry where trying again can help. */
export function LoadState({
  loaded,
  onRetry,
  scope = 'settings',
  density,
}: {
  readonly loaded: Exclude<Loaded<unknown>, { state: 'ready' }>;
  readonly onRetry: () => void;
  /** Whose messages explain a failure: System settings' (the default) or the person's own notification settings. */
  readonly scope?: 'settings' | 'preferences';
  /** `page` (the default) in place of a page's or tab's content, `inline` inside a drawer or card. */
  readonly density?: ListPlaceholderDensity;
}): ReactElement {
  const { t } = useNotificationText();
  if (loaded.state === 'loading')
    return (
      <div
        role='status'
        className='flex items-center justify-center gap-2 rounded-lg border py-10 text-sm text-muted-foreground'
      >
        <Spinner aria-hidden />
        {t('settings.loading')}
      </div>
    );
  return (
    <ListError
      density={density}
      description={t(`${scope}.errors.${loaded.error}`)}
      onRetry={retryable(loaded.error) ? onRetry : undefined}
      retrying={loaded.retrying}
    />
  );
}

/** Above rows that stay after loading them again failed. */
export function RefreshFailure({
  loaded,
  onRetry,
}: {
  readonly loaded: Extract<Loaded<unknown>, { state: 'error' }>;
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <Alert variant='destructive'>
      <TriangleAlertIcon />
      <AlertDescription className='flex flex-wrap items-center gap-2'>
        <span>{t(`settings.errors.${loaded.error}`)}</span>
        {retryable(loaded.error) ? (
          <Button
            variant='outline'
            size='sm'
            disabled={loaded.retrying}
            onClick={onRetry}
          >
            {t('settings.retryLoad')}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}

const TONES = {
  neutral: 'bg-muted text-muted-foreground',
  success: 'bg-(--status-success-background) text-(--status-success)',
  warning: 'bg-(--status-warning-background) text-(--status-warning)',
  danger: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
  info: 'bg-primary/8 text-primary dark:bg-primary/15',
} as const;
export type Tone = keyof typeof TONES;

/** A quiet label in a semantic tone: a light ground with coloured text. */
export function ToneBadge({
  tone = 'neutral',
  className,
  children,
}: {
  readonly tone?: Tone;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Badge variant='secondary' className={cn(TONES[tone], className)}>
      {children}
    </Badge>
  );
}

const STATUS_TONES: Readonly<Record<string, Tone>> = {
  accepted: 'success',
  completed: 'success',
  failed: 'danger',
  partial: 'danger',
  unknown: 'warning',
  retrying: 'warning',
};

/** A delivery or attempt status in words. */
export function StatusBadge({
  status,
}: {
  /** A `NotificationStatus`, or an outcome the server adds later. */
  readonly status: string;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <ToneBadge tone={STATUS_TONES[status] ?? 'neutral'}>
      <span aria-hidden className='size-1.5 rounded-full bg-current' />
      {t(`status.${status}`, { defaultValue: status })}
    </ToneBadge>
  );
}

/** The failed deliveries of the last 24 hours, with a link to them; nothing when there are none. */
export function FailureBanner({
  count,
  onShow,
  onDismiss,
}: {
  readonly count: number;
  readonly onShow: () => void;
  /** Hides the banner until something fails again; without it the banner has no close button. */
  readonly onDismiss?: () => void;
}): ReactElement | null {
  const { t } = useNotificationText();
  if (count <= 0) return null;
  return (
    <div
      role='status'
      className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive'
    >
      <span className='flex items-center gap-2'>
        <TriangleAlertIcon aria-hidden className='size-4 shrink-0' />
        {t('channels.failureSummary', { count })}
      </span>
      <span className='flex items-center gap-1'>
        <Button
          variant='outline'
          size='sm'
          className='border-destructive/30 text-destructive hover:text-destructive'
          onClick={onShow}
        >
          {t('channels.showFailures')}
        </Button>
        {onDismiss ? (
          <Button
            variant='ghost'
            size='icon-sm'
            className='text-destructive hover:text-destructive'
            aria-label={t('common.close')}
            onClick={onDismiss}
          >
            <XIcon aria-hidden />
          </Button>
        ) : null}
      </span>
    </div>
  );
}

/** The icon of a channel's type, such as an envelope for email. */
export function ChannelTypeIcon({
  channel,
  className,
}: {
  readonly channel: Pick<ChannelTypeLike, 'type' | 'channelType'>;
  readonly className?: string;
}): ReactElement {
  return (
    <span aria-hidden className='contents'>
      {createElement(useChannelTypeDisplay().icon(channel), { className })}
    </span>
  );
}

/** The icon of a message family, such as a bell for browser push. */
export function FamilyIcon({
  family,
  className,
}: {
  readonly family: string;
  readonly className?: string;
}): ReactElement {
  return createElement(familyIcon(family), { className, 'aria-hidden': true });
}

/** A place on the settings page an issue links to. */
export type SettingsLinkTarget = Extract<
  NotificationChannelIssue['link'],
  { readonly tab: string }
>;

/** An issue's message, with its link where `{{link}}` stands; without a link handler the link text reads plainly. */
export function IssueMessage({
  issue,
  onLink,
}: {
  readonly issue: NotificationChannelIssue;
  readonly onLink?: (link: SettingsLinkTarget) => void;
}): ReactElement {
  const { link } = issue;
  if (!link) return <span>{issue.message}</span>;
  const [before, ...rest] = issue.message.split('{{link}}');
  return (
    <span>
      {before}
      {'path' in link ? (
        isNotificationTarget({ type: 'route', path: link.path }) ? (
          <Link className='underline underline-offset-4' to={link.path}>
            {link.text}
          </Link>
        ) : (
          link.text
        )
      ) : onLink ? (
        <Button
          variant='link'
          className='h-auto p-0 align-baseline text-[length:inherit] whitespace-normal text-current underline'
          onClick={() => onLink(link)}
        >
          {link.text}
        </Button>
      ) : (
        link.text
      )}
      {rest.join(link.text)}
    </span>
  );
}
