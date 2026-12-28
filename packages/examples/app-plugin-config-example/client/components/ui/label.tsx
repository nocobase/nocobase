import { RequiredMark } from '@nocobase/app-client';
import * as React from 'react';

import { cn } from 'cn';

function Label({
  className,
  required = false,
  children,
  ...props
}: React.ComponentProps<'label'> & {
  /** Shows the required mark after the text; the control says it is required with its own attribute. */
  required?: boolean;
}): React.ReactElement {
  return (
    <label
      data-slot='label'
      className={cn(
        'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className,
        required && 'gap-1',
      )}
      {...props}
    >
      {children}
      {required ? <RequiredMark /> : null}
    </label>
  );
}

export { Label };
