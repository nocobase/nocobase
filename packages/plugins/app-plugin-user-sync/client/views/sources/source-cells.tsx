import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { CircleAlertIcon, Loader2Icon } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { useLocation } from 'react-router';

import type { RunResult, SourceSummary } from '../../../shared/contracts.js';
import { RecordLink } from '../../components/record-link.js';
import { StatusBadge } from '../../components/status-badge.js';
import { Button } from '../../components/ui/button.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../components/ui/popover.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';

/** The link to a source's settings, keeping the list's page and sorting. */
export function SourceLink({
  source,
  children,
  ...props
}: {
  readonly source: SourceSummary;
  readonly children?: React.ReactNode;
}): ReactElement {
  const { search } = useLocation();
  return (
    <RecordLink {...props} to={{ pathname: source.id, search }}>
      {children ?? source.name}
    </RecordLink>
  );
}

/** Opens on hover, focus and tap, so the reasons can be read with a mouse, a keyboard and a finger. */
function Problems({
  source,
}: {
  readonly source: SourceSummary;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={0}
        render={
          <Button
            variant='ghost'
            size='icon-xs'
            className='shrink-0 text-destructive hover:text-destructive aria-expanded:text-destructive'
            aria-label={t('problem.of', { name: source.name })}
          />
        }
      >
        <CircleAlertIcon />
      </PopoverTrigger>
      <PopoverContent
        align='start'
        className='w-auto max-w-72'
        initialFocus={false}
      >
        <ul className='space-y-1'>
          {source.problems.map((problem) => (
            <li key={problem}>{t(`problem.${problem}`)}</li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Syncing(): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            role='img'
            tabIndex={0}
            aria-label={t('sources.syncing')}
            className='inline-flex size-6 shrink-0 items-center justify-center rounded-md text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
          />
        }
      >
        <Loader2Icon className='size-4 animate-spin motion-reduce:animate-none' />
      </TooltipTrigger>
      <TooltipContent>{t('sources.syncing')}</TooltipContent>
    </Tooltip>
  );
}

export function SourceName({
  source,
  writing,
}: {
  readonly source: SourceSummary;
  readonly writing: boolean;
}): ReactElement {
  return (
    <span className='flex min-w-0 items-center gap-1'>
      {writing ? <Syncing /> : null}
      {source.problems.length ? <Problems source={source} /> : null}
      <span className='min-w-0 wrap-anywhere'>
        <SourceLink source={source} />
      </span>
    </span>
  );
}

const TONES = {
  success: 'success',
  partial: 'warning',
  failed: 'destructive',
} as const satisfies Record<RunResult, string>;

export function LastResult({
  source: { lastRun },
}: {
  readonly source: SourceSummary;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  if (!lastRun) return <span className='text-muted-foreground'>—</span>;
  const tone = TONES[lastRun.result];
  return tone === 'destructive' ? (
    <StatusBadge className='bg-destructive/10 text-destructive'>
      {t('result.failed')}
    </StatusBadge>
  ) : (
    <StatusBadge tone={tone}>{t(`result.${lastRun.result}`)}</StatusBadge>
  );
}

export function LastSync({
  source: { lastRun },
}: {
  readonly source: SourceSummary;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { locale } = useLocale();
  const format = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [locale],
  );
  return lastRun ? (
    <time dateTime={lastRun.startedAt} className='whitespace-nowrap'>
      {format.format(new Date(lastRun.startedAt))}
    </time>
  ) : (
    <span className='text-muted-foreground'>{t('sources.never')}</span>
  );
}
