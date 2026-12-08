import { useTranslation } from '@nocobase/i18n/client';

/** The enumerated values the API accepts; the server route lists the same ones. */
export const PROJECT_STATUSES = ['planning', 'active', 'done'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * Each value's StatusBadge tone. An enumerated value is a quiet StatusBadge, never a bare `Badge` or a solid primary
 * fill, which belongs to actions.
 */
export const PROJECT_STATUS_TONES = {
  planning: 'neutral',
  active: 'info',
  done: 'success',
} as const satisfies Record<ProjectStatus, string>;

const labels = {
  planning: 'skillProjects.statusPlanning',
  active: 'skillProjects.statusActive',
  done: 'skillProjects.statusDone',
} as const satisfies Record<ProjectStatus, string>;

/** Reads a status from the URL or a control, ignoring anything the API would reject. */
export function parseProjectStatus(
  value: string | null,
): ProjectStatus | undefined {
  return PROJECT_STATUSES.find((status) => status === value);
}

/** The translated label of a status, for a badge, a filter or a form choice. */
export function useProjectStatusLabel(): (status: ProjectStatus) => string {
  const { t } = useTranslation();
  return (status) => t(labels[status]);
}
