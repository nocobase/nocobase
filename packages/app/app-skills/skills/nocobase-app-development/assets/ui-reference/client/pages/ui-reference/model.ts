import { resolveAppUrl } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { parseDateOnly } from '#lib/date-only';

/** The one model every UI reference page shares. */
export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  owner: string | null;
  /** A calendar date as 'yyyy-MM-dd'. */
  dueDate: string | null;
  amount: number | null;
  description: string | null;
}

export interface ProjectList {
  data: Project[];
  meta: { total: number };
}

export interface ProjectFile {
  id: string;
  name: string;
  size: number;
  createdAt: string;
}

export interface ProjectExport {
  id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  processed: number;
  total: number | null;
  createdAt: string;
}

export interface ProjectSettings {
  defaultStatus: ProjectStatus;
  exportPrefix: string;
}

/** A project's budget line: quantity × unit price, summed into the project's amount. */
export interface BudgetLine {
  id: string;
  item: string;
  quantity: number;
  unitPrice: number;
}

export interface ProjectBudget {
  project: Project;
  lines: BudgetLine[];
  total: number;
}

/** A task belongs to one project, chosen with the relation picker. */
export interface Task {
  id: string;
  projectId: string;
  /** Null when the project was removed. */
  projectName: string | null;
  title: string;
  status: TaskStatus;
  assignee: string | null;
  /** A calendar date as 'yyyy-MM-dd'. */
  dueDate: string | null;
  notes: string | null;
  updatedAt: string;
}

export interface TaskList {
  data: Task[];
  meta: { total: number };
}

export interface ProjectOverview {
  projects: { status: ProjectStatus; count: number; amount: number }[];
  tasks: { status: TaskStatus; count: number }[];
  dueNext: Project[];
}

/** The API's resources; every read and write path starts here. */
export const API = 'uiReferenceProjects';
export const TASKS_API = 'uiReferenceTasks';

/** Data scopes: a write to one project names `uiReferenceProjects/<id>`, which also covers its files and exports. */
export const projectsScope = API;
export const projectScope = (id: string) => `${API}/${id}`;
export const filesScope = (id: string) => `${projectScope(id)}/attachments`;
export const exportsScope = (id: string) => `${projectScope(id)}/exports`;
export const settingsScope = `${API}/settings`;
/** A budget belongs to its project: saving it writes `projectScope(id)` too, since the amount changes. */
export const budgetScope = (id: string) => `${projectScope(id)}/budget`;
export const draftScope = `${API}/drafts/current`;
export const overviewScope = `${API}/overview`;
export const tasksScope = TASKS_API;
export const taskScope = (id: string) => `${TASKS_API}/${id}`;

/** The enumerated values the API accepts; the server route lists the same ones. */
export const PROJECT_STATUSES = ['planning', 'active', 'done'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/**
 * Each value's StatusBadge tone: neutral for not started, info for in progress, success for finished (warning is for
 * a value that needs attention, such as overdue). Never a bare `Badge` or a solid primary fill, which is for actions.
 */
export const STATUS_TONES = {
  planning: 'neutral',
  active: 'info',
  done: 'success',
} as const satisfies Record<ProjectStatus, string>;

const STATUS_LABELS = {
  planning: 'uiReference.statusPlanning',
  active: 'uiReference.statusActive',
  done: 'uiReference.statusDone',
} as const satisfies Record<ProjectStatus, string>;

export const TASK_STATUSES = ['open', 'inProgress', 'blocked', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** Task tones: warning for blocked, the one value that needs attention. */
export const TASK_STATUS_TONES = {
  open: 'neutral',
  inProgress: 'info',
  blocked: 'warning',
  done: 'success',
} as const satisfies Record<TaskStatus, string>;

const TASK_STATUS_LABELS = {
  open: 'uiReference.taskOpen',
  inProgress: 'uiReference.taskInProgress',
  blocked: 'uiReference.taskBlocked',
  done: 'uiReference.taskDone',
} as const satisfies Record<TaskStatus, string>;

export function parseTaskStatus(value: string | null): TaskStatus | undefined {
  return TASK_STATUSES.find((status) => status === value);
}

/** Reads a status from the URL or a control, ignoring anything the API would reject. */
export function parseStatus(value: string | null): ProjectStatus | undefined {
  return PROJECT_STATUSES.find((status) => status === value);
}

/** Formatting in the reader's language: status words, dates and amounts. */
export function useProjectFormat() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const amounts = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const counts = new Intl.NumberFormat(locale);
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  return {
    status: (status: ProjectStatus) => t(STATUS_LABELS[status]),
    taskStatus: (status: TaskStatus) => t(TASK_STATUS_LABELS[status]),
    /** Local midnight, so no time zone moves the date to another day. */
    date: (value: string) => {
      const date = parseDateOnly(value);
      return date ? dates.format(date) : value;
    },
    /** Thousands separators and two decimals; shown right-aligned in tables. */
    amount: (value: number) => amounts.format(value),
    /** A whole number, such as a metric, with thousands separators. */
    count: (value: number) => counts.format(value),
  };
}

/** Same-origin and signed in, so a plain link downloads the file. */
export function fileUrl(projectId: string, fileId: string): string {
  return resolveAppUrl(
    `api/${API}/${encodeURIComponent(projectId)}/attachments/${encodeURIComponent(fileId)}/file`,
  );
}
