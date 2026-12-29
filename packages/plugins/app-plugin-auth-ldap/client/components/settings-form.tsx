import type { AuthenticatorSettingsFormProps } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { InfoIcon, PlusIcon, XIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { ATTRIBUTE_DEFAULTS } from '../../shared/directory-defaults.js';
import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import { useLdapSettings } from '../settings-hooks.js';
import { PasswordInput } from './password-input.js';
import { PermissionSetSelect } from './permission-set-select.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';
import { Switch } from './ui/switch.js';
import { Textarea } from './ui/textarea.js';

type Values = Readonly<Record<string, unknown>>;
type Defaults = (typeof ATTRIBUTE_DEFAULTS)[keyof typeof ATTRIBUTE_DEFAULTS];

/** As many servers as the server accepts (`MAX_SERVERS`). */
const MAX_SERVERS = 10;
/** An address the server may still refuse, but that is not obviously another kind of address. */
const SERVER_URL = /^ldaps?:\/\/[^\s/@?#]+\/?$/iu;
const LINK_BY = ['username', 'email'] as const;

function valueAt(values: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (level, key) =>
        typeof level === 'object' && level !== null
          ? Reflect.get(level, key)
          : undefined,
      values,
    );
}

function withValue(values: Values, path: string, value: unknown): Values {
  const [key, ...rest] = path.split('.');
  const child = values[key];
  return {
    ...values,
    [key]: rest.length
      ? withValue(
          typeof child === 'object' && child !== null ? (child as Values) : {},
          rest.join('.'),
          value,
        )
      : value,
  };
}

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value : '';
const listOf = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.map(textOf) : [];
const defaultsOf = (directoryType: unknown): Defaults =>
  ATTRIBUTE_DEFAULTS[
    directoryType === 'openldap' ? 'openldap' : 'activeDirectory'
  ];

/** The settings that have a default of the directory type, by path. */
const TYPE_DEFAULTS = {
  'attributes.id': 'id',
  'attributes.username': 'username',
  'attributes.email': 'email',
  'attributes.name': 'name',
  'userSearch.filter': 'userFilter',
} as const satisfies Record<string, keyof Defaults>;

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
  const chooseDirectory = (directoryType: string): void => {
    const next = defaultsOf(directoryType);
    change(
      Object.entries(TYPE_DEFAULTS).reduce<Values>(
        (values, [path, key]) =>
          !locked.has(path) && valueAt(value, path) === defaults[key]
            ? withValue(values, path, next[key])
            : values,
        withValue(value, 'directoryType', directoryType),
      ),
    );
  };

  const saved = listOf(value.url);
  const servers = saved.length ? saved : [''];
  const isMissing = (path: string): boolean =>
    path === 'url'
      ? servers.every((server) => !server.trim())
      : !textOf(valueAt(value, path)).trim();
  const checked = tried || Object.keys(problems).length > 0;
  const required = (path: string): string | undefined =>
    checked && isMissing(path) ? t('authenticator.required') : undefined;
  const wrongServer = (server: string): boolean =>
    Boolean(server.trim()) && !SERVER_URL.test(server.trim());
  const passwordMissing =
    !isDisabled('bindPassword') &&
    !isMissing('bindDn') &&
    isMissing('bindPassword') &&
    !secrets.bindPassword;
  const legacy = useLegacyProviderId(isCreate);
  const takesOver = isCreate && name !== '' && name === legacy;
  const blocked =
    servers.some(wrongServer) ||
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

  const field = (
    path: string,
    control: (props: ControlProps) => ReactNode,
    {
      hint,
      problem,
      mandatory = false,
    }: {
      readonly hint?: string;
      readonly problem?: string;
      readonly mandatory?: boolean;
    } = {},
  ): ReactElement => {
    const controlId = `${id}-${path}`;
    const shownHint = hintOf(path, hint);
    return (
      <div className='grid content-start gap-1.5'>
        <Label htmlFor={controlId} required={mandatory && !readOnly}>
          {labelOf(path)}
        </Label>
        {control({
          id: controlId,
          disabled: isDisabled(path),
          'aria-required': mandatory || undefined,
          'aria-invalid': problem ? true : undefined,
          'aria-describedby':
            [
              problem ? `${controlId}-problem` : '',
              shownHint ? `${controlId}-hint` : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
        })}
        <Messages id={controlId} hint={shownHint} problem={problem} />
      </div>
    );
  };
  const text = (
    path: string,
    options: Parameters<typeof field>[2] & {
      readonly placeholder?: string;
    } = {},
  ): ReactElement =>
    field(
      path,
      (props) => (
        <Input
          {...props}
          autoComplete='off'
          autoCapitalize='none'
          spellCheck={false}
          placeholder={options.placeholder}
          value={textOf(valueAt(value, path))}
          onChange={(event) => set(path, event.target.value)}
        />
      ),
      options,
    );
  const choice = (
    path: string,
    current: string,
    onChoose: (next: string) => void,
    options?: Parameters<typeof field>[2],
  ): ReactElement => {
    const items = [...(labels.get(path)?.options ?? [])];
    return field(
      path,
      (props) => (
        <Select
          items={items}
          value={items.some((item) => item.value === current) ? current : null}
          disabled={props.disabled}
          onValueChange={(next) => {
            if (typeof next === 'string') onChoose(next);
          }}
        >
          <SelectTrigger {...props} className='w-full font-normal'>
            <SelectValue placeholder={t('authenticator.choose')} />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
      options,
    );
  };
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

  const linkBy = listOf(valueAt(value, 'users.linkExistingBy'));
  const setServer = (index: number, server: string | undefined): void =>
    set(
      'url',
      server === undefined
        ? servers.filter((_, position) => position !== index)
        : servers.map((item, position) => (position === index ? server : item)),
    );
  const serversMissing = required('url');
  const wrong = checked && servers.some(wrongServer);
  const serversHint = hintOf('url', t('authenticator.serversHint'));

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
        <div className='grid min-w-0 gap-1.5'>
          <Label htmlFor={`${id}-url`} required={!readOnly}>
            {labelOf('url')}
          </Label>
          <div className='grid gap-2'>
            {servers.map((server, index) => (
              // A server is only a text: its place in the list is all that tells it from another one.
              // eslint-disable-next-line react/no-array-index-key
              <div key={index} className='flex items-center gap-2'>
                <Input
                  id={index === 0 ? `${id}-url` : undefined}
                  aria-label={t('authenticator.server', { index: index + 1 })}
                  aria-required={index === 0 || undefined}
                  aria-invalid={
                    (checked && wrongServer(server)) ||
                    (index === 0 && Boolean(serversMissing)) ||
                    undefined
                  }
                  aria-describedby={`${id}-url-problem ${id}-url-hint`}
                  autoComplete='off'
                  autoCapitalize='none'
                  spellCheck={false}
                  inputMode='url'
                  placeholder='ldaps://dc1.example.com'
                  disabled={isDisabled('url')}
                  value={server}
                  onChange={(event) => setServer(index, event.target.value)}
                />
                {servers.length > 1 && !readOnly ? (
                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    disabled={isDisabled('url')}
                    aria-label={t('authenticator.removeServer', {
                      index: index + 1,
                    })}
                    onClick={() => setServer(index, undefined)}
                  >
                    <XIcon aria-hidden />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
          <Messages
            id={`${id}-url`}
            hint={serversHint}
            problem={
              serversMissing ??
              (wrong ? t('authenticator.serverInvalid') : undefined)
            }
          />
          {readOnly ? null : (
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='mt-1 w-fit'
              disabled={isDisabled('url') || servers.length >= MAX_SERVERS}
              onClick={() => set('url', [...servers, ''])}
            >
              <PlusIcon aria-hidden />
              {t('authenticator.addServer')}
            </Button>
          )}
        </div>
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
          {field(
            'bindPassword',
            (props) => (
              <PasswordInput
                {...props}
                autoComplete='new-password'
                placeholder={
                  secrets.bindPassword
                    ? t('authenticator.keepPassword')
                    : undefined
                }
                value={textOf(value.bindPassword)}
                onChange={(event) => set('bindPassword', event.target.value)}
              />
            ),
            {
              problem:
                checked && passwordMissing
                  ? t('authenticator.passwordRequired')
                  : undefined,
            },
          )}
        </Pair>
        {field(
          'tls.ca',
          (props) => (
            <Textarea
              {...props}
              rows={3}
              className='max-h-48 font-mono'
              autoComplete='off'
              autoCapitalize='none'
              spellCheck={false}
              placeholder='-----BEGIN CERTIFICATE-----'
              value={textOf(valueAt(value, 'tls.ca'))}
              onChange={(event) => set('tls.ca', event.target.value)}
            />
          ),
          { hint: t('authenticator.caHint') },
        )}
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

interface ControlProps {
  readonly id: string;
  readonly disabled: boolean;
  readonly 'aria-required'?: true;
  readonly 'aria-invalid'?: true;
  readonly 'aria-describedby'?: string;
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

/** Settings side by side, stacked on a phone. */
function Pair({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <div className='grid items-start gap-5 md:grid-cols-2'>{children}</div>
  );
}

function Messages({
  id,
  hint,
  problem,
}: {
  readonly id: string;
  readonly hint?: string;
  readonly problem?: string;
}): ReactElement {
  return (
    <>
      {problem ? (
        <p
          id={`${id}-problem`}
          role='alert'
          className='text-sm text-destructive'
        >
          {problem}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className='text-sm text-muted-foreground'>
          {hint}
        </p>
      ) : null}
    </>
  );
}
