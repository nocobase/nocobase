import { Mail, Server } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { CopyButton } from '../../components/mail-copy-button.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useMailExtensions } from '../../extensions.js';
import { cn } from '../../lib/utils.js';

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

const ALL = 'all';

/** A list's status filter as segments, scrolling sideways on a narrow screen. The value of "All" is `''`. */
export function StatusFilter({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
    readonly count?: number;
  }[];
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <Tabs
      className='min-w-0'
      onValueChange={(next) => onChange(next === ALL ? '' : String(next))}
      value={value || ALL}
    >
      <div className='max-w-full overflow-x-auto'>
        <TabsList aria-label={label}>
          {options.map((option) => (
            <TabsTrigger
              className='flex-none px-2.5'
              key={option.value}
              value={option.value || ALL}
            >
              {option.label}
              {option.count === undefined ? null : (
                <span className='text-xs text-muted-foreground tabular-nums'>
                  {option.count}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
