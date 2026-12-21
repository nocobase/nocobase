import type { ReactElement } from 'react';

import type { MailAccountMark } from '../lib/mail-account-mark.js';
import { cn } from '../lib/utils.js';

/** An account's color, the same wherever the account shows: in the message list, the sidebar and the open message. */
export function MailAccountDot({
  mark,
  className,
}: {
  readonly mark: Pick<MailAccountMark, 'dotClassName'>;
  readonly className?: string;
}): ReactElement {
  return (
    <span
      aria-hidden='true'
      className={cn(
        'size-2 shrink-0 rounded-full',
        mark.dotClassName,
        className,
      )}
      data-slot='mail-account-dot'
    />
  );
}
