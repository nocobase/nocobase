/** Validation helpers of the key creation forms: field errors, server error codes and moving focus to the first error. */

/** Errors keyed by field: `name`, `scope`, `expiry`, `permissions`, or `records:<business>` for a row's records. */
export type KeyFieldErrors = Readonly<Record<string, string>>;

/** The fields of a key form a server error code belongs to; any other code is about the whole form. */
const SERVER_FIELDS: Readonly<Record<string, string>> = {
  INVALID_NAME: 'name',
  EXPIRY_REQUIRED: 'expiry',
  INVALID_EXPIRY: 'expiry',
  EMPTY_SCOPE: 'permissions',
  SAME_AS_ME_DISABLED: 'scope',
};

/** The field a server error code points at, when the form shows that field. */
export function serverErrorField(
  reason: string | undefined,
  fields: readonly string[],
): string | undefined {
  const field = reason ? SERVER_FIELDS[reason] : undefined;
  return field && fields.includes(field) ? field : undefined;
}

/** Whether a key name is missing: empty or only spaces. */
export function isNameMissing(name: string): boolean {
  return !name.trim();
}

/** The id of the message describing the control with id `id`. */
export function errorId(id: string): string {
  return `${id}-error`;
}

/** The props that mark a control invalid and point it at its error message. */
export function invalidProps(
  id: string,
  error: unknown,
): { 'aria-invalid'?: true; 'aria-describedby'?: string } {
  return error ? { 'aria-invalid': true, 'aria-describedby': errorId(id) } : {};
}

/** Removes the error of `field`, keeping the same object when it has none, so an edit does not re-render for nothing. */
export function withoutError(
  errors: KeyFieldErrors,
  field: string,
): KeyFieldErrors {
  if (!(field in errors)) return errors;
  const { [field]: _removed, ...rest } = errors;
  return rest;
}

/**
 * Focuses the first element of `ids` that is on the page and scrolls it to the middle of the viewport, clear of the
 * page's top bar and the form's floating actions. A group, such as a radio group, hands focus to its tab stop. An
 * element taller than half the viewport, such as a permission table on a phone, centers its error message instead, so
 * the message shows without scrolling while focus stays on the element.
 */
export function focusFirst(ids: readonly string[]): void {
  for (const id of ids) {
    const element = document.getElementById(id);
    if (!element) continue;
    const target = element.matches('input, textarea, button, [tabindex]')
      ? element
      : ([
          '[aria-checked="true"]:not(:disabled)',
          '[tabindex="0"]',
          'button:not(:disabled)',
        ]
          .map((selector) => element.querySelector<HTMLElement>(selector))
          .find(Boolean) ?? element);
    target.focus({ preventScroll: true });
    const describedBy = element.getAttribute('aria-describedby');
    const message = describedBy ? document.getElementById(describedBy) : null;
    const tall =
      element.getBoundingClientRect().height > window.innerHeight / 2;
    (tall && message ? message : element).scrollIntoView?.({ block: 'center' });
    return;
  }
}
