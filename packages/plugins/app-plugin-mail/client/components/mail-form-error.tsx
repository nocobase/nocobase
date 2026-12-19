import { AlertCircleIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import { Alert, AlertDescription } from './ui/alert.js';

/** Why a request failed, above the form or list it belongs to; nothing while there is no message. */
export function MailFormError({
  message,
}: {
  readonly message?: string;
}): ReactElement | null {
  return message ? (
    <Alert variant='destructive'>
      <AlertCircleIcon />
      <AlertDescription className='wrap-anywhere'>{message}</AlertDescription>
    </Alert>
  ) : null;
}
