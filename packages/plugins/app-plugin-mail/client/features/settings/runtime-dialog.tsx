import { useTranslation } from '@nocobase/i18n/client';
import {
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { FieldGroup } from '../../components/ui/field.js';
import { useMailDiscardConfirm } from '../../hooks/use-mail-discard-confirm.js';
import {
  mailErrorMessage,
  type MailSettingsChange,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useSavedToast } from './hooks.js';

type SavedRuntime = MailSettingsOverview['runtime'] & MailSettingsChange;

/**
 * The frame of a runtime settings form: the title, Save and Cancel, the failure above the fields and the question
 * before unsaved changes are lost. `save` returns `false` when a field is invalid, which keeps the dialog open.
 */
export function RuntimeDialog({
  id,
  title,
  dirty,
  pending = false,
  save,
  isReverted,
  onClose,
  onSaved,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly dirty: boolean;
  /** Whether Save has something to send although nobody typed it, such as a generated secret. */
  readonly pending?: boolean;
  readonly save: () => false | Promise<SavedRuntime>;
  /** Whether an emptied field still has a value, which the deployment gives. */
  readonly isReverted?: (saved: SavedRuntime) => boolean;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const showSaved = useSavedToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const discard = useMailDiscardConfirm(dirty);
  const close = () => {
    if (!saving) discard.confirm(onClose);
  };
  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    setError(undefined);
    if (!dirty && !pending) {
      onClose();
      return;
    }
    const request = save();
    if (!request) return;
    setSaving(true);
    try {
      const saved = await request;
      showSaved(
        t('pages.settings.runtime.saved', { defaultValue: 'Settings saved' }),
        saved,
        isReverted?.(saved),
      );
      onSaved();
    } catch (cause) {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
    >
      <DialogContent
        className='max-w-xl'
        closeLabel={t('pages.settings.close', { defaultValue: 'Close' })}
      >
        <DialogHeader className='pr-10'>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className='mt-5'
          id={id}
          noValidate
          onSubmit={(event) => void submit(event)}
        >
          <FieldGroup className='gap-4'>
            {error ? (
              <p
                className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive'
                role='alert'
              >
                {error}
              </p>
            ) : null}
            {children}
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button disabled={saving} onClick={close} variant='outline'>
            {t('pages.settings.form.cancel', { defaultValue: 'Cancel' })}
          </Button>
          <Button disabled={saving} form={id} type='submit'>
            {t('pages.settings.form.save', { defaultValue: 'Save' })}
          </Button>
        </DialogFooter>
        {discard.dialog}
      </DialogContent>
    </Dialog>
  );
}
