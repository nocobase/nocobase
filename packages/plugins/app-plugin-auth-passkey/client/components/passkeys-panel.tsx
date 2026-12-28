import { useToaster } from '@nocobase/app-client';
import {
  useAuthenticationErrorResolver,
  type AccountSecurityPanelProps,
} from '@nocobase/app-plugin-authentication/client';
import { Panel } from '@nocobase/app-plugin-authentication/client/settings-components';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import { AUTH_PASSKEY_NAMESPACE } from '../namespace.js';
import { addPasskey, unwrap, type Passkey } from '../passkeys.js';
import { RowActions } from './row-actions.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog.js';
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

/** The column of the name in the `passkey` table. */
const NAME_LENGTH = 255;

type Task =
  | { readonly kind: 'add' }
  | { readonly kind: 'rename' | 'delete'; readonly passkey: Passkey };

interface PasskeyList {
  readonly items?: readonly Passkey[];
  readonly error?: unknown;
  readonly loading: boolean;
}

/** Lets a person add passkeys to their account, and rename and delete them. */
export default function PasskeysPanel({
  client,
  user,
}: AccountSecurityPanelProps): ReactElement {
  const { t } = useTranslation(AUTH_PASSKEY_NAMESPACE);
  const { locale } = useLocale();
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const [list, setList] = useState<PasskeyList>({ loading: true });
  const [attempt, setAttempt] = useState(0);
  const [task, setTask] = useState<Task>();
  const [deleting, setDeleting] = useState(false);
  const personId = user.id;

  useEffect(() => {
    let active = true;
    unwrap<readonly Passkey[]>(client.passkey.listUserPasskeys()).then(
      (items) => {
        if (active) setList({ items, loading: false });
      },
      (error: unknown) => {
        if (active)
          setList(({ items }) => ({
            items,
            error: error ?? true,
            loading: false,
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, client, personId]);
  const reload = useCallback(() => {
    setList((current) => ({ ...current, loading: true }));
    setAttempt((value) => value + 1);
  }, []);

  const nameOf = ({ name }: Passkey): string =>
    name?.trim() || t('panel.unnamed');
  const factsOf = (passkey: Passkey): readonly string[] => [
    t(`panel.${passkey.deviceType === 'singleDevice' ? 'single' : 'multi'}`),
    t(`panel.${passkey.backedUp ? 'backedUp' : 'notBackedUp'}`),
    ...(passkey.createdAt
      ? [
          t('panel.addedAt', {
            date: new Intl.DateTimeFormat(locale, {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(passkey.createdAt)),
          }),
        ]
      : []),
  ];
  const done = (message: string): void => {
    setTask(undefined);
    toaster.show({ type: 'success', title: message });
    reload();
  };
  const remove = async ({ id }: Passkey): Promise<void> => {
    setTask(undefined);
    setDeleting(true);
    try {
      await unwrap(client.passkey.deletePasskey({ id }));
      done(t('panel.deleted'));
    } catch (error) {
      toaster.show({
        type: 'error',
        title: resolveError(error)?.message ?? '',
      });
    } finally {
      setDeleting(false);
    }
  };

  const { items, error, loading } = list;
  return (
    <Panel
      title={t('panel.title')}
      actions={
        <Button
          size='sm'
          variant='outline'
          onClick={() => setTask({ kind: 'add' })}
        >
          {t('panel.add')}
        </Button>
      }
    >
      <p className='px-4 py-3 text-sm text-muted-foreground'>
        {t('panel.intro')}
        {items?.length === 0 ? ` ${t('panel.empty')}` : null}
      </p>
      {error ? (
        <div
          role='alert'
          className='flex flex-wrap items-center gap-3 border-t px-4 py-3 text-sm'
        >
          {t('panel.loadFailed')}
          <Button
            size='sm'
            variant='outline'
            disabled={loading}
            onClick={reload}
          >
            {loading ? <Spinner /> : null}
            {t('panel.retry')}
          </Button>
        </div>
      ) : null}
      {!items && !error ? (
        <div className='flex justify-center border-t py-4'>
          <Spinner />
        </div>
      ) : null}
      {items?.length ? (
        <ul className='divide-y border-t'>
          {items.map((passkey) => (
            <li key={passkey.id} className='flex items-center gap-3 px-4 py-3'>
              <div className='min-w-0 flex-1'>
                <p className='text-sm font-medium break-words'>
                  {nameOf(passkey)}
                </p>
                <p className='flex flex-wrap gap-x-4 text-xs text-muted-foreground'>
                  {factsOf(passkey).map((fact) => (
                    <span key={fact}>{fact}</span>
                  ))}
                </p>
              </div>
              <RowActions
                label={t('panel.actions', { name: nameOf(passkey) })}
                actions={[
                  {
                    key: 'rename',
                    label: t('panel.rename'),
                    disabled: loading || deleting,
                    onClick: () => setTask({ kind: 'rename', passkey }),
                  },
                  {
                    key: 'delete',
                    label: t('panel.delete'),
                    destructive: true,
                    disabled: loading || deleting,
                    onClick: () => setTask({ kind: 'delete', passkey }),
                  },
                ]}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {task?.kind === 'add' ? (
        <NameDialog
          title={t('panel.addTitle')}
          description={t('panel.addDescription')}
          action={t('panel.add')}
          onClose={() => setTask(undefined)}
          onSubmit={async (name) => {
            await addPasskey(client, name);
            done(t('panel.added'));
          }}
        />
      ) : task?.kind === 'rename' ? (
        <NameDialog
          title={t('panel.renameTitle')}
          initial={task.passkey.name ?? ''}
          action={t('panel.save')}
          onClose={() => setTask(undefined)}
          onSubmit={async (name) => {
            await unwrap(
              client.passkey.updatePasskey({ id: task.passkey.id, name }),
            );
            done(t('panel.renamed'));
          }}
        />
      ) : task?.kind === 'delete' ? (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open) setTask(undefined);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('panel.deleteTitle', { name: nameOf(task.passkey) })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('panel.deleteDescription')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('panel.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                onClick={() => void remove(task.passkey)}
              >
                {t('panel.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </Panel>
  );
}

/** Asks for the name of a passkey. It stays open, with the reason, when the request fails. */
function NameDialog({
  title,
  description,
  initial = '',
  action,
  onClose,
  onSubmit,
}: {
  readonly title: string;
  readonly description?: string;
  readonly initial?: string;
  readonly action: string;
  readonly onClose: () => void;
  readonly onSubmit: (name: string) => Promise<void>;
}): ReactElement {
  const { t } = useTranslation(AUTH_PASSKEY_NAMESPACE);
  const resolveError = useAuthenticationErrorResolver();
  const id = useId();
  const [name, setName] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const ready = name.trim() !== '' && !pending;
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!ready) return;
    setPending(true);
    setError(undefined);
    try {
      await onSubmit(name.trim());
    } catch (failure) {
      setError(resolveError(failure)?.message);
      setPending(false);
    }
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        // The browser's own dialog is open while the request runs.
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <form
          noValidate
          className='grid min-w-0 gap-4'
          onSubmit={(event) => void submit(event)}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>
          <div className='grid gap-2'>
            <Label htmlFor={id} required>
              {t('panel.name')}
            </Label>
            <Input
              id={id}
              autoFocus
              required
              autoComplete='off'
              maxLength={NAME_LENGTH}
              placeholder={t('panel.placeholder')}
              disabled={pending}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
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
              {t('panel.cancel')}
            </Button>
            <Button type='submit' disabled={!ready}>
              {pending ? <Spinner /> : null}
              {action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
