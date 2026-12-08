import { resolveAppUrl } from '@nocobase/app-client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import type { LifecycleDescription } from '@nocobase/lifecycle';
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
  /** Unset until someone saves it; the list shows a setup hint meanwhile. */
  defaultOwner: string | null;
}

/** One entry of a project's status history. */
export interface StatusChange {
  id: string;
  /** Null for the entry that created the project. */
  fromStatus: ProjectStatus | null;
  toStatus: ProjectStatus;
  transition: string;
  actorName: string;
  createdAt: string;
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
  /** The other projects the task also affects; the list leaves them empty. */
  relatedProjects: { id: string; name: string }[];
  title: string;
  status: TaskStatus;
  /** The assigned person: a user holding the assignee role, and their name when assigned. */
  assigneeId: string | null;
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
/** The status history and the uploaded files belong to their project: a write to it updates them too. */
export const historyScope = (id: string) => `${projectScope(id)}/history`;
export const uploadsScope = (id: string) => `${projectScope(id)}/files`;
/** The file collection the project form uploads to (`/api/uiReferenceProjectFiles/uploadOne`). */
export const PROJECT_FILES = 'uiReferenceProjectFiles';
/** A budget belongs to its project: saving it writes `projectScope(id)` too, since the amount changes. */
export const budgetScope = (id: string) => `${projectScope(id)}/budget`;
export const draftScope = `${API}/drafts/current`;
export const overviewScope = `${API}/overview`;
/**
 * The role people need to be assigned a task, created by the installation seed; the server's assignee list and the
 * task dialog's setup hint use the same scope and key.
 */
export const ASSIGNEE_ROLE = {
  scope: 'app',
  key: 'ui-reference-member',
} as const;
export const tasksScope = TASKS_API;
export const taskScope = (id: string) => `${TASKS_API}/${id}`;

/** The enumerated values the API accepts; the server route lists the same ones. */
export const PROJECT_STATUSES = [
  'planning',
  'active',
  'done',
  'cancelled',
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
/** The statuses a new project may start in; the others are reached by a transition. */
export const INITIAL_STATUSES = ['planning', 'active'] as const;

/**
 * The project status flow, defined in code; the server route lists the same transitions. Each transition says which
 * statuses it leaves, which it reaches, and whether it asks for confirmation (it is hard to undo, or ends the work).
 * Approvals are not a status flow: they belong to the workflow plugin and its pages.
 */
export const PROJECT_TRANSITIONS = [
  { name: 'start', from: ['planning'], to: 'active', confirm: false },
  { name: 'complete', from: ['active'], to: 'done', confirm: true },
  {
    name: 'cancel',
    from: ['planning', 'active'],
    to: 'cancelled',
    confirm: true,
  },
  { name: 'reopen', from: ['done'], to: 'active', confirm: false },
  { name: 'restore', from: ['cancelled'], to: 'planning', confirm: false },
] as const satisfies readonly {
  name: string;
  from: readonly ProjectStatus[];
  to: ProjectStatus;
  confirm: boolean;
}[];
export type ProjectTransition = (typeof PROJECT_TRANSITIONS)[number];

/** The transitions a project in this status offers, in the flow's order. */
export function availableTransitions(status: ProjectStatus) {
  return PROJECT_TRANSITIONS.filter((transition) =>
    (transition.from as readonly ProjectStatus[]).includes(status),
  );
}

/**
 * The same flow in the shape `LifecycleDiagram` draws. A server-side lifecycle (`@nocobase/lifecycle`) answers this
 * description itself; a flow this small and fixed is written out here.
 */
export function projectLifecycle(
  label: (status: ProjectStatus) => string,
  transitionLabel: (name: string) => string,
): LifecycleDescription {
  return {
    name: 'uiReferenceProject',
    key: 'uiReferenceProject',
    version: 1,
    initial: 'planning',
    initialStates: [...INITIAL_STATUSES],
    states: [...PROJECT_STATUSES],
    stateInfo: PROJECT_STATUSES.map((name) => ({
      name,
      title: label(name),
      final: name === 'done' || name === 'cancelled',
      meta: {},
    })),
    transitions: PROJECT_TRANSITIONS.map((transition) => ({
      name: transition.name,
      title: transitionLabel(transition.name),
      from: [...transition.from],
      to: [transition.to],
      effects: [],
      accept: [],
      manual: true,
      meta: {},
    })),
    continuations: [],
    onEnter: {},
    triggers: [],
  };
}

/**
 * Each value's StatusBadge tone: neutral for not started, info for in progress, success for finished (warning is for
 * a value that needs attention, such as overdue). Never a bare `Badge` or a solid primary fill, which is for actions.
 */
export const STATUS_TONES = {
  planning: 'neutral',
  active: 'info',
  done: 'success',
  cancelled: 'neutral',
} as const satisfies Record<ProjectStatus, string>;

const STATUS_LABELS = {
  planning: 'uiReference.statusPlanning',
  active: 'uiReference.statusActive',
  done: 'uiReference.statusDone',
  cancelled: 'uiReference.statusCancelled',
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
    /** A transition's button label, such as "Start" or "Cancel project". */
    transition: (name: string) => t(`uiReference.transition_${name}`),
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
