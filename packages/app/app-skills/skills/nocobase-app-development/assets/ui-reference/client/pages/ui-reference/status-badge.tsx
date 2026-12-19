import type { ReactElement } from 'react';
import { StatusBadge } from '#components/status-badge';
import {
  STATUS_TONES,
  TASK_STATUS_TONES,
  useProjectFormat,
  type ProjectStatus,
  type TaskStatus,
} from './model.js';

/** A project's status wherever it shows, so a value looks the same on every page; a badge has one size, so pass none. */
export function ProjectStatusBadge({
  status,
}: {
  readonly status: ProjectStatus;
}): ReactElement {
  const format = useProjectFormat();
  return (
    <StatusBadge tone={STATUS_TONES[status]}>
      {format.status(status)}
    </StatusBadge>
  );
}

/** A task's status, the same way: one tone per value. */
export function TaskStatusBadge({
  status,
}: {
  readonly status: TaskStatus;
}): ReactElement {
  const format = useProjectFormat();
  return (
    <StatusBadge tone={TASK_STATUS_TONES[status]}>
      {format.taskStatus(status)}
    </StatusBadge>
  );
}
