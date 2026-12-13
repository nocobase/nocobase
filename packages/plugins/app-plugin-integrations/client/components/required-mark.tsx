import type { ReactElement } from 'react';

/**
 * The mark after a required field's label, the same one `IntegrationSecretInput` shows with `required`. Put it inside
 * the `FieldLabel` and give the input `required`, so Save asks for the value the browser's way too.
 */
export function IntegrationRequiredMark(): ReactElement {
  return (
    <span aria-hidden className='text-destructive'>
      *
    </span>
  );
}
