import { cn } from 'cn';
import {
  createContext,
  use,
  useId,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Switch } from '../components/ui/switch.js';
import type { ConfigOrigin } from '../settings/data.js';
import { useAuthenticationTranslation } from './i18n.js';
import { SettingsPageEditableContext } from './settings-page-editable.js';
import { SourceBadge, StatusBadge } from './shared.js';
import type { CompanionSwitch } from './use-companion-switch.js';

/** Whether a row stands in a card of Sessions & security; an authenticator's settings do not name their source. */
const InCardContext = createContext(false);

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
      <InCardContext value={true}>
        <dl className='divide-y'>{children}</dl>
      </InCardContext>
    </section>
  );
}

/** Settings inside a card of their own, such as beside the list of authenticators: rows without another border. */
export function SettingsGroup({
  title,
  children,
}: {
  readonly title?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section data-slot='authentication-settings-group'>
      {title ? <h3 className='pb-1 text-sm font-semibold'>{title}</h3> : null}
      <dl className='divide-y *:px-0'>{children}</dl>
    </section>
  );
}

/** Two settings that belong together, side by side in the columns of the rows around them; stacked on a phone. */
export function SettingsPair({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return <dl className='grid *:px-0 md:grid-cols-2 md:gap-6'>{children}</dl>;
}

/**
 * A setting's name on the left, its input or value on the right; stacked on a phone. A value locked among ones that can
 * be changed says what sets it. When nothing on the page can be changed, only the cards of Sessions & security name
 * where each value comes from.
 */
export function SettingsRow({
  label,
  hint,
  htmlFor,
  anchor,
  origin,
  stacked = false,
  children,
}: {
  readonly label: ReactNode;
  /** What the setting does, under its name; `<htmlFor>-hint` names it for the input. */
  readonly hint?: ReactNode;
  /** The input's id. */
  readonly htmlFor?: string;
  /** Names the row for moving to it, such as to a value that is not accepted. */
  readonly anchor?: string;
  /** Given for a value that cannot be changed here. */
  readonly origin?: ConfigOrigin;
  /** Puts the name above the value, which then fills the row. */
  readonly stacked?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const pageEditable = use(SettingsPageEditableContext);
  const inCard = use(InCardContext);
  return (
    <div
      className={cn(
        'grid scroll-mt-24 content-start gap-2 px-4 py-3 text-sm',
        !stacked && 'md:grid-cols-2 md:gap-6',
      )}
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
        {hint ? (
          <p
            className='mt-1 text-xs text-muted-foreground'
            id={htmlFor ? `${htmlFor}-hint` : undefined}
          >
            {hint}
          </p>
        ) : null}
      </dt>
      <dd className='grid min-w-0 content-start justify-items-start gap-1.5 break-words'>
        {children}
        {origin && (pageEditable || inCard) ? (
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

/** The switch of an authenticator that is saved with the form it stands in. */
export function CompanionRow({
  companion,
  label,
  hint,
  canEdit = true,
  disabled,
}: {
  readonly companion: CompanionSwitch;
  readonly label: string;
  readonly hint: string;
  /** Whether the reader may change settings here at all; otherwise the row shows its value as text. */
  readonly canEdit?: boolean;
  readonly disabled: boolean;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const id = useId();
  const { checked, editable, set } = companion;
  return (
    <SettingsRow hint={hint} htmlFor={canEdit ? id : undefined} label={label}>
      {canEdit ? (
        <Switch
          aria-describedby={`${id}-hint`}
          checked={checked}
          disabled={disabled || !editable}
          id={id}
          onCheckedChange={set}
        />
      ) : (
        <StatusBadge on={checked}>
          {t(checked ? 'settings.status.enabled' : 'settings.off')}
        </StatusBadge>
      )}
      {canEdit && !editable ? (
        <span className='text-xs text-muted-foreground'>
          {t('authenticatorUi.form.locked')}
        </span>
      ) : null}
    </SettingsRow>
  );
}
