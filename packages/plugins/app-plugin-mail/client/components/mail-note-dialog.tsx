import {
  useNavigationGuard,
  useOverlayBackDismiss,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement, type RefObject } from 'react';

import {
  useMailDiscardConfirm,
  useMailLeaveGuard,
} from '../hooks/use-mail-discard-confirm.js';
import { mailErrorMessage } from '../mail-client.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { MailFormError } from './mail-form-error.js';
import { Button } from './ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import { Textarea } from './ui/textarea.js';

/**
 * Edits the private note of one message, open for as long as it is rendered: it asks before closing drops unsaved text,
 * and stays open with the text until `onSave` succeeds.
 */
export function MailNoteDialog({
  labels,
  note,
  onSave,
  onClose,
  finalFocus,
}: {
  readonly labels: {
    readonly note: string;
    readonly notePlaceholder: string;
    readonly saveNote: string;
    readonly close?: string;
  };
  /** The saved note. */
  readonly note: string;
  readonly onSave: (note: string) => void | Promise<void>;
  readonly onClose: () => void;
  readonly finalFocus?: RefObject<HTMLElement | null>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [value, setValue] = useState(note);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  // Going back on a phone uses up the dialog's history entry even when the dialog stays open. It takes a new one then,
  // so the next Back asks again instead of closing the message behind.
  const [backUsed, setBackUsed] = useState(false);
  const dirty = value !== note;
  const discard = useMailDiscardConfirm(dirty, () => setBackUsed(false));
  // Nothing leaves while saving; registered before the leave guard, so that one does not ask meanwhile.
  useNavigationGuard(() => !saving);
  const leaveDialog = useMailLeaveGuard(dirty);

  const close = (): void => {
    if (!saving) discard.confirm(onClose);
  };
  useOverlayBackDismiss({
    open: !backUsed,
    onDismiss: () => {
      setBackUsed(true);
      close();
    },
  });

  const save = async (): Promise<void> => {
    if (saving || !dirty) return;
    setSaving(true);
    setError(undefined);
    try {
      await onSave(value);
      onClose();
    } catch (cause) {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
      setBackUsed(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      backDismiss={false}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      open
    >
      <DialogContent closeLabel={labels.close} finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>{labels.note}</DialogTitle>
        </DialogHeader>
        <MailFormError message={error} />
        <Textarea
          aria-label={labels.note}
          autoFocus
          className='min-h-28'
          onChange={(event) => setValue(event.target.value)}
          placeholder={labels.notePlaceholder}
          readOnly={saving}
          value={value}
        />
        <DialogFooter>
          <Button
            disabled={saving}
            onClick={close}
            type='button'
            variant='outline'
          >
            {t('workspace.cancel', { defaultValue: 'Cancel' })}
          </Button>
          <Button
            disabled={saving || !dirty}
            onClick={() => void save()}
            type='button'
          >
            {saving
              ? t('workspace.savingNote', { defaultValue: 'Saving…' })
              : labels.saveNote}
          </Button>
        </DialogFooter>
        {discard.dialog}
        {leaveDialog}
      </DialogContent>
    </Dialog>
  );
}
