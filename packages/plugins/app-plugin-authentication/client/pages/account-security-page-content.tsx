import { useService, useToaster } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import {
  KeyRoundIcon,
  LaptopIcon,
  SmartphoneIcon,
  TerminalIcon,
} from 'lucide-react';
import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useAuthenticationErrorResolver } from '../actions/errors.js';
import type { AuthClient } from '../auth-client.js';
import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Spinner } from '../components/ui/spinner.js';
import {
  useAuthenticationProviders,
  type AuthenticationProviderSummary,
} from '../settings/data.js';
import { authenticatorIcon } from '../authenticator-icon.js';
import { usePasswordResetCapability } from '../password-reset-capability.js';
import { clientAuthenticatorTypesToken } from '../tokens.js';
import { describeDevice } from './device.js';
import { canUnlink, linkCallbackUrl } from './linked-accounts.js';
import { Panel, RetryButton } from './shared.js';
import { ConfirmDialog } from './confirm-dialog.js';
import { useAuthenticationTranslation } from './i18n.js';
import { useLeaveGuard } from './use-leave-guard.js';
import {
  needsFreshSignIn,
  unwrap,
  type DeviceSession,
  type LinkedAccount,
  type ListQuery,
} from './use-account-security.js';
function useDateTime(): (value: Date | string) => string {
  const { locale } = useLocale();
  return (value) =>
    new Date(value).toLocaleString(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
}

/**
 * A list that has not been read: a spinner while it loads, or what failed and a retry. A read refused until the person
 * signs in again (`SESSION_NOT_FRESH`) says so instead, without a retry that would only fail again.
 */
function ListPending({
  failed,
  loading,
  onRetry,
  message,
  error,
}: {
  readonly failed: boolean;
  readonly loading: boolean;
  readonly onRetry: () => void;
  readonly message: ReactNode;
  /** Why the read failed. */
  readonly error?: unknown;
}): ReactElement {
  const resolveError = useAuthenticationErrorResolver();
  return failed ? (
    <div
      role='alert'
      className='flex flex-wrap items-center justify-center gap-3 px-4 py-6 text-sm text-muted-foreground'
    >
      {needsFreshSignIn(error) ? (
        resolveError(error)?.message
      ) : (
        <>
          {message}
          <RetryButton onRetry={onRetry} retrying={loading} />
        </>
      )}
    </div>
  ) : (
    <div className='flex justify-center py-6' aria-busy>
      <Spinner />
    </div>
  );
}

/** Shows the signed-in person's display name and opens its editor. */
export function ProfilePanel({
  client,
  name,
  onChanged,
}: {
  readonly client: AuthClient;
  readonly name: string;
  /** Reads the session again; the editor closes once it settles. */
  readonly onChanged: () => Promise<void>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Panel
      title={t('account.profile.title')}
      actions={
        <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
          {t('account.profile.change')}
        </Button>
      }
    >
      <dl className='grid gap-x-4 gap-y-2 px-4 py-3 text-sm grid-cols-[6rem_minmax(0,1fr)] sm:grid-cols-[8rem_1fr]'>
        <dt className='text-muted-foreground'>{t('account.profile.name')}</dt>
        <dd className='break-words'>{name}</dd>
      </dl>
      <DisplayNameDialog
        client={client}
        name={name}
        open={open}
        onOpenChange={setOpen}
        onChanged={onChanged}
      />
    </Panel>
  );
}

function DisplayNameDialog({
  client,
  name,
  open,
  onOpenChange,
  onChanged,
}: {
  readonly client: AuthClient;
  readonly name: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onChanged: () => Promise<void>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const resolveError = useAuthenticationErrorResolver();
  const toaster = useToaster();
  const nameId = useId();
  // What was typed; until then the field shows the current name.
  const [draft, setDraft] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const value = draft ?? name;
  const next = value.trim();
  const leave = useLeaveGuard(open && value !== name, { busy: pending });
  const close = (): void => {
    setDraft(undefined);
    setError(undefined);
    onOpenChange(false);
  };
  const requestClose = async (): Promise<void> => {
    if (await leave.confirm()) close();
  };
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (pending || !next || next === name) return;
    setPending(true);
    setError(undefined);
    try {
      await unwrap(client.updateUser({ name: next }));
      await onChanged();
      toaster.show({ type: 'success', title: t('account.profile.changed') });
      close();
    } catch (failure) {
      setError(resolveError(failure)?.message ?? t('account.failed'));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) void requestClose();
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <form className='grid gap-4' onSubmit={(event) => void submit(event)}>
          <DialogHeader>
            <DialogTitle>{t('account.profile.change')}</DialogTitle>
          </DialogHeader>
          {error ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : null}
          <div className='grid gap-2'>
            <Label htmlFor={nameId} required>
              {t('account.profile.name')}
            </Label>
            <Input
              id={nameId}
              autoComplete='name'
              required
              maxLength={255}
              disabled={pending}
              value={value}
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={pending}
              onClick={() => void requestClose()}
            >
              {t('account.cancel')}
            </Button>
            <Button type='submit' disabled={pending || !next || next === name}>
              {pending ? <Spinner /> : null}
              {t('account.save')}
            </Button>
          </DialogFooter>
        </form>
        {leave.dialog}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Shows the password status and opens the password editor. `hasPassword` is `undefined` until the person's accounts
 * are read, and nothing about the password shows until then: a person without one must never be offered to change it.
 */
export function PasswordPanel({
  client,
  hasPassword,
  changedAt,
  otherDevices,
  onChanged,
  accounts,
}: {
  readonly client: AuthClient;
  readonly hasPassword: boolean | undefined;
  readonly changedAt?: Date | string;
  readonly otherDevices?: number;
  readonly onChanged: (token?: string) => void;
  /** The read `hasPassword` comes from, to show its loading and failure while `hasPassword` is `undefined`. */
  readonly accounts?: ListQuery<LinkedAccount>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const format = useDateTime();
  const [open, setOpen] = useState(false);
  return (
    <Panel
      title={t('account.password.title')}
      meta={
        changedAt
          ? t('account.password.changedAt', { date: format(changedAt) })
          : undefined
      }
      actions={
        hasPassword === true ? (
          <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
            {t('account.password.change')}
          </Button>
        ) : undefined
      }
    >
      {hasPassword === undefined ? (
        <ListPending
          failed={accounts?.failed ?? false}
          error={accounts?.error}
          loading={accounts?.loading ?? true}
          onRetry={() => accounts?.reload()}
          message={t('account.loadFailed')}
        />
      ) : hasPassword ? null : (
        <p className='px-4 py-3 text-sm text-muted-foreground'>
          {t('account.password.none')}
        </p>
      )}
      <ChangePasswordDialog
        client={client}
        open={open}
        onOpenChange={setOpen}
        otherDevices={otherDevices}
        onChanged={onChanged}
      />
    </Panel>
  );
}

type PasswordField = 'current' | 'next' | 'confirm';

/** The refusals of a password change that are about one field, told beside it. */
const PASSWORD_FIELD_ERRORS: Readonly<Record<string, PasswordField>> = {
  INVALID_PASSWORD: 'current',
  PASSWORD_TOO_SHORT: 'next',
  PASSWORD_TOO_LONG: 'next',
};

function ChangePasswordDialog({
  client,
  open,
  onOpenChange,
  otherDevices,
  onChanged,
}: {
  readonly client: AuthClient;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly otherDevices?: number;
  readonly onChanged: (token?: string) => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const resolveError = useAuthenticationErrorResolver();
  const toaster = useToaster();
  const currentId = useId();
  const nextId = useId();
  const confirmId = useId();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [revokeOthers, setRevokeOthers] = useState(true);
  // Known to be the only signed-in device: there is nothing to sign out.
  const offerRevoke = otherDevices !== 0;
  // `field` when the failure is about one field, which then shows it; otherwise it stands above the form.
  const [error, setError] = useState<{
    readonly field?: PasswordField;
    readonly message: string;
  }>();
  const [pending, setPending] = useState(false);
  const leave = useLeaveGuard(
    open && (current !== '' || next !== '' || confirm !== '' || !revokeOthers),
    { busy: pending },
  );
  const close = (): void => {
    setCurrent('');
    setNext('');
    setConfirm('');
    setError(undefined);
    setRevokeOthers(true);
    onOpenChange(false);
  };
  const requestClose = async (): Promise<void> => {
    if (await leave.confirm()) close();
  };
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (pending) return;
    if (next !== confirm) {
      setError({ field: 'confirm', message: t('account.password.mismatch') });
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      const result = await unwrap(
        client.changePassword({
          currentPassword: current,
          newPassword: next,
          // With no other device there is nothing to sign out, and this one keeps its session.
          revokeOtherSessions: offerRevoke && revokeOthers,
        }),
      );
      toaster.show({ type: 'success', title: t('account.password.changed') });
      close();
      // Signing out the other devices gives this one a new session.
      onChanged(result?.token ?? undefined);
    } catch (failure) {
      const resolved = resolveError(failure);
      const field = PASSWORD_FIELD_ERRORS[resolved?.code ?? ''];
      setError({
        ...(field ? { field } : {}),
        message: resolved?.message ?? t('account.failed'),
      });
    } finally {
      setPending(false);
    }
  };
  /**
   * One password input with its own error below it, which typing in it takes away. Typing the new password also takes
   * away that its confirmation differs.
   */
  const passwordField = (
    field: PasswordField,
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
  ): ReactElement => {
    const problem = error?.field === field ? error.message : undefined;
    return (
      <div className='grid gap-2'>
        <Label htmlFor={id} required>
          {label}
        </Label>
        <Input
          id={id}
          type='password'
          autoComplete={
            field === 'current' ? 'current-password' : 'new-password'
          }
          required
          disabled={pending}
          value={value}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-error` : undefined}
          onChange={(event) => {
            if (problem || (field === 'next' && error?.field === 'confirm'))
              setError(undefined);
            onChange(event.target.value);
          }}
        />
        {problem ? (
          <p
            id={`${id}-error`}
            role='alert'
            className='text-sm text-destructive'
          >
            {problem}
          </p>
        ) : null}
      </div>
    );
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) void requestClose();
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <form className='grid gap-4' onSubmit={(event) => void submit(event)}>
          <DialogHeader>
            <DialogTitle>{t('account.password.change')}</DialogTitle>
          </DialogHeader>
          {error && !error.field ? (
            <p role='alert' className='text-sm text-destructive'>
              {error.message}
            </p>
          ) : null}
          {passwordField(
            'current',
            currentId,
            t('account.password.current'),
            current,
            setCurrent,
          )}
          {passwordField(
            'next',
            nextId,
            t('account.password.new'),
            next,
            setNext,
          )}
          {passwordField(
            'confirm',
            confirmId,
            t('account.password.confirm'),
            confirm,
            setConfirm,
          )}
          {offerRevoke ? (
            <Label className='flex items-center gap-2 font-normal'>
              <Checkbox
                checked={revokeOthers}
                disabled={pending}
                onCheckedChange={(value) => setRevokeOthers(value)}
              />
              {otherDevices === undefined
                ? t('account.password.revokeOthers')
                : t('account.password.revokeOthersCount', {
                    count: otherDevices,
                  })}
            </Label>
          ) : null}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={pending}
              onClick={() => void requestClose()}
            >
              {t('account.cancel')}
            </Button>
            <Button type='submit' disabled={pending}>
              {pending ? <Spinner /> : null}
              {t('account.save')}
            </Button>
          </DialogFooter>
        </form>
        {leave.dialog}
      </DialogContent>
    </Dialog>
  );
}

/** Manages sessions belonging to the signed-in person. */
export function DevicesPanel({
  client,
  currentToken,
  syncing = false,
  sessions,
}: {
  readonly client: AuthClient;
  readonly currentToken?: string;
  /** This device's session was replaced and has not been read since; see `useAccountSecurity`. */
  readonly syncing?: boolean;
  readonly sessions: ListQuery<DeviceSession>;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const format = useDateTime();
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const [busy, setBusy] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  // While the list is read again, or after that read failed, it may be out of date, and while this device's renewed
  // session has not been read it may not be known which device is this one: nothing acts on it.
  const settled = !syncing && !sessions.loading && !sessions.failed;
  const items = [...(sessions.items ?? [])].sort((a, b) =>
    a.token === currentToken
      ? -1
      : b.token === currentToken
        ? 1
        : new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const others = items.filter((item) => item.token !== currentToken).length;
  // Signing out one device is offered only once this device is found in the list, so it can never be this one.
  const knowsThisDevice = items.some((item) => item.token === currentToken);
  const run = async (
    key: string,
    action: () => Promise<unknown>,
    done: string,
  ): Promise<void> => {
    setBusy(key);
    try {
      await action();
      toaster.show({ type: 'success', title: done });
      sessions.reload();
    } catch (failure) {
      toaster.show({
        type: 'error',
        title: resolveError(failure)?.message ?? t('account.failed'),
      });
    } finally {
      setBusy(undefined);
    }
  };
  return (
    <Panel
      title={t('account.devices.title')}
      meta={
        sessions.items
          ? t('account.devices.count', { count: items.length })
          : undefined
      }
      actions={
        others ? (
          <Button
            size='sm'
            variant='outline'
            className='text-destructive'
            disabled={busy !== undefined || !settled}
            onClick={() => setConfirming(true)}
          >
            {busy === 'others' ? <Spinner /> : null}
            {t('account.devices.signOutOthers')}
          </Button>
        ) : undefined
      }
    >
      <ConfirmDialog
        open={confirming}
        title={t('account.devices.signOutOthersTitle')}
        description={t('account.devices.signOutOthersDescription', {
          count: others,
        })}
        action={t('account.devices.signOutOthers')}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void run(
            'others',
            () => unwrap(client.revokeOtherSessions()),
            t('account.devices.signedOutOthers'),
          );
        }}
      />
      {sessions.items === undefined ? (
        <ListPending
          failed={sessions.failed}
          error={sessions.error}
          loading={sessions.loading}
          onRetry={sessions.reload}
          message={t('account.devices.loadFailed')}
        />
      ) : (
        <>
          {sessions.failed ? (
            <ListPending
              failed
              error={sessions.error}
              loading={sessions.loading}
              onRetry={sessions.reload}
              message={t('account.devices.loadFailed')}
            />
          ) : null}
          <ul>
            {items.map((item) => {
              const device = describeDevice(item.userAgent);
              const current = item.token === currentToken;
              const Icon =
                device.kind === 'commandLine'
                  ? TerminalIcon
                  : device.mobile
                    ? SmartphoneIcon
                    : LaptopIcon;
              const name =
                device.kind === 'commandLine'
                  ? t('account.devices.commandLine', {
                      client: device.client ?? 'CLI',
                    })
                  : device.kind === 'browser'
                    ? [device.client, device.os].filter(Boolean).join(' · ')
                    : t('account.devices.unknown');
              return (
                <li
                  key={item.id}
                  data-testid='device-session'
                  className='flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3 first:border-t-0'
                >
                  <Icon
                    className='size-5 shrink-0 text-muted-foreground'
                    aria-hidden
                  />
                  <div className='min-w-48 flex-1'>
                    <div className='text-sm font-semibold'>{name}</div>
                    <div className='text-xs text-muted-foreground'>
                      {item.ipAddress || t('account.devices.noAddress')}
                    </div>
                  </div>
                  {current ? (
                    <span className='rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300'>
                      {t('account.devices.current')}
                    </span>
                  ) : (
                    <>
                      <span className='text-xs text-muted-foreground'>
                        {t('account.devices.lastUsed', {
                          date: format(item.updatedAt),
                        })}
                      </span>
                      <Button
                        size='sm'
                        variant='outline'
                        disabled={
                          busy !== undefined || !settled || !knowsThisDevice
                        }
                        onClick={() =>
                          void run(
                            item.id,
                            () =>
                              unwrap(
                                client.revokeSession({ token: item.token }),
                              ),
                            t('account.devices.signedOut'),
                          )
                        }
                      >
                        {t('account.devices.signOut')}
                      </Button>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className='border-t px-4 py-2 text-xs text-muted-foreground'>
        {t('account.devices.note')}
      </p>
    </Panel>
  );
}

/**
 * Manages external accounts linked by the signed-in person. While the providers or the person's accounts are being
 * read, or after either read failed, it says so instead of listing every provider as not linked.
 */
export function LinkedAccountsPanel({
  client,
  accounts,
}: {
  readonly client: AuthClient;
  readonly accounts: ListQuery<LinkedAccount>;
}): ReactElement | null {
  const { t } = useAuthenticationTranslation();
  const providers = useAuthenticationProviders();
  const types = useService(clientAuthenticatorTypesToken);
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const [busy, setBusy] = useState<string>();
  const [unlinking, setUnlinking] = useState<{
    readonly provider: AuthenticationProviderSummary;
    readonly account: LinkedAccount;
  }>();
  const unlinkingName =
    unlinking?.provider.label ?? unlinking?.provider.name ?? '';
  // As the server has it now, not as it was when the page loaded. Until it has answered, a password does not count.
  const passwordSignIn =
    usePasswordResetCapability().data?.passwordSignInAvailable === true;
  // No provider to link: nothing to show once that is known.
  if (providers.data?.length === 0) return null;
  const panel = (children: ReactNode): ReactElement => (
    <Panel
      title={t('account.linked.title')}
      meta={t('account.linked.description')}
    >
      {children}
    </Panel>
  );
  if (!providers.data || !accounts.items) {
    const failed =
      (!providers.data && providers.error !== undefined) ||
      (!accounts.items && accounts.failed);
    return panel(
      <ListPending
        failed={failed && !providers.isPending}
        error={accounts.items ? undefined : accounts.error}
        loading={providers.isFetching || accounts.loading}
        onRetry={() => {
          if (!providers.data) providers.refetch();
          if (!accounts.items) accounts.reload();
        }}
        message={t('account.linked.loadFailed')}
      />,
    );
  }
  const linked = accounts.items;
  // While the accounts are read again, or after that read failed, the list may be out of date: nothing acts on it.
  const settled = !accounts.loading && !accounts.failed;
  const available = {
    password: passwordSignIn,
    providers: providers.data.map((provider) => provider.id),
  };
  const link = async (
    provider: AuthenticationProviderSummary,
  ): Promise<void> => {
    setBusy(provider.id);
    try {
      // `genericOAuth()` providers are Better Auth social providers too, so every provider links through
      // `linkSocial`; a failure is reported as it is. The page leaves for the provider once, here: Better Auth's
      // client would otherwise leave as well.
      const result = await unwrap(
        client.linkSocial({
          provider: provider.id,
          callbackURL: linkCallbackUrl(window.location.href),
          disableRedirect: true,
        }),
      );
      const url = (result as { url?: string } | null)?.url;
      if (url) {
        // Stays busy while the provider's page loads, so a second click starts no second link.
        window.location.assign(url);
        return;
      }
      setBusy(undefined);
    } catch (failure) {
      toaster.show({
        type: 'error',
        title: resolveError(failure)?.message ?? t('account.failed'),
      });
      setBusy(undefined);
    }
  };
  const unlink = async (
    provider: AuthenticationProviderSummary,
    account: LinkedAccount,
  ): Promise<void> => {
    setBusy(provider.id);
    try {
      await unwrap(client.unlinkAccount({ accountId: account.id }));
      toaster.show({ type: 'success', title: t('account.linked.unlinked') });
      accounts.reload();
    } catch (failure) {
      toaster.show({
        type: 'error',
        title: resolveError(failure)?.message ?? t('account.failed'),
      });
    } finally {
      setBusy(undefined);
    }
  };
  return panel(
    <>
      {accounts.failed ? (
        <ListPending
          failed
          error={accounts.error}
          loading={accounts.loading}
          onRetry={accounts.reload}
          message={t('account.linked.loadFailed')}
        />
      ) : null}
      <ul>
        {providers.data.map((provider) => {
          const account = linked.find(
            (item) => item.providerId === provider.id,
          );
          const Icon =
            authenticatorIcon(
              types,
              // A provider the application's code configures has no authenticator, only its kind.
              provider.authenticatorType ?? provider.type,
              provider.id,
            ) ?? KeyRoundIcon;
          return (
            <li
              key={provider.id}
              data-testid={`linked-account-${provider.id}`}
              className='flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3 first:border-t-0'
            >
              <span className='flex text-muted-foreground' aria-hidden>
                <Icon className='size-4' />
              </span>
              <div className='min-w-32 flex-1 text-sm font-medium'>
                {provider.label ?? provider.name}
              </div>
              <span className='text-sm text-muted-foreground'>
                {account
                  ? t('account.linked.linkedAs', { id: account.accountId })
                  : t('account.linked.notLinked')}
              </span>
              {account ? (
                <Button
                  size='sm'
                  variant='outline'
                  disabled={
                    busy !== undefined ||
                    !settled ||
                    !canUnlink(account, linked, available)
                  }
                  onClick={() => setUnlinking({ provider, account })}
                >
                  {busy === provider.id ? <Spinner /> : null}
                  {t('account.linked.unlink')}
                </Button>
              ) : (
                <Button
                  size='sm'
                  variant='outline'
                  disabled={busy !== undefined || !settled}
                  onClick={() => void link(provider)}
                >
                  {busy === provider.id ? <Spinner /> : null}
                  {t('account.linked.link')}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <p className='border-t px-4 py-2 text-xs text-muted-foreground'>
        {t('account.linked.lastMethod')}
      </p>
      <ConfirmDialog
        open={unlinking !== undefined}
        title={t('account.linked.unlinkTitle', {
          name: unlinkingName,
        })}
        description={t('account.linked.unlinkDescription', {
          name: unlinkingName,
        })}
        action={t('account.linked.unlink')}
        onCancel={() => setUnlinking(undefined)}
        onConfirm={() => {
          const target = unlinking;
          setUnlinking(undefined);
          if (target) void unlink(target.provider, target.account);
        }}
      />
    </>,
  );
}
