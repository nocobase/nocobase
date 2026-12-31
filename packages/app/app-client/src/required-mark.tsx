import type { ReactElement } from 'react';

export interface RequiredMarkProps {
  /** Extra classes for the place it is used in, such as `ms-1` after inline text. */
  readonly className?: string;
}

/**
 * The asterisk of a required field, after the field's name. The `required` prop of `Label` and `FieldLabel` renders it;
 * use it directly only where the name is not in one of those, in a `flex items-center gap-1` row. It is hidden from
 * screen readers, which read the control's own `required` or `aria-required`.
 */
export function RequiredMark({ className }: RequiredMarkProps): ReactElement {
  return (
    <span
      aria-hidden='true'
      data-slot='required-mark'
      className={`shrink-0 align-middle text-xs leading-none font-normal text-destructive${className ? ` ${className}` : ''}`}
    >
      *
    </span>
  );
}
