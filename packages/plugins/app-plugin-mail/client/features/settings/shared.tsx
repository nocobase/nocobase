import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Check, Copy, Mail, RotateCw, Server } from 'lucide-react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { Button } from '../../components/ui/button.js';
import { useMailExtensions } from '../../extensions.js';
import { cn } from '../../lib/utils.js';
import type { MailSettingSource } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { COPIED_RESET_MS } from './model.js';

/** A button that copies `value` and says so for a moment. */
export function CopyButton({
  value,
  label,
  className,
}: {
  readonly value: string;
  /** What is copied, for assistive technology, such as "Copy OAuth redirect URL". */
  readonly label?: string;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return (
    <Button
      aria-label={label}
      className={className}
      onClick={() => {
        void copyText(value).then((done) => setCopied(done));
      }}
      size='sm'
      variant='outline'
    >
      {copied ? (
        <Check aria-hidden='true' className='size-4' />
      ) : (
        <Copy aria-hidden='true' className='size-4' />
      )}
      <span aria-live='polite'>
        {copied
          ? t('pages.settings.copied', { defaultValue: 'Copied' })
          : t('pages.settings.copy', { defaultValue: 'Copy' })}
      </span>
    </Button>
  );
}

/** A value shown in code with a copy button beside it, wrapping on a narrow screen. */
export function CopyField({
  value,
  label,
}: {
  readonly value: string;
  readonly label?: string;
}): ReactElement {
  return (
    <span className='inline-flex max-w-full flex-wrap items-center gap-2'>
      <code className='max-w-full break-all rounded-md bg-muted px-2 py-1 font-mono text-xs'>
        {value}
      </code>
      <CopyButton label={label} value={value} />
    </span>
  );
}

/** Where a value comes from; an environment variable is named. */
export function SourceBadge({
  source,
  variable,
}: {
  readonly source: MailSettingSource;
  readonly variable?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const label = t(`pages.settings.sources.${source}`, {
    defaultValue: source,
  });
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs',
        source === 'environment'
          ? 'border-primary/30 bg-primary/10 text-primary'
          : source === 'default'
            ? 'border-transparent bg-muted text-muted-foreground'
            : 'border-border text-muted-foreground',
      )}
      data-slot='mail-setting-source'
    >
      {label}
      {source === 'environment' && variable ? (
        <code className='break-all font-mono'>{variable}</code>
      ) : null}
    </span>
  );
}

/** A request of one tab failed: why, and a retry that loads only that request again. */
export function TabError({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div
      className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive'
      role='alert'
    >
      <span className='min-w-0'>{message}</span>
      <Button onClick={onRetry} size='sm' variant='outline'>
        <RotateCw aria-hidden='true' className='size-4' />
        {t('pages.settings.retry', { defaultValue: 'Retry' })}
      </Button>
    </div>
  );
}

/** Placeholder rows while a tab's first request loads. */
export function SkeletonRows({
  rows = 3,
  className,
}: {
  readonly rows?: number;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div
      aria-busy='true'
      aria-label={t('pages.loading', { defaultValue: 'Loading…' })}
      className={cn('divide-y rounded-xl border', className)}
      role='status'
    >
      {Array.from({ length: rows }, (_, index) => (
        <div className='flex items-center gap-4 p-4' key={index}>
          <span className='size-9 shrink-0 animate-pulse rounded-lg bg-muted' />
          <span className='grid flex-1 gap-2'>
            <span className='h-3.5 w-1/3 animate-pulse rounded bg-muted' />
            <span className='h-3 w-1/2 animate-pulse rounded bg-muted' />
          </span>
        </div>
      ))}
    </div>
  );
}

/** A Provider type's icon: the registered one, a letter for Gmail and Microsoft 365, or a server. */
export function ProviderIcon({
  type,
  className,
}: {
  readonly type: string;
  readonly className?: string;
}): ReactElement {
  const Icon = useMailExtensions().providerTypes.get(type)?.icon;
  return (
    <span
      aria-hidden='true'
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background text-sm font-semibold',
        className,
      )}
    >
      {Icon ? (
        <Icon className='size-4' />
      ) : type === 'gmail' ? (
        'G'
      ) : type === 'microsoft' ? (
        'M'
      ) : type === 'imap-smtp' ? (
        <Server className='size-4' />
      ) : (
        <Mail className='size-4' />
      )}
    </span>
  );
}

/** A bordered group of label and value rows, such as a Provider's configuration. */
export function DefinitionRows({
  rows,
  className,
}: {
  readonly rows: readonly (readonly [string, ReactNode])[];
  readonly className?: string;
}): ReactElement {
  return (
    <dl
      className={cn(
        'grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(8rem,auto)_1fr]',
        className,
      )}
    >
      {rows.map(([label, value]) => (
        <div className='contents' key={label}>
          <dt className='text-muted-foreground'>{label}</dt>
          <dd className='min-w-0 break-words'>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
