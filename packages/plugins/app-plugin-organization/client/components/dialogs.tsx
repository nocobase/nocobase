/**
 * The two dialogs the pages share: a confirmation for a change that needs one, and the department name form used to
 * create and rename. Both stay open while the request runs and show a refusal inside instead of closing.
 */
import { AlertCircleIcon } from 'lucide-react';
import { useId, useState, type FormEvent, type ReactElement } from 'react';

import { useErrorMessage, useOrganizationTranslation } from '../lib/i18n.js';
import { Alert, AlertDescription } from './ui/alert.js';
import {
  AlertDialog,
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

export function ErrorAlert({
  message,
}: {
  readonly message: string;
}): ReactElement {
  return (
    <Alert variant='destructive'>
      <AlertCircleIcon />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly confirmLabel: string;
  readonly destructive?: boolean;
  readonly onConfirm: () => Promise<void>;
  readonly onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive,
  onConfirm,
  onClose,
}: ConfirmDialogProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const message = useErrorMessage();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const confirm = async () => {
    setPending(true);
    setError(undefined);
    try {
      await onConfirm();
      onClose();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setPending(false);
    }
  };
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) {
          setError(undefined);
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error ? <ErrorAlert message={error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>
            {t('actions.cancel')}
          </AlertDialogCancel>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={pending}
            onClick={() => void confirm()}
          >
            {pending ? <Spinner /> : null}
            {confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface NameDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly description?: string;
  readonly initialName?: string;
  readonly submitLabel: string;
  readonly onSubmit: (name: string) => Promise<void>;
  readonly onClose: () => void;
}

/** A name of 1 to 100 characters after trimming; the server also refuses a sibling with the same name. */
export function NameDialog({
  open,
  title,
  description,
  initialName = '',
  submitLabel,
  onSubmit,
  onClose,
}: NameDialogProps): ReactElement {
  const { t } = useOrganizationTranslation();
  const message = useErrorMessage();
  const id = useId();
  const [name, setName] = useState(initialName);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const [opened, setOpened] = useState(open);
  if (open !== opened) {
    // Start from the given name each time the dialog opens.
    setOpened(open);
    if (open) {
      setName(initialName);
      setError(undefined);
    }
  }
  const trimmed = name.trim();
  const tooLong = Array.from(trimmed).length > 100;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed || tooLong || pending) return;
    setPending(true);
    setError(undefined);
    try {
      await onSubmit(trimmed);
      onClose();
    } catch (reason) {
      setError(message(reason));
    } finally {
      setPending(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !pending) onClose();
      }}
    >
      <DialogContent>
        <form className='grid gap-5' onSubmit={(event) => void submit(event)}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>
          <div className='grid gap-2'>
            <Label htmlFor={`${id}-name`}>{t('fields.name')}</Label>
            <Input
              id={`${id}-name`}
              value={name}
              autoFocus
              aria-invalid={tooLong || undefined}
              aria-describedby={tooLong ? `${id}-error` : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            {tooLong ? (
              <p id={`${id}-error`} className='text-sm text-destructive'>
                {t('errors.INVALID_DEPARTMENT_NAME')}
              </p>
            ) : null}
          </div>
          {error ? <ErrorAlert message={error} /> : null}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={pending}
              onClick={onClose}
            >
              {t('actions.cancel')}
            </Button>
            <Button type='submit' disabled={!trimmed || tooLong || pending}>
              {pending ? <Spinner /> : null}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
