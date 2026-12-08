import type { ReactElement } from 'react';
import { StatusBadge } from '#components/status-badge';
import {
  PROJECT_STATUS_TONES,
  useProjectStatusLabel,
  type ProjectStatus,
} from './status.js';

/** A project's status wherever it shows: the list's column, the phone card and the detail page. */
export function ProjectStatusBadge({
  status,
  size,
}: {
  readonly status: ProjectStatus;
  readonly size?: 'sm';
}): ReactElement {
  const label = useProjectStatusLabel();
  return (
    <StatusBadge tone={PROJECT_STATUS_TONES[status]} size={size}>
      {label(status)}
    </StatusBadge>
  );
}
