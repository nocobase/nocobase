import type { ReactElement } from 'react';

import { StatusBadge } from './status-badge.js';
import { Badge } from './ui/badge.js';

export type MailStatusTone =
  'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface MailStatusBadgeProps {
  readonly label: string;
  readonly tone?: MailStatusTone;
}

export function MailStatusBadge({
  label,
  tone = 'neutral',
}: MailStatusBadgeProps): ReactElement {
  return tone === 'danger' ? (
    <Badge variant='destructive'>{label}</Badge>
  ) : (
    <StatusBadge tone={tone}>{label}</StatusBadge>
  );
}
