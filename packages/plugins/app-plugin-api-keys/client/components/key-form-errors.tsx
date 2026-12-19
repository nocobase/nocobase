/** Field-level and form-level errors of the key creation forms, and moving focus to the first one. */
import { CircleAlert } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Field, FieldError, FieldLabel } from '#components/ui/field';
import { errorId } from '../lib/key-form-errors.js';

/** A form field: its label above the control, an optional required mark, and its error right below the control. */
export function KeyFormField({
  label,
  htmlFor,
  required = false,
  error,
  errorFor,
  children,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly required?: boolean;
  readonly error?: string;
  /** The id of the control the error describes; `htmlFor` by default. */
  readonly errorFor?: string;
  readonly children: ReactElement;
}): ReactElement {
  const describes = errorFor ?? htmlFor;
  const mark = required ? (
    <span aria-hidden='true' className='text-destructive'>
      *
    </span>
  ) : null;
  return (
    <Field data-invalid={error ? true : undefined} className='min-w-0 gap-1.5'>
      {htmlFor ? (
        <FieldLabel htmlFor={htmlFor} className='gap-0.5'>
          {label}
          {mark}
        </FieldLabel>
      ) : (
        <span className='flex w-fit gap-0.5 text-sm leading-snug font-medium'>
          {label}
          {mark}
        </span>
      )}
      <div className='min-w-0 text-foreground'>{children}</div>
      {error && describes ? (
        <FieldError id={errorId(describes)}>{error}</FieldError>
      ) : null}
    </Field>
  );
}

/** An error about the whole form, at its top; focused when a submission fails for it. */
export function KeyFormAlert({
  id,
  children,
}: {
  readonly id: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Alert
      id={id}
      tabIndex={-1}
      variant='destructive'
      className='outline-none focus-visible:ring-3 focus-visible:ring-destructive/20'
    >
      <CircleAlert aria-hidden='true' />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
