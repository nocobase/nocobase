/** What a form sends: the values of the fields it may write, and the required ones left empty (ui.md 4.2). */
import type { ApprovalFieldView } from '../../shared/views.js';

export type FormValues = Record<string, unknown>;
export type FormErrors = Readonly<Record<string, string>>;

export const isEditable = (field: ApprovalFieldView): boolean =>
  field.permission === 'edit' || field.permission === 'req';

/**
 * The values of the fields this form may write: what a submit sends. A `draft` leaves out an emptied field that cannot
 * hold null; a submission still sends it, so the server names the field.
 */
export function writableValues(
  fields: readonly ApprovalFieldView[],
  values: FormValues,
  draft = false,
): FormValues {
  const result: FormValues = {};
  for (const field of fields) {
    const value = values[field.name];
    if (!isEditable(field) || value === undefined) continue;
    if (draft && value === null && field.nullable === false) continue;
    result[field.name] = value;
  }
  return result;
}

export const isEmptyFormValue = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/** The required fields left empty, before the server says so (ui.md 4.2): `req` in `permissions.json`. */
export function requiredErrors(
  fields: readonly ApprovalFieldView[],
  values: FormValues,
  message: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields)
    if (field.permission === 'req' && isEmptyFormValue(values[field.name]))
      errors[field.name] = message;
  return errors;
}
