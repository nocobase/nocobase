import { Eye, EyeOff, Link2 } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';

import type { MailAccountView, MailProviderView } from '../mail-client.js';
import { useMailExtensions } from '../extensions.js';
import { MailSlotBoundary } from './mail-slot-boundary.js';
import { Button } from './ui/button.js';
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
}: MailAccountConnectorProps): ReactElement {
  const providerTypes = useMailExtensions().providerTypes;
  const titleOf = (provider: MailProviderView): string =>
    providerTypes.get(provider.type)?.title ?? provider.label;
  const usernameDescriptionId = useId();
  const accountTypeLabelId = useId();
  const passwordId = useId();
  // Its type and, where it is not the type's only service, its name, such as Gmail · google.
  const optionLabel = (provider: MailProviderView): string =>
    `${titleOf(provider)}${provider.name === provider.type ? '' : ` · ${provider.name}`}`;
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
      type={usesCredentials ? 'submit' : 'button'}
    >
      <Link2 aria-hidden='true' className='size-4' />
      {connecting ? labels.connecting : labels.connect}
    </Button>
  );

  return (
    <div className='space-y-4'>
      <div
        className={
          CustomConnect || usesCredentials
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
              // As high as the Connect account button beside it.
              className='w-full font-normal data-[size=default]:h-9'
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
        {CustomConnect || usesCredentials ? null : connectButton}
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
            <div className='relative'>
              <Input
                autoComplete='current-password'
                className='pr-10'
                id={passwordId}
                onChange={(event) => setPassword(event.target.value)}
                type={passwordVisible ? 'text' : 'password'}
                value={password}
              />
              <Button
                aria-label={
                  passwordVisible
                    ? (labels.hidePassword ?? 'Hide password')
                    : (labels.showPassword ?? 'Show password')
                }
                aria-pressed={passwordVisible}
                className='absolute top-1/2 right-1 -translate-y-1/2'
                onClick={() => setPasswordVisible((visible) => !visible)}
                size='icon-sm'
                title={
                  passwordVisible
                    ? (labels.hidePassword ?? 'Hide password')
                    : (labels.showPassword ?? 'Show password')
                }
                type='button'
                variant='ghost'
              >
                {passwordVisible ? (
                  <EyeOff aria-hidden='true' />
                ) : (
                  <Eye aria-hidden='true' />
                )}
              </Button>
            </div>
          </div>
          <label className='grid gap-2 text-sm font-medium'>
            <span>{labels.displayName ?? 'Sender name (optional)'}</span>
            <Input
              autoComplete='name'
              onChange={(event) => setDisplayName(event.target.value)}
              value={displayName}
            />
          </label>
          <div className='flex justify-end sm:col-span-2'>{connectButton}</div>
        </form>
      ) : null}

      {selectedProvider ? (
        <div className='rounded-lg border bg-muted/20 p-4'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-3'>
              {Icon ? (
                <Icon className='size-5 shrink-0 text-muted-foreground' />
              ) : null}
              <div>
                <p className='font-medium'>{titleOf(selectedProvider)}</p>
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
                  <span
                    className='rounded-md border bg-background px-2 py-1 text-xs text-muted-foreground'
                    key={capability}
                  >
                    {labels.capability(capability)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function providerKey(provider: MailProviderView): string {
  return `${provider.type}:${provider.name}`;
}
