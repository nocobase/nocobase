import { useTranslation } from '@nocobase/i18n/client';
import { Mail, Server } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { CopyButton } from '../../components/mail-copy-button.js';
import { useMailExtensions } from '../../extensions.js';
import { cn } from '../../lib/utils.js';
import type { MailSettingSource } from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';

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
