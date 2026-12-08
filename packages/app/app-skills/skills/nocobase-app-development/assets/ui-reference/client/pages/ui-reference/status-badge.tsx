import type { ReactElement } from 'react';
import { StatusBadge } from '#components/status-badge';
import {
  STATUS_TONES,
  TASK_STATUS_TONES,
  useProjectFormat,
  type ProjectStatus,
  type TaskStatus,
} from './model.js';

/** A project's status wherever it shows, so a value looks the same on every page. */
export function ProjectStatusBadge({
  status,
  size,
}: {
  readonly status: ProjectStatus;
  /** `sm` beside a title or on a phone card; the default size in a table column or a field list. */
  readonly size?: 'sm';
}): ReactElement {
  const format = useProjectFormat();
  return (
    <StatusBadge tone={STATUS_TONES[status]} size={size}>
      {format.status(status)}
    </StatusBadge>
  );
}

/** A task's status, the same way: one tone per value. */
export function TaskStatusBadge({
  status,
  size,
}: {
  readonly status: TaskStatus;
  readonly size?: 'sm';
}): ReactElement {
  const format = useProjectFormat();
  return (
    <StatusBadge tone={TASK_STATUS_TONES[status]} size={size}>
      {format.taskStatus(status)}
    </StatusBadge>
  );
}
