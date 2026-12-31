import type { ReactElement } from 'react';

import { Button } from './ui/button.js';

interface MailManagementFormActionsProps {
  readonly editing: boolean;
  readonly busy: boolean;
  readonly disabled: boolean;
  readonly submitLabel: string;
  readonly savingLabel: string;
  readonly cancelLabel: string;
  readonly onSubmit: () => void;
  readonly onCancel: () => void;
}

/** The buttons at the foot of a signature, template or label form, which stay in place while its fields scroll. */
export function MailManagementFormActions({
  editing,
  busy,
  disabled,
  submitLabel,
  savingLabel,
  cancelLabel,
  onSubmit,
  onCancel,
}: MailManagementFormActionsProps): ReactElement {
  return (
    <div className='flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-4 py-3'>
      {/* A new item has nothing to go back to. */}
      {editing ? (
        <Button
          disabled={busy}
          onClick={onCancel}
          type='button'
          variant='outline'
        >
          {cancelLabel}
        </Button>
      ) : null}
      <Button disabled={busy || disabled} onClick={onSubmit} type='button'>
        {busy ? savingLabel : submitLabel}
      </Button>
    </div>
  );
}
