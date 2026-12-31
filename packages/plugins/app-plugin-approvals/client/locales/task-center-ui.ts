import type { TaskCenterUiLocale } from '../extensions/nocobase-task-center-ui/locales/en-US.js';

/**
 * What the todo center says differently from the task-center-ui block
 * (`client/extensions/nocobase-task-center-ui/locales`): its navigation lists approvals rather than task types, and
 * its pages hold documents.
 */
export interface TodoCenterWording {
  readonly label: string;
  readonly search: string;
  readonly noMatches: string;
  readonly subjects: string;
  readonly summary: string;
}

/** The block's texts in one language with the todo center's wording put over them. */
export function todoCenterUi(
  { taskCenterUi: base }: TaskCenterUiLocale,
  { summary, ...nav }: TodoCenterWording,
): TaskCenterUiLocale {
  return {
    taskCenterUi: {
      ...base,
      nav: { ...base.nav, ...nav },
      pagination: { ...base.pagination, summary },
    },
  };
}
