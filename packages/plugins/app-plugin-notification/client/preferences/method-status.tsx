import { cn } from 'cn';
import type { ReactElement } from 'react';

/**
 * The value and one line of detail a channel type shows at the top of Personal settings › Notifications, for a
 * display's `PreferenceStatus`.
 */
export function NotificationMethodStatus({
  value,
  detail,
  tone = 'default',
}: {
  readonly value: string;
  readonly detail?: string;
  /** `muted` for something not available, `warning` for something the person can fix. */
  readonly tone?: 'default' | 'muted' | 'warning';
}): ReactElement {
  return (
    <>
      <p
        className={cn(
          'mt-1 truncate font-semibold',
          tone === 'muted' && 'text-muted-foreground',
          tone === 'warning' && 'text-amber-700 dark:text-amber-400',
        )}
        title={value}
      >
        {value}
      </p>
      {detail ? (
        <p className='text-xs text-muted-foreground'>{detail}</p>
      ) : null}
    </>
  );
}
