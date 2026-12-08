import { type ReactElement } from 'react';
import { Label } from '#components/ui/label';

/** Groups a key form field with its label and help text. */
export function Row({
  label,
  htmlFor,
  children,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly children: ReactElement;
}): ReactElement {
  return (
    <div className='grid min-w-0 gap-1.5 md:grid-cols-[8rem_1fr] md:gap-4'>
      {htmlFor ? (
        <Label htmlFor={htmlFor} className='md:pt-2'>
          {label}
        </Label>
      ) : (
        <span className='text-sm font-medium md:pt-2'>{label}</span>
      )}
      <div className='min-w-0'>{children}</div>
    </div>
  );
}
