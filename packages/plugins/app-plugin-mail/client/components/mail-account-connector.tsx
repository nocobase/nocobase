import { useTranslation } from '@nocobase/i18n/client';
import { Eye, EyeOff } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { createPortal } from 'react-dom';

import { findMailProviderPreset } from '../../shared/provider-presets.js';
import type { MailAccountView, MailProviderView } from '../mail-client.js';
import { useMailExtensions } from '../extensions.js';
import { useReportDirty } from '../hooks/use-report-dirty.js';
import {
  mailProviderLabel,
  type MailTranslate,
} from '../lib/mail-provider-label.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailSlotBoundary } from './mail-slot-boundary.js';
import { Badge } from './ui/badge.js';
import { Button } from './ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from './ui/input-group.js';
import { Input } from './ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';

export interface MailAccountConnectorLabels {
  readonly accountType: string;
  readonly chooseAccountType: string;
  readonly connect: string;
  readonly connecting: string;
  readonly connectedAccounts: (count: number) => string;
  readonly capability: (capability: string) => string;
  readonly configurationRequired: string;
  readonly emailAddress?: string;
  readonly username?: string;
  readonly usernameDescription?: string;
  readonly password?: string;
  readonly showPassword?: string;
  readonly hidePassword?: string;
  readonly displayName?: string;
}

export interface MailAccountCredentials {
  readonly address: string;
  readonly username: string;
  readonly password: string;
  readonly displayName?: string;
}

export interface MailAccountConnectorProps {
  readonly providers: readonly MailProviderView[];
  readonly credentialDefaults?: Pick<
    MailAccountCredentials,
    'username' | 'password'
  >;
  readonly connectedAccountCount: (provider: MailProviderView) => number;
  readonly connectingProviderName?: string;
  readonly labels: MailAccountConnectorLabels;
  readonly onConnect: (provider: MailProviderView) => void;
  readonly onConnectCredentials?: (
    provider: MailProviderView,
    credentials: MailAccountCredentials,
  ) => void;
  /** The first day to synchronize, `YYYY-MM-DD`, given to a registered Provider type's own connection form. */
  readonly receivedAfter?: string;
  /** Called by a registered Provider type's own connection form once it has connected an account. */
  readonly onConnected?: (account?: MailAccountView) => void;
  /**
   * Where the connect button renders, such as the footer of the drawer holding this form; `null` until that element is
   * there. Without it the button stands beside the account type or below the credentials.
   */
  readonly actionContainer?: HTMLElement | null;
  /** Told whether the credentials form holds input that closing the panel would lose. */
  readonly onDirtyChange?: (dirty: boolean) => void;
}

export function MailAccountConnector({
  providers,
  credentialDefaults,
  connectedAccountCount,
  connectingProviderName,
  labels,
  onConnect,
  onConnectCredentials,
  receivedAfter = '',
  onConnected,
  actionContainer,
  onDirtyChange,
}: MailAccountConnectorProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const providerTypes = useMailExtensions().providerTypes;
  const titleOf = (provider: MailProviderView): string =>
    providerTypes.get(provider.type)?.title ?? provider.label;
  const usernameDescriptionId = useId();
  const accountTypeLabelId = useId();
  const passwordId = useId();
  const passwordHintId = useId();
  const formId = useId();
  const optionLabel = (provider: MailProviderView): string =>
    mailProviderLabel(provider, titleOf(provider), t);
  const [selectedKey, setSelectedKey] = useState('');
  const [address, setAddress] = useState('');
  const [username, setUsername] = useState(credentialDefaults?.username ?? '');
  const [password, setPassword] = useState(credentialDefaults?.password ?? '');
  const [displayName, setDisplayName] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const selectedProvider = useMemo(
    () => providers.find((provider) => providerKey(provider) === selectedKey),
    [providers, selectedKey],
  );
  const connecting =
    selectedProvider !== undefined &&
    selectedProvider.name === connectingProviderName;
  const providerConfigured = selectedProvider?.configured !== false;
  const capabilities = selectedProvider
    ? Object.entries(selectedProvider.capabilities)
        .filter(([, enabled]) => enabled)
        .map(([name]) => name)
    : [];
  const registered = selectedProvider
    ? providerTypes.get(selectedProvider.type)
    : undefined;
  const CustomConnect = providerConfigured ? registered?.connect : undefined;
  const Icon = registered?.icon;
  const usesCredentials =
    !CustomConnect && selectedProvider?.connection === 'credentials';
  useReportDirty(
    usesCredentials &&
      (address !== '' ||
        displayName !== '' ||
        username !== (credentialDefaults?.username ?? '') ||
        password !== (credentialDefaults?.password ?? '')),
    onDirtyChange,
  );
  const passwordHint =
    usesCredentials && selectedProvider
      ? mailPasswordHint(selectedProvider, t)
      : undefined;
  const credentialsReady =
    address.trim().length > 0 &&
    password.length > 0 &&
    onConnectCredentials !== undefined;
  const connectButton = (
    <Button
      disabled={
        !selectedProvider ||
        !providerConfigured ||
        connecting ||
        (usesCredentials && !credentialsReady)
      }
      onClick={
        usesCredentials
          ? undefined
          : () => {
              if (selectedProvider) onConnect(selectedProvider);
            }
      }
      form={usesCredentials ? formId : undefined}
      type={usesCredentials ? 'submit' : 'button'}
    >
      {connecting ? labels.connecting : labels.connect}
    </Button>
  );

  const inlineButton = actionContainer === undefined ? connectButton : null;

  return (
    <div className='space-y-4'>
      {/* A registered type's own form brings its own button. */}
      {actionContainer && !CustomConnect
        ? createPortal(connectButton, actionContainer)
        : null}
      <div
        className={
          CustomConnect || usesCredentials || !inlineButton
            ? 'grid gap-3'
            : 'grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end'
        }
      >
        <div className='grid gap-2 text-sm font-medium'>
          <span id={accountTypeLabelId}>{labels.accountType}</span>
          <Select
            value={selectedKey || null}
            onValueChange={(next) => {
              setSelectedKey(typeof next === 'string' ? next : '');
              setAddress('');
              setUsername(credentialDefaults?.username ?? '');
              setPassword(credentialDefaults?.password ?? '');
              setDisplayName('');
              setPasswordVisible(false);
            }}
          >
            <SelectTrigger
              aria-labelledby={accountTypeLabelId}
              className='w-full font-normal'
            >
              <SelectValue>
                {(key: string | null) => {
                  const provider = providers.find(
                    (candidate) => providerKey(candidate) === key,
                  );
                  if (!provider) return labels.chooseAccountType;
                  return provider.configured === false
                    ? `${optionLabel(provider)} · ${labels.configurationRequired}`
                    : optionLabel(provider);
                }}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {providers.map((provider) => (
                // A type no administrator has configured is listed, saying so.
                <SelectItem
                  key={providerKey(provider)}
                  value={providerKey(provider)}
                >
                  {provider.configured === false ? (
                    <>
                      {`${optionLabel(provider)} · `}
                      <span className='text-muted-foreground'>
                        {labels.configurationRequired}
                      </span>
                    </>
                  ) : (
                    optionLabel(provider)
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {/* An authorized type connects from here; one with credentials connects below its form. */}
        {CustomConnect || usesCredentials ? null : inlineButton}
      </div>

      {CustomConnect && selectedProvider ? (
        <MailSlotBoundary>
          <CustomConnect
            provider={selectedProvider}
            receivedAfter={receivedAfter}
            onConnected={(account) => onConnected?.(account)}
          />
        </MailSlotBoundary>
      ) : null}

      {usesCredentials && providerConfigured ? (
        <form
          className='grid items-start gap-3 sm:grid-cols-2'
          id={formId}
          onSubmit={(event) => {
            event.preventDefault();
            if (!selectedProvider || connecting || !credentialsReady) return;
            onConnectCredentials?.(selectedProvider, {
              address: address.trim(),
              username: username.trim(),
              password,
              displayName: displayName.trim() || undefined,
            });
          }}
        >
          <label className='grid gap-2 text-sm font-medium'>
            <span>{labels.emailAddress ?? 'Email address'}</span>
            <Input
              autoComplete='email'
              onChange={(event) => setAddress(event.target.value)}
              value={address}
            />
          </label>
          <div className='grid gap-2'>
            <label className='grid gap-2 text-sm font-medium'>
              <span>{labels.username ?? 'Username (optional)'}</span>
              <Input
                aria-describedby={usernameDescriptionId}
                autoComplete='username'
                onChange={(event) => setUsername(event.target.value)}
                value={username}
              />
            </label>
            <p
              className='text-xs text-muted-foreground'
              id={usernameDescriptionId}
            >
              {labels.usernameDescription ??
                'Usually your email address. Leave blank to use the email address you entered.'}
            </p>
          </div>
          <div className='grid gap-2 text-sm font-medium'>
            <label htmlFor={passwordId}>{labels.password ?? 'Password'}</label>
            <InputGroup>
              <InputGroupInput
                aria-describedby={passwordHint ? passwordHintId : undefined}
                autoComplete='current-password'
                id={passwordId}
                onChange={(event) => setPassword(event.target.value)}
                type={passwordVisible ? 'text' : 'password'}
                value={password}
              />
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  aria-label={
                    passwordVisible
                      ? (labels.hidePassword ?? 'Hide password')
                      : (labels.showPassword ?? 'Show password')
                  }
                  aria-pressed={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  size='icon-xs'
                  title={
                    passwordVisible
                      ? (labels.hidePassword ?? 'Hide password')
                      : (labels.showPassword ?? 'Show password')
                  }
                >
                  {passwordVisible ? (
                    <EyeOff aria-hidden='true' />
                  ) : (
                    <Eye aria-hidden='true' />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {passwordHint ? (
              <p
                className='text-xs font-normal text-muted-foreground'
                id={passwordHintId}
              >
                {passwordHint}
              </p>
            ) : null}
          </div>
          <label className='grid gap-2 text-sm font-medium'>
            <span>{labels.displayName ?? 'Sender name (optional)'}</span>
            <Input
              autoComplete='name'
              onChange={(event) => setDisplayName(event.target.value)}
              value={displayName}
            />
          </label>
          {inlineButton ? (
            <div className='flex justify-end sm:col-span-2'>{inlineButton}</div>
          ) : null}
        </form>
      ) : null}

      {selectedProvider ? (
        <div className='rounded-lg border p-3 text-sm'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-3'>
              {Icon ? (
                <Icon className='size-5 shrink-0 text-muted-foreground' />
              ) : null}
              <div>
                <p className='font-medium'>{optionLabel(selectedProvider)}</p>
                <p className='text-xs text-muted-foreground'>
                  {providerConfigured
                    ? labels.connectedAccounts(
                        connectedAccountCount(selectedProvider),
                      )
                    : labels.configurationRequired}
                </p>
              </div>
            </div>
            {providerConfigured ? (
              <div className='flex flex-wrap justify-end gap-1.5'>
                {capabilities.map((capability) => (
                  <Badge key={capability} variant='outline'>
                    {labels.capability(capability)}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Which password an IMAP/SMTP service expects, as its preset tells; other Provider types explain their own. */
function mailPasswordHint(
  provider: MailProviderView,
  t: MailTranslate,
): string | undefined {
  if (provider.type !== 'imap-smtp') return undefined;
  switch (findMailProviderPreset(provider)?.key) {
    case 'gmail-imap':
    case 'yahoo-mail':
    case 'icloud-mail':
    case 'fastmail':
      return t('settings.providers.passwordHints.appPassword', {
        defaultValue: 'Enter an app password, not your account password.',
      });
    case 'tencent-exmail':
    case 'aliyun-qiye':
    case 'qq-mail':
      return t('settings.providers.passwordHints.authorizationCode', {
        defaultValue:
          'Enter an authorization code or a client-specific password, not your sign-in password.',
      });
    default:
      return t('settings.providers.passwordHints.generic', {
        defaultValue:
          'If the mailbox uses two-step verification or secure sign-in, enter an app password or an authorization code.',
      });
  }
}

function providerKey(provider: MailProviderView): string {
  return `${provider.type}:${provider.name}`;
}
