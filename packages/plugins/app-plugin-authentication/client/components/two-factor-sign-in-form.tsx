import { useToaster } from '@nocobase/app-client';
import { useId, useState, type FormEvent, type ReactElement } from 'react';

import { useAuthenticationErrorResolver } from '../actions/errors.js';
import { useExclusiveSubmission } from '../actions/submission.js';
import { useAuthentication } from '../auth-provider.js';
import { useAuthenticationTranslation, useDuration } from '../pages/i18n.js';
import { usePasswordResetCapability } from '../password-reset-capability.js';
import { useTwoFactorChallengeState } from '../two-factor-challenge.js';
import { sixDigits } from '../two-factor-code.js';
import { Button } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import { Spinner } from './ui/spinner.js';

/** The server no longer waits for a code: the password has to be entered again. */
const CHALLENGE_OVER: ReadonlySet<string> = new Set([
  'INVALID_TWO_FACTOR_COOKIE',
  'TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE',
]);

/** The second step of a password sign-in: the code of the authenticator app, or a backup code. */
export default function TwoFactorSignInForm(): ReactElement {
  const { t } = useAuthenticationTranslation();
  const duration = useDuration();
  const { client, refresh } = useAuthentication();
  const { end } = useTwoFactorChallengeState();
  const resolveError = useAuthenticationErrorResolver();
  const exclusive = useExclusiveSubmission();
  const toaster = useToaster();
  const trustDeviceDays =
    usePasswordResetCapability().data?.trustDeviceDays ?? 0;
  const id = useId();
  const [backup, setBackup] = useState(false);
  const [code, setCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const ready = backup ? code.trim() !== '' : code.length === 6;

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (!ready) return;
    void exclusive(async (current) => {
      setPending(true);
      setError(undefined);
      try {
        const input = {
          code: code.trim(),
          ...(trustDeviceDays && trustDevice ? { trustDevice: true } : {}),
        };
        if (backup)
          await client.twoFactor.verifyBackupCode(input, { throw: true });
        else await client.twoFactor.verifyTotp(input, { throw: true });
      } catch (cause) {
        const failure = resolveError(cause);
        if (failure?.code && CHALLENGE_OVER.has(failure.code)) {
          toaster.show({ type: 'error', title: failure.message });
          end();
        } else if (current()) {
          setError(failure?.message);
          setPending(false);
        }
        return;
      }
      // The code is spent and the session issued, so this step is over even when the session cannot be read.
      try {
        await refresh();
      } catch (cause) {
        toaster.show({
          type: 'error',
          title: resolveError(cause)?.message ?? '',
        });
      }
      end();
    });
  };

  return (
    <form className='grid gap-5' noValidate onSubmit={submit}>
      <p className='text-sm text-muted-foreground'>
        {t(`twoFactorSignIn.${backup ? 'backupDescription' : 'description'}`)}
      </p>
      <div className='grid gap-2'>
        <Label htmlFor={`${id}-code`}>
          {t(`twoFactorSignIn.${backup ? 'backupCode' : 'code'}`)}
        </Label>
        <Input
          // Another field, not the same one renamed: it takes the focus, and the browser offers what fits it.
          key={backup ? 'backup' : 'code'}
          id={`${id}-code`}
          name='code'
          autoFocus
          autoComplete={backup ? 'off' : 'one-time-code'}
          autoCapitalize='none'
          spellCheck={false}
          inputMode={backup ? 'text' : 'numeric'}
          className='font-mono'
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={code}
          onChange={(event) =>
            setCode(backup ? event.target.value : sixDigits(event.target.value))
          }
        />
        {error ? (
          <p
            id={`${id}-error`}
            role='alert'
            className='text-sm text-destructive'
          >
            {error}
          </p>
        ) : null}
      </div>
      {trustDeviceDays ? (
        <Label className='flex items-center gap-2 leading-snug font-normal'>
          <Checkbox
            checked={trustDevice}
            onCheckedChange={(checked) => setTrustDevice(checked)}
          />
          {t('twoFactorSignIn.trust', {
            duration: duration(trustDeviceDays * 86_400),
          })}
        </Label>
      ) : null}
      <Button type='submit' className='w-full' disabled={pending || !ready}>
        {pending ? <Spinner /> : null}
        {t('twoFactorSignIn.submit')}
      </Button>
      <div className='flex flex-wrap justify-between gap-x-4 gap-y-1'>
        <Button
          type='button'
          variant='link'
          size='sm'
          className='px-0'
          disabled={pending}
          onClick={() => {
            setBackup(!backup);
            setCode('');
            setError(undefined);
          }}
        >
          {t(`twoFactorSignIn.${backup ? 'useApp' : 'useBackup'}`)}
        </Button>
        <Button
          type='button'
          variant='link'
          size='sm'
          className='px-0 text-muted-foreground'
          disabled={pending}
          onClick={end}
        >
          {t('twoFactorSignIn.back')}
        </Button>
      </div>
    </form>
  );
}
