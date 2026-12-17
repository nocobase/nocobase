import { CircleAlert } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Alert, AlertDescription } from './ui/alert.js';

/** Says which accounts must be connected again, with the action that leads there. */
export function MailReauthorizationNotice({
  message,
  action,
}: {
  readonly message: string;
  readonly action?: ReactNode;
}): ReactElement {
  return (
    <Alert role='status' variant='destructive'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <AlertDescription className='flex min-w-0 items-start gap-3 text-inherit'>
          <CircleAlert aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
          <span className='min-w-0 wrap-anywhere'>{message}</span>
        </AlertDescription>
        {action}
      </div>
    </Alert>
  );
}
