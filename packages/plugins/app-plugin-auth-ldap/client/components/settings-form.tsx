import type { AuthenticatorSettingsFormProps } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { InfoIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  defaultsOf,
  isWrongServer,
  listOf,
  serversOf,
  textOf,
  valueAt,
  withDirectoryType,
  withValue,
  type Values,
} from '../lib/directory-values.js';
import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import { useLdapSettings } from '../settings-hooks.js';
import { directoryFields } from './directory-fields.js';
import { Messages, Pair } from './field-layout.js';
import { PermissionSetSelect } from './permission-set-select.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Checkbox } from './ui/checkbox.js';
import { Label } from './ui/label.js';
import { Switch } from './ui/switch.js';
import { Textarea } from './ui/textarea.js';

const LINK_BY = ['username', 'email'] as const;

/** The settings of an LDAP authenticator: the directory, the attributes that are read, and what a sign-in does. */
export default function LdapSettingsForm({
  name,
  value,
  onChange,
  disabled = false,
  readOnly = false,
  isCreate = false,
  authenticator,
  fields = [],
  secrets = {},
  problems = {},
}: AuthenticatorSettingsFormProps): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [tried, setTried] = useState(false);
  /** The name whose existing accounts were accepted, so that typing another one asks again. */
  const [accepted, setAccepted] = useState<string>();

  const defaults = defaultsOf(value.directoryType);
  const labels = new Map(fields.map((field) => [field.path, field]));
  const locked = new Set(authenticator?.readonlyFields);
  const isDisabled = (path: string): boolean => disabled || locked.has(path);
  // A new authenticator saves the attribute it shows, so a later change of the directory type cannot change it silently.
  const externalId =
    textOf(valueAt(value, 'attributes.id')) || (isCreate ? defaults.id : '');
  const change = (next: Values): void =>
    onChange(
      isCreate && !textOf(valueAt(next, 'attributes.id'))
        ? withValue(next, 'attributes.id', defaultsOf(next.directoryType).id)
        : next,
    );
  const set = (path: string, next: unknown): void =>
    change(withValue(value, path, next));
  const chooseDirectory = (directoryType: string): void =>
    change(withDirectoryType(value, directoryType, (path) => locked.has(path)));

  const servers = serversOf(value);
  const isMissing = (path: string): boolean =>
    path === 'url'
      ? servers.every((server) => !server.trim())
      : !textOf(valueAt(value, path)).trim();
  const checked = tried || Object.keys(problems).length > 0;
  const required = (path: string): string | undefined =>
    checked && isMissing(path) ? t('authenticator.required') : undefined;
  const passwordMissing =
    !isDisabled('bindPassword') &&
    !isMissing('bindDn') &&
    isMissing('bindPassword') &&
    !secrets.bindPassword;
  const legacy = useLegacyProviderId(isCreate);
  const takesOver = isCreate && name !== '' && name === legacy;
  const blocked =
    servers.some(isWrongServer) ||
    passwordMissing ||
    (takesOver && accepted !== name);

  // The page checks what is required and saves; what only this form knows has to stop the save before the page sees it.
  const state = useRef({ blocked });
  useEffect(() => {
    state.current = { blocked };
  });
  useEffect(() => {
    const element = root.current;
    const form = element?.closest('form');
    if (!element || !form) return;
    const check = (event: Event): void => {
      setTried(true);
      if (state.current.blocked) {
        event.preventDefault();
        event.stopPropagation();
      }
      requestAnimationFrame(() =>
        element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
    };
    form.addEventListener('submit', check, { capture: true });
    return () => form.removeEventListener('submit', check, { capture: true });
  }, []);

  const labelOf = (path: string): string => labels.get(path)?.label ?? path;
  const hintOf = (path: string, hint?: string): string | undefined =>
    [
      hint ?? labels.get(path)?.description,
      !readOnly && locked.has(path) ? t('authenticator.locked') : undefined,
    ]
      .filter(Boolean)
      .join(' ') || undefined;

  const toggle = (
    key: string,
    path: string,
    label: string,
    isOn: boolean,
    onToggle: (next: boolean) => void,
    hint?: string,
  ): ReactElement => {
    const shownHint = hintOf(path, hint);
    return (
      <div key={key} className='flex items-start gap-3'>
        <Switch
          id={`${id}-${key}`}
          disabled={isDisabled(path)}
          checked={isOn}
          aria-describedby={shownHint ? `${id}-${key}-hint` : undefined}
          onCheckedChange={onToggle}
        />
        <div className='grid min-w-0 gap-1'>
          <Label htmlFor={`${id}-${key}`} className='leading-snug'>
            {label}
          </Label>
          <Messages id={`${id}-${key}`} hint={shownHint} />
        </div>
      </div>
    );
  };
  const flag = (path: string, hint?: string): ReactElement =>
    toggle(
      path,
      path,
      labelOf(path),
      valueAt(value, path) === true,
      (next) => set(path, next),
      hint,
    );

  const controls = directoryFields({
    id,
    value,
    set,
    labels,
    hintOf,
    isDisabled,
    readOnly,
    t,
  });
  const { field, text, choice } = controls;
  const linkBy = listOf(valueAt(value, 'users.linkExistingBy'));
  return (
    <div ref={root} className='flex min-w-0 flex-col gap-8'>
      {takesOver ? (
        <Alert role='status'>
          <InfoIcon aria-hidden />
          <AlertTitle>{t('authenticator.legacyTitle')}</AlertTitle>
          <AlertDescription className='grid gap-3'>
            <p>{t('authenticator.legacyDescription', { name })}</p>
            <div className='grid gap-1.5'>
              <Label
                htmlFor={`${id}-legacy`}
                required
                className='w-fit leading-snug text-foreground'
              >
                <Checkbox
                  id={`${id}-legacy`}
                  checked={accepted === name}
                  disabled={disabled}
                  aria-required
                  aria-invalid={(tried && accepted !== name) || undefined}
                  aria-describedby={
                    tried && accepted !== name
                      ? `${id}-legacy-problem`
                      : undefined
                  }
                  onCheckedChange={(next) =>
                    setAccepted(next ? name : undefined)
                  }
                />
                {t('authenticator.legacyConfirm')}
              </Label>
              <Messages
                id={`${id}-legacy`}
                problem={
                  tried && accepted !== name
                    ? t('authenticator.legacyRequired')
                    : undefined
                }
              />
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      <Section title={t('authenticator.connection')}>
        <Pair>
          {choice(
            'directoryType',
            textOf(value.directoryType) || 'activeDirectory',
            chooseDirectory,
          )}
          {text('label')}
        </Pair>
        {controls.servers(
          required('url') ??
            (checked && servers.some(isWrongServer)
              ? t('authenticator.serverInvalid')
              : undefined),
        )}
        {text('userSearch.base', {
          mandatory: true,
          problem: required('userSearch.base'),
          placeholder: 'DC=example,DC=com',
        })}
        <Pair>
          {text('bindDn', {
            hint: t('authenticator.bindDnHint'),
            placeholder: 'CN=nocobase,OU=Services,DC=example,DC=com',
          })}
          {controls.password(Boolean(secrets.bindPassword), {
            problem:
              checked && passwordMissing
                ? t('authenticator.passwordRequired')
                : undefined,
          })}
        </Pair>
        {controls.certificate()}
      </Section>

      <Section title={t('authenticator.attributes')}>
        {choice(
          'attributes.id',
          externalId,
          (next) => set('attributes.id', next),
          {
            mandatory: true,
            hint: t('authenticator.externalIdHint'),
            problem:
              checked && !externalId ? t('authenticator.required') : undefined,
          },
        )}
        <Pair>
          {text('attributes.username', { placeholder: defaults.username })}
          {text('attributes.email', { placeholder: defaults.email })}
          {text('attributes.name', { placeholder: defaults.name })}
        </Pair>
        {field(
          'userSearch.filter',
          (props) => (
            <Textarea
              {...props}
              rows={2}
              className='font-mono break-all'
              autoComplete='off'
              autoCapitalize='none'
              spellCheck={false}
              placeholder={defaults.userFilter}
              value={textOf(valueAt(value, 'userSearch.filter'))}
              onChange={(event) =>
                set('userSearch.filter', event.target.value.replace(/\n/gu, ''))
              }
            />
          ),
          {
            hint: t('authenticator.filterHint', {
              placeholder: '{{username}}',
            }),
          },
        )}
      </Section>

      <Section title={t('authenticator.users')}>
        {flag('users.autoCreate', t('authenticator.autoCreateHint'))}
        <div className='grid gap-1.5'>
          <Label htmlFor={`${id}-users.defaultPermissionSets`}>
            {labelOf('users.defaultPermissionSets')}
          </Label>
          <PermissionSetSelect
            id={`${id}-users.defaultPermissionSets`}
            label={labelOf('users.defaultPermissionSets')}
            value={listOf(valueAt(value, 'users.defaultPermissionSets'))}
            disabled={isDisabled('users.defaultPermissionSets')}
            onChange={(next) => set('users.defaultPermissionSets', next)}
          />
          <Messages
            id={`${id}-users.defaultPermissionSets`}
            hint={hintOf('users.defaultPermissionSets')}
          />
        </div>
        <div className='grid gap-3'>
          {LINK_BY.map((attribute) =>
            toggle(
              `link-${attribute}`,
              'users.linkExistingBy',
              t(`authenticator.linkBy.${attribute}`),
              linkBy.includes(attribute),
              (next) =>
                set(
                  'users.linkExistingBy',
                  LINK_BY.filter((item) =>
                    item === attribute ? next : linkBy.includes(item),
                  ),
                ),
            ),
          )}
          <p className='text-sm text-muted-foreground'>
            {t('authenticator.linkWarning')}
          </p>
        </div>
        {flag('users.syncName')}
        {flag('users.syncEmail', t('authenticator.syncEmailHint'))}
      </Section>
    </div>
  );
}

/** The provider id of the LDAP sign-in the `ldap` section configures, while people sign in with it. */
function useLegacyProviderId(asked: boolean): string | undefined {
  const { data } = useLdapSettings(asked);
  return data?.enabled && data.endpointInstalled ? data.providerId : undefined;
}

function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <section aria-labelledby={id} className='flex min-w-0 flex-col gap-5'>
      <h3 id={id} className='text-sm font-semibold'>
        {title}
      </h3>
      {children}
    </section>
  );
}
