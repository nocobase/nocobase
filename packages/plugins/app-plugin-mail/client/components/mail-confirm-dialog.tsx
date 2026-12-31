import type { ReactElement, ReactNode } from 'react';

import { MailFormError } from './mail-form-error.js';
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

/**
 * Asks once before a change that cannot be taken back or that reaches further than one item. A failed attempt keeps it
 * open and shows `error`; while `busy` it cannot be closed.
 */
export function MailConfirmDialog({
  open,
  title,
  description,
  children,
  error,
  confirmLabel,
  busyLabel,
  cancelLabel,
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly description?: string;
  /** What the change applies to, such as the name of the item, between the description and the buttons. */
  readonly children?: ReactNode;
  /** Why the confirmed change failed. */
  readonly error?: string;
  readonly confirmLabel: string;
  /** Replaces `confirmLabel` while `busy`. */
  readonly busyLabel?: string;
  readonly cancelLabel: string;
  readonly destructive?: boolean;
  readonly busy?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): ReactElement {
  return (
    <AlertDialog
      onOpenChange={(next) => {
        if (!next && !busy) onCancel();
      }}
      open={open}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        {children ? (
          // Centered under the title on a phone, as the header is.
          <div className='text-center sm:text-left'>{children}</div>
        ) : null}
        <MailFormError message={error} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={onConfirm}
            variant={destructive ? 'destructive' : 'default'}
          >
            {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
