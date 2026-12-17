import type { ReactElement, ReactNode } from 'react';

import type { ConfigOrigin } from '../settings/data.js';
import { useAuthenticationTranslation } from './i18n.js';
import { SourceBadge } from './shared.js';

/** One group of settings under its name, as a card: the same layout as Mail's runtime settings. */
export function SettingsCard({
  title,
  action,
  children,
}: {
  readonly title: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section
      className='overflow-hidden rounded-lg border'
      data-slot='authentication-settings-group'
    >
      <header className='flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-2.5'>
        <h2 className='text-sm font-semibold'>{title}</h2>
        {action}
      </header>
      <dl className='divide-y'>{children}</dl>
    </section>
  );
}

/**
 * A setting's name and what it does on the left, its input or value on the right; stacked on a phone. A value that
 * cannot be changed here says where it comes from, as the source column used to.
 */
export function SettingsRow({
  label,
  description,
  htmlFor,
  anchor,
  origin,
  children,
}: {
  readonly label: ReactNode;
  readonly description?: ReactNode;
  /** The input's id. The description's is the same with `-description`. */
  readonly htmlFor?: string;
  /** What the "View" link of a problem at the top of the page moves to. */
  readonly anchor?: string;
  /** Given for a value that cannot be changed here. */
  readonly origin?: ConfigOrigin;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <div
      className='grid scroll-mt-24 gap-2 px-4 py-3 text-sm md:grid-cols-2 md:gap-6'
      data-setting={anchor}
      data-slot='authentication-settings-row'
    >
      <dt>
        {htmlFor ? (
          <label className='font-medium' htmlFor={htmlFor}>
            {label}
          </label>
        ) : (
          <p className='font-medium'>{label}</p>
        )}
        {description ? (
          <p
            className='mt-0.5 text-muted-foreground'
            id={htmlFor && `${htmlFor}-description`}
          >
            {description}
          </p>
        ) : null}
      </dt>
      <dd className='grid min-w-0 content-start justify-items-start gap-1.5 break-words'>
        {children}
        {origin ? (
          <span className='inline-flex flex-wrap items-center gap-1.5 text-muted-foreground'>
            {t('settings.form.readOnlyFrom')}
            <SourceBadge origin={origin} />
          </span>
        ) : null}
      </dd>
    </div>
  );
}
