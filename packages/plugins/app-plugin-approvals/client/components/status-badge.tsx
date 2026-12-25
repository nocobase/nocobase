import { cn } from 'cn';
import type { ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { useApprovalFlowsTranslation } from '#lib/i18n';

/** The tone of each status (ui.md section 3.1), in the application's status tokens. */
const TONE: Readonly<Record<string, string>> = {
  unread: 'bg-secondary border-transparent text-secondary-foreground',
  read: 'text-foreground',
  draft: 'bg-muted text-muted-foreground',
  running: 'bg-primary/10 text-primary border-transparent',
  returned:
    'bg-(--status-warning-background) text-(--status-warning) border-transparent',
  withdrawnToRevise:
    'bg-(--status-warning-background) text-(--status-warning) border-transparent',
  approved:
    'bg-(--status-success-background) text-(--status-success) border-transparent',
  rejected: 'bg-destructive/10 text-destructive border-transparent',
  withdrawn: 'bg-muted text-muted-foreground',
  terminated: 'bg-muted text-muted-foreground',
};

/** A document (`documentStatusKey`) or copy status, and nothing else: not the step it is at. */
export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const label =
    status === 'read' || status === 'unread'
      ? t(`center.list.${status}`)
      : t(`center.status.${status}`, { defaultValue: status });
  return (
    <Badge
      variant='outline'
      data-status={status}
      className={cn('shrink-0', TONE[status], className)}
    >
      {label}
    </Badge>
  );
}
