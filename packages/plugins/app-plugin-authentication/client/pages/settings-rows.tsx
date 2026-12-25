import { use, type ReactElement, type ReactNode } from 'react';

import type { ConfigOrigin } from '../settings/data.js';
import { useAuthenticationTranslation } from './i18n.js';
import { SettingsPageEditableContext } from './settings-page-editable.js';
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

/** Settings inside a card of their own, such as beside the list of authenticators: rows without another border. */
export function SettingsGroup({
  title,
  action,
  children,
}: {
  readonly title?: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section data-slot='authentication-settings-group'>
      {title || action ? (
        <header className='flex flex-wrap items-center justify-between gap-3 pb-1'>
          <h3 className='text-sm font-semibold'>{title}</h3>
          {action}
        </header>
      ) : null}
      <dl className='divide-y *:px-0'>{children}</dl>
    </section>
  );
}

/**
 * A setting's name on the left, its input or value on the right; stacked on a phone. A value that cannot be changed
 * here says where it comes from, as the source column used to.
 */
export function SettingsRow({
  label,
  htmlFor,
  anchor,
  origin,
  children,
}: {
  readonly label: ReactNode;
  /** The input's id. */
  readonly htmlFor?: string;
  /** What the "View" link of a problem at the top of the page moves to. */
  readonly anchor?: string;
  /** Given for a value that cannot be changed here. */
  readonly origin?: ConfigOrigin;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const pageEditable = use(SettingsPageEditableContext);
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
      </dt>
      <dd className='grid min-w-0 content-start justify-items-start gap-1.5 break-words'>
        {children}
        {origin ? (
          <span className='inline-flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
            {pageEditable
              ? t('settings.form.readOnlyFrom')
              : t('settings.columns.source')}
            <SourceBadge origin={origin} />
          </span>
        ) : null}
      </dd>
    </div>
  );
}
