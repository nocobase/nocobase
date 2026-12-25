import { copyText, useToaster } from '@nocobase/app-client';
import { CopyIcon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  useId,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { useAuthenticationErrorResolver } from '../actions/errors.js';
import { useAuthentication } from '../auth-provider.js';
import type { AccountSecurityPanelProps } from '../authenticators.js';
import { CopyValue } from '../pages/copy-value.js';
import { useAuthenticationTranslation } from '../pages/i18n.js';
import { Panel, StatusBadge } from '../pages/shared.js';
import { unwrap } from '../pages/use-account-security.js';
import { setupKeyOf, sixDigits } from '../two-factor-code.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import { Spinner } from './ui/spinner.js';

type Task = 'setup' | 'newCodes' | 'turnOff';

/** Lets a person set up two-factor authentication for themselves, replace their backup codes and turn it off. */
export default function TwoFactorPanel({
  client,
  user,
  accounts,
}: AccountSecurityPanelProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const [task, setTask] = useState<Task>();
  const on = user.twoFactorEnabled === true;
  // `undefined` until the accounts are read: only a person with a password can confirm the change with it.
  const hasPassword = accounts?.some(
    ({ providerId }) => providerId === 'credential',
  );
  const close = (): void => setTask(undefined);
  return (
    <Panel
      title={t('account.twoFactor.title')}
      meta={
        <StatusBadge on={on}>
          {t(`settings.status.${on ? 'enabled' : 'disabled'}`)}
        </StatusBadge>
      }
      actions={
        !hasPassword ? undefined : on ? (
          <>
            <Button
              size='sm'
              variant='outline'
              onClick={() => setTask('newCodes')}
            >
              {t('account.twoFactor.newCodes')}
            </Button>
            <Button
              size='sm'
              variant='outline'
              className='text-destructive'
              onClick={() => setTask('turnOff')}
            >
              {t('account.twoFactor.turnOff')}
            </Button>
          </>
        ) : (
          <Button size='sm' variant='outline' onClick={() => setTask('setup')}>
            {t('account.twoFactor.setUp')}
          </Button>
        )
      }
    >
      <p className='px-4 py-3 text-sm text-muted-foreground'>
        {t(
          `account.twoFactor.${
            on
              ? 'descriptionOn'
              : hasPassword === false
                ? 'noPassword'
                : 'descriptionOff'
          }`,
        )}
      </p>
      {task === 'setup' ? (
        <SetupDialog client={client} onClose={close} />
      ) : task === 'newCodes' ? (
        <NewCodesDialog client={client} onClose={close} />
      ) : task === 'turnOff' ? (
        <TurnOffDialog client={client} onClose={close} />
      ) : null}
    </Panel>
  );
}

interface TaskProps {
  readonly client: AccountSecurityPanelProps['client'];
  readonly onClose: () => void;
}

/** Runs one request of a dialog at a time and keeps why it failed. */
function useRequest() {
  const { t } = useAuthenticationTranslation();
  const resolveError = useAuthenticationErrorResolver();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const run = async (request: () => Promise<void>): Promise<void> => {
    if (pending) return;
    setPending(true);
    setError(undefined);
    try {
      await request();
    } catch (failure) {
      setError(resolveError(failure)?.message ?? t('account.failed'));
    } finally {
      setPending(false);
    }
  };
  return { pending, error, run };
}

/** Password, then the QR code and a first code, then the backup codes. */
function SetupDialog({ client, onClose }: TaskProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { refresh } = useAuthentication();
  const toaster = useToaster();
  const { pending, error, run } = useRequest();
  const codeId = useId();
  const [password, setPassword] = useState('');
  const [enrollment, setEnrollment] = useState<{
    readonly totpURI: string;
    readonly backupCodes: readonly string[];
  }>();
  const [code, setCode] = useState('');
  const [verified, setVerified] = useState(false);

  if (enrollment && verified)
    return (
      <BackupCodesDialog
        codes={enrollment.backupCodes}
        onDone={() => {
          // Verifying replaced this device's session. It is read only now, because the page starts over with another
          // session, and the codes would be gone before anybody saved them.
          void refresh()
            .catch(() => undefined)
            .then(onClose);
        }}
      />
    );
  if (!enrollment)
    return (
      <TaskDialog
        title={t('account.twoFactor.setUpTitle')}
        description={t('account.twoFactor.setUpDescription')}
        action={t('account.twoFactor.continue')}
        ready={password !== ''}
        pending={pending}
        error={error}
        onClose={onClose}
        onSubmit={() =>
          void run(async () => {
            const result = await unwrap(client.twoFactor.enable({ password }));
            if (result.method !== 'totp') return;
            setPassword('');
            setEnrollment(result);
          })
        }
      >
        <PasswordField value={password} onChange={setPassword} />
      </TaskDialog>
    );
  return (
    <TaskDialog
      key='scan'
      title={t('account.twoFactor.setUpTitle')}
      description={t('account.twoFactor.scan')}
      action={t('account.twoFactor.verify')}
      ready={code.length === 6}
      pending={pending}
      error={error}
      onClose={onClose}
      onSubmit={() =>
        void run(async () => {
          await unwrap(client.twoFactor.verifyTotp({ code }));
          setVerified(true);
          toaster.show({
            type: 'success',
            title: t('account.twoFactor.turnedOn'),
          });
        })
      }
    >
      {/* Drawn in the browser: the secret inside it goes to no other service. */}
      <div className='mx-auto rounded-lg border bg-white p-3'>
        <QRCodeSVG
          value={enrollment.totpURI}
          size={176}
          title={t('account.twoFactor.qrCode')}
        />
      </div>
      <div className='grid gap-2'>
        <p className='text-sm text-muted-foreground'>
          {t('account.twoFactor.keyHint')}
        </p>
        <CopyValue
          value={setupKeyOf(enrollment.totpURI)}
          label={t('account.twoFactor.key')}
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor={codeId} required>
          {t('account.twoFactor.code')}
        </Label>
        <Input
          id={codeId}
          autoFocus
          required
          autoComplete='one-time-code'
          inputMode='numeric'
          className='font-mono'
          disabled={pending}
          value={code}
          onChange={(event) => setCode(sixDigits(event.target.value))}
        />
      </div>
    </TaskDialog>
  );
}

function NewCodesDialog({ client, onClose }: TaskProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { pending, error, run } = useRequest();
  const [password, setPassword] = useState('');
  const [codes, setCodes] = useState<readonly string[]>();
  if (codes) return <BackupCodesDialog codes={codes} onDone={onClose} />;
  return (
    <TaskDialog
      title={t('account.twoFactor.newCodesTitle')}
      description={t('account.twoFactor.newCodesDescription')}
      action={t('account.twoFactor.createCodes')}
      ready={password !== ''}
      pending={pending}
      error={error}
      onClose={onClose}
      onSubmit={() =>
        void run(async () => {
          const result = await unwrap(
            client.twoFactor.generateBackupCodes({ password }),
          );
          setCodes(result.backupCodes);
        })
      }
    >
      <PasswordField value={password} onChange={setPassword} />
    </TaskDialog>
  );
}

function TurnOffDialog({ client, onClose }: TaskProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const { refresh } = useAuthentication();
  const toaster = useToaster();
  const { pending, error, run } = useRequest();
  const [password, setPassword] = useState('');
  return (
    <TaskDialog
      title={t('account.twoFactor.turnOffTitle')}
      description={t('account.twoFactor.turnOffDescription')}
      action={t('account.twoFactor.turnOff')}
      destructive
      ready={password !== ''}
      pending={pending}
      error={error}
      onClose={onClose}
      onSubmit={() =>
        void run(async () => {
          await unwrap(client.twoFactor.disable({ password }));
          toaster.show({
            type: 'success',
            title: t('account.twoFactor.turnedOff'),
          });
          // Turning it off replaced this device's session.
          await refresh().catch(() => undefined);
          onClose();
        })
      }
    >
      <PasswordField value={password} onChange={setPassword} />
    </TaskDialog>
  );
}

function PasswordField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const id = useId();
  return (
    <div className='grid gap-2'>
      <Label htmlFor={id} required>
        {t('account.password.current')}
      </Label>
      <Input
        id={id}
        type='password'
        autoFocus
        required
        autoComplete='current-password'
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** One step: what it is about, its fields, and the button that sends it. */
function TaskDialog({
  title,
  description,
  action,
  destructive = false,
  ready,
  pending,
  error,
  onClose,
  onSubmit,
  children,
}: {
  readonly title: string;
  readonly description: string;
  readonly action: string;
  readonly destructive?: boolean;
  readonly ready: boolean;
  readonly pending: boolean;
  readonly error?: string;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (ready) onSubmit();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        // It stays until the request is answered, so what it answers, such as the backup codes, is never lost.
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <form className='grid min-w-0 gap-4' onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          {error ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={pending}
              onClick={onClose}
            >
              {t('account.cancel')}
            </Button>
            <Button
              type='submit'
              variant={destructive ? 'destructive' : 'default'}
              disabled={pending || !ready}
            >
              {pending ? <Spinner /> : null}
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Shows new backup codes, the only time they can be read; it closes only once the person says they have them. */
function BackupCodesDialog({
  codes,
  onDone,
}: {
  readonly codes: readonly string[];
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useAuthenticationTranslation();
  const toaster = useToaster();
  return (
    <Dialog open>
      <DialogContent className='sm:max-w-md' showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t('account.twoFactor.codesTitle')}</DialogTitle>
          <DialogDescription>
            {t('account.twoFactor.codesDescription')}
          </DialogDescription>
        </DialogHeader>
        <ul className='grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg bg-muted px-4 py-3 text-center font-mono text-sm'>
          {codes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
        <DialogFooter>
          <Button
            variant='outline'
            onClick={(event) => {
              // Inside a dialog the fallback for plain HTTP needs an element of that dialog.
              const container = event.currentTarget.parentElement ?? undefined;
              void copyText(codes.join('\n'), { container }).then((copied) =>
                toaster.show(
                  copied
                    ? { type: 'success', title: t('authenticatorUi.copied') }
                    : { type: 'error', title: t('authenticatorUi.copyFailed') },
                ),
              );
            }}
          >
            <CopyIcon aria-hidden />
            {t('account.twoFactor.copyCodes')}
          </Button>
          <Button onClick={onDone}>{t('account.twoFactor.done')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
