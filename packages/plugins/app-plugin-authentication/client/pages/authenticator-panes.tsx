import { useService } from '@nocobase/app-client';
import { pageAccess } from '@nocobase/authorization/core/access';
import { KeyRoundIcon, KeySquareIcon, TerminalIcon } from 'lucide-react';
import {
  createElement,
  useId,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

import { isAppPath } from '../app-path.js';
import type { AuthenticatorPlaceholder } from '../authenticators.js';
import { LazyComponent } from '../components/lazy-component.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Label } from '../components/ui/label.js';
import { Switch } from '../components/ui/switch.js';
import { usePermission } from '../permissions.js';
import { authenticatorIcon } from '../authenticator-icon.js';
import type { AuthenticatorListMeta } from '../settings/authenticators.js';
import { clientAuthenticatorTypesToken } from '../tokens.js';
import { FormField, Notice, OptionSelect } from './authenticator-fields.js';
import { translated, useCreateChoices } from './authenticator-choices.js';
import { AuthenticatorForm } from './authenticator-form.js';
import { providerOf, type AuthenticatorItem } from './authenticator-items.js';
import { CopyValue } from './copy-value.js';
import { useAuthenticationTranslation } from './i18n.js';
import { ssoCallbackUrl } from './sso-config.js';

const READ_API_KEYS = pageAccess('settings.apiKeys');

/** The icon of an item, in the list and above its settings. */
export function ItemIcon({
  item,
  className = 'size-4',
}: {
  readonly item: AuthenticatorItem;
  readonly className?: string;
}): ReactElement {
  const types = useService(clientAuthenticatorTypesToken);
  let Icon: ComponentType<{ readonly className?: string }> | undefined;
  if (item.kind === 'provider')
    Icon = authenticatorIcon(types, item.type, item.provider.id);
  else if (item.kind !== 'password' && item.authenticator)
    Icon = authenticatorIcon(
      types,
      item.authenticator.type,
      providerOf(item.authenticator),
    );
  Icon ??=
    item.kind === 'commandLine'
      ? TerminalIcon
      : item.key === 'method:api-key'
        ? KeySquareIcon
        : KeyRoundIcon;
  return createElement(Icon, { className });
}

/** What a pane is about, with the switch that turns it on or off at once. */
export function PaneHeader({
  icon,
  title,
  identifier,
  description,
  children,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly identifier?: string;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
}): ReactElement {
  return (
    <header className='flex flex-wrap items-start justify-between gap-x-4 gap-y-3'>
      <div className='flex min-w-0 flex-1 basis-60 items-start gap-3'>
        <span
          aria-hidden
          className='flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background'
        >
          {icon}
        </span>
        <div className='grid min-w-0 gap-1'>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <h2 className='min-w-0 text-base font-semibold break-words'>
              {title}
            </h2>
            {identifier ? (
              <Badge variant='outline' className='font-mono font-normal'>
                {identifier}
              </Badge>
            ) : null}
          </div>
          {description ? (
            <p className='text-sm text-muted-foreground'>{description}</p>
          ) : null}
        </div>
      </div>
      {children}
    </header>
  );
}

/** Turns something on or off as soon as it is pressed, apart from the form below it. */
export function ImmediateSwitch({
  name,
  checked,
  disabled,
  busy,
  onChange,
}: {
  readonly name: string;
  readonly checked: boolean;
  /** Why it cannot be changed is said elsewhere: the page is read-only, or the deployment sets it. */
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly onChange: (enabled: boolean) => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  return (
    <div className='flex h-8 items-center gap-2 text-sm'>
      <span aria-hidden className='text-muted-foreground'>
        {t(`settings.status.${checked ? 'enabled' : 'disabled'}`)}
      </span>
      <Switch
        aria-label={t('authenticatorUi.use', { name })}
        checked={checked}
        disabled={disabled || busy}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/** A switch with its name and what it does, applied at once like the one of the pane it stands in. */
export function SwitchRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly hint: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}): ReactElement {
  const id = useId();
  return (
    <div className='flex items-start justify-between gap-4 rounded-lg border px-4 py-3'>
      <div className='grid gap-1'>
        <Label htmlFor={id}>{label}</Label>
        <p id={`${id}-hint`} className='text-xs text-muted-foreground'>
          {hint}
        </p>
      </div>
      <Switch
        id={id}
        aria-describedby={`${id}-hint`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </div>
  );
}

/** Another plugin's method: what it is, and where the rest of it is managed. */
export function MethodPane({
  item,
}: {
  readonly item: Extract<AuthenticatorItem, { kind: 'method' }>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const apiKeysVisible = usePermission(READ_API_KEYS);
  const { method } = item;
  const link = (to: string, label: string): ReactElement => (
    <div>
      <Button variant='outline' nativeButton={false} render={<Link to={to} />}>
        {label}
      </Button>
    </div>
  );
  if (method.id === 'api-key')
    return (
      <>
        <p className='text-sm text-muted-foreground'>
          {t('authenticatorUi.apiKeys.description')}
        </p>
        {apiKeysVisible
          ? link('/settings/api-keys', t('authenticatorUi.apiKeys.manage'))
          : null}
      </>
    );
  return (
    <>
      {/* Another plugin names its page; only a page in this application is linked. */}
      {isAppPath(method.detailsPath)
        ? link(method.detailsPath, t('authenticatorUi.openSettings'))
        : null}
    </>
  );
}

/** A provider the application's code configures, which is only shown here. */
export function ProviderPane({
  item,
  authBase,
}: {
  readonly item: Extract<AuthenticatorItem, { kind: 'provider' }>;
  readonly authBase: string;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const label = t('authenticatorUi.form.callbackUrl');
  return (
    <div className='grid max-w-2xl gap-5'>
      {item.missing.length ? (
        <Notice tone='warning'>
          {t('settings.methods.missingSettings', {
            provider: item.provider.id,
            settings: item.missing.join(', '),
          })}
        </Notice>
      ) : null}
      <Notice tone='info'>
        {t('authenticatorUi.inCode', { path: item.path })}
      </Notice>
      <div className='grid gap-1.5'>
        <p className='text-sm font-medium'>{label}</p>
        <CopyValue
          label={label}
          value={ssoCallbackUrl(authBase, item.provider.id)}
        />
      </div>
    </div>
  );
}

/** Adds an authenticator: first its type, then that type's settings, or how to activate a type that is not running. */
export function CreatePane({
  meta,
  ...form
}: {
  readonly meta: AuthenticatorListMeta;
} & Omit<
  Parameters<typeof AuthenticatorForm>[0],
  'type' | 'authenticator' | 'title' | 'configuration'
>): ReactElement {
  const { t } = useAuthenticationTranslation();
  const id = useId();
  const types = useService(clientAuthenticatorTypesToken);
  const choices = useCreateChoices(meta);
  const [chosen, setChosen] = useState<string>();
  const type = choices.types.find((item) => item.type === chosen);
  const placeholder = choices.placeholders.find((item) => item.type === chosen);
  const first = choices.types[0]?.type ?? choices.placeholders[0]?.type;
  const shownType =
    type ??
    (placeholder
      ? undefined
      : choices.types.find((item) => item.type === first));
  const shownPlaceholder =
    placeholder ?? (shownType ? undefined : choices.placeholders[0]);
  const Icon =
    shownPlaceholder?.icon ??
    (shownType ? authenticatorIcon(types, shownType.type) : undefined) ??
    KeyRoundIcon;
  return (
    <>
      <PaneHeader
        icon={createElement(Icon, { className: 'size-4' })}
        title={t('authenticatorUi.form.addTitle')}
        description={t('authenticatorUi.form.addDescription')}
      />
      <div className='max-w-2xl'>
        <FormField id={`${id}-type`} label={t('authenticatorUi.columns.type')}>
          <OptionSelect
            id={`${id}-type`}
            options={[
              ...choices.types.map((item) => ({
                value: item.type,
                label: item.label,
              })),
              ...choices.placeholders.map((item) => ({
                value: item.type,
                label: translated(t, item.title),
              })),
            ]}
            value={shownType?.type ?? shownPlaceholder?.type ?? ''}
            onChange={setChosen}
          />
        </FormField>
      </div>
      {shownType ? (
        <AuthenticatorForm
          key={shownType.type}
          {...form}
          type={shownType}
          configuration={meta.configuration}
        />
      ) : shownPlaceholder ? (
        <Activation
          key={shownPlaceholder.type}
          placeholder={shownPlaceholder}
        />
      ) : null}
    </>
  );
}

/** How to activate a type the application does not run yet. There is nothing to save or test before that. */
function Activation({
  placeholder,
}: {
  readonly placeholder: AuthenticatorPlaceholder;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  if (placeholder.activation)
    return (
      <LazyComponent
        loader={placeholder.activation}
        props={{ type: placeholder.type }}
      />
    );
  const label = t('authenticatorUi.activation.title', {
    name: translated(t, placeholder.title),
  });
  return (
    <div className='grid max-w-2xl gap-1.5'>
      <p className='text-sm font-medium'>{label}</p>
      <CopyValue
        label={label}
        value={translated(t, placeholder.activationPrompt)}
      />
      <p className='text-xs text-muted-foreground'>
        {t('authenticatorUi.activation.hint')}
      </p>
    </div>
  );
}
