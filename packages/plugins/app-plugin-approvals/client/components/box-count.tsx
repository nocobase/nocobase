import { cn } from 'cn';
import type { ReactElement } from 'react';

import { useApprovalFlowsTranslation } from '#lib/i18n';

const capped = (count: number): string => (count > 99 ? '99+' : String(count));

/** In red what needs the viewer first, then the whole; one number when the two are the same or nothing needs them. */
export function CountText({
  count,
  alert,
}: {
  count: number;
  alert: number;
}): ReactElement {
  return (
    <>
      {alert ? (
        <span className='font-medium text-destructive'>{capped(alert)}</span>
      ) : null}
      {alert && count > alert ? (
        <span className='text-muted-foreground/60'>/</span>
      ) : null}
      {count > alert ? (
        <span className='text-muted-foreground'>{capped(count)}</span>
      ) : null}
    </>
  );
}

/**
 * What a source or an approval holds, as plain text: in red what needs the viewer first, then everything active. When
 * the two are the same, or nothing needs the viewer first, one number says it; nothing active shows nothing.
 */
export function BoxCount({
  count,
  alert,
  className,
}: {
  count: number;
  alert: number;
  className?: string;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  if (count <= 0) return null;
  return (
    <span
      className={cn('shrink-0 text-xs tabular-nums', className)}
      title={
        alert
          ? t('center.count.withAlert', { alert, count })
          : t('center.count.active', { count })
      }
    >
      <CountText count={count} alert={alert} />
    </span>
  );
}
