/**
 * What the Scheduler HTTP API answers, shared by the server routes and the administration page. Times are RFC 3339
 * strings, ids strings.
 */

/** Which Schedules the administration page shows: business tasks and system maintenance. */
export type ScheduleVisibility = 'system' | 'business';

export type ScheduleOverlap = 'skip' | 'allow';

export type ScheduleTriggerType = 'scheduled' | 'manual';

/**
 * The state of one firing. `pending` is a manual run waiting for a worker; `interrupted` a firing that stopped with
 * its process (shutdown, or a lost lease another instance took over). The last four only appear on records written
 * before the Scheduler ran on `@nocobase/jobs`.
 */
export const OCCURRENCE_STATUSES = [
  'pending',
  'running',
  'succeeded',
  'failed',
  'skipped',
  'interrupted',
  'waiting',
  'cancelled',
  'timed_out',
  'triggered',
] as const;

export type OccurrenceStatus = (typeof OCCURRENCE_STATUSES)[number];

/** The states a manual retry may start from. */
export const RETRYABLE_STATUSES: readonly OccurrenceStatus[] = [
  'failed',
  'interrupted',
];

/** The latest firing of a Schedule. */
export interface ScheduleLastRun {
  readonly id: string;
  readonly status: OccurrenceStatus;
  readonly triggerType: ScheduleTriggerType;
  readonly reason?: string;
  readonly scheduledAt?: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
}

/** `everyMs` or `cron` (with `timezone`) says when a Schedule fires. */
export interface ScheduleRule {
  readonly cron?: string;
  readonly everyMs?: number;
  readonly timezone: string;
}

/**
 * Where a Schedule comes from. `code`: a plugin registered it with `ScheduleExecutor.addJob()`. `managed` is reserved
 * for the second phase, when an administrator creates a Schedule from a {@link ScheduleTemplate}; nothing writes it
 * yet.
 */
export type ScheduleSourceType = 'code' | 'managed';

/**
 * Reserved for the second phase and not read by anything yet: what a plugin will offer administrators to create
 * `managed` Schedules from, through `registerScheduleTemplate()`. Kept here so that the page's "New schedule" entry
 * and the stored `sourceType` have one shape to grow into.
 */
export interface ScheduleTemplate {
  /** Unique within its scope; the managed Schedules created from it run the job of this name. */
  readonly name: string;
  readonly scope: string;
  readonly title: string | { readonly key: string; readonly ns: string };
  readonly description?: string | { readonly key: string; readonly ns: string };
  /** The JSON Schema of the payload an administrator fills in. */
  readonly payloadSchema?: Readonly<Record<string, unknown>>;
}

export interface ScheduleView extends ScheduleRule {
  readonly id: string;
  readonly sourceType: ScheduleSourceType;
  /** The package that registered the job, by convention its package name. */
  readonly scope: string;
  readonly jobName: string;
  /** The `jobs` configuration it runs on; `memory` for the built-in one. */
  readonly backendName: string;
  readonly visibility: ScheduleVisibility;
  /** In the language of the request, falling back to the job name. */
  readonly title: string;
  readonly description?: string;
  readonly overlap: ScheduleOverlap;
  /** Whether the code lets an administrator switch it on and off. */
  readonly pausable: boolean;
  /** Whether the code lets an administrator run it now and retry a failed run. */
  readonly manualTrigger: boolean;
  readonly enabled: boolean;
  /** `inactive` once its code no longer registers it; its history stays. */
  readonly lifecycleState: 'active' | 'inactive';
  readonly inactiveReason?: string;
  /** `active` while enabled and registered, `paused` while switched off, `inactive` once removed from code. */
  readonly scheduleStatus: 'active' | 'paused' | 'inactive';
  /** Whether a firing holds the Schedule's lease now (`overlap: 'skip'` only). */
  readonly running: boolean;
  readonly runCount: number;
  readonly succeededCount: number;
  readonly nextRunAt?: string;
  readonly lastRunAt?: string;
  readonly lastRun?: ScheduleLastRun;
}

export interface ScheduleDetailView extends ScheduleView {
  /** At most three planned firings; empty unless active. */
  readonly upcomingRuns: readonly string[];
}

export interface OccurrenceView {
  readonly id: string;
  readonly scheduleId: string;
  /** The Schedule's title in the language of the request (application-wide history only). */
  readonly scheduleTitle?: string;
  readonly status: OccurrenceStatus;
  readonly triggerType: ScheduleTriggerType;
  /** The user who ran it from the administration page. */
  readonly triggeredByUserId?: string;
  /** Redacted and at most 255 characters. */
  readonly reason?: string;
  readonly executionCount: number;
  readonly scheduledAt: string;
  readonly startedAt: string;
  readonly finishedAt?: string;
  readonly durationMs?: number;
  /** What the job returned, with secrets redacted. */
  readonly resultSummary?: Readonly<Record<string, unknown>>;
}

/** Where a setting's value comes from. */
export type SchedulerSettingSource =
  'default' | 'config' | 'environment' | 'store' | 'code';

export interface SchedulerSettingView {
  readonly value: number | boolean;
  readonly source: SchedulerSettingSource;
  /** Whether the reader can change it with `PATCH /api/scheduler/config`. */
  readonly editable: boolean;
  /** Why it cannot be changed here: `storeDisabled`, `locked`, `shadowedByEnv`, `notWritable` or `permission`. */
  readonly readonlyReason?: string;
  readonly env?: string;
  /** A value saved from the page is in use; `restore` removes it. */
  readonly stored: boolean;
}

/** The history retention settings. */
export interface SchedulerSettingsView {
  /** The configuration store revision to save over; absent when the application cannot change it at runtime. */
  readonly revision?: string;
  readonly retentionDays: SchedulerSettingView;
  readonly maxOccurrencesPerSchedule: SchedulerSettingView;
  readonly autoPrune: SchedulerSettingView;
}

export type SchedulerSettingField =
  'retentionDays' | 'maxOccurrencesPerSchedule';

/** One queue of the jobs service, with its counts when the backend reports them. */
export interface SchedulerQueueView {
  readonly scope: string;
  readonly backend: string;
  readonly counts?: Readonly<Record<string, number>>;
}

export interface SchedulerJobsView {
  /** The `jobs.backends` entry in use; `null` for the built-in memory configuration. */
  readonly configuration: string | null;
  readonly selectedBy: 'scheduler.jobs' | 'jobs.default' | 'built-in';
  readonly adapter: string;
  readonly multiInstance: boolean;
  /** Relative to the application; absent when it lies outside it. */
  readonly persistencePath?: string;
  readonly concurrency: number;
  readonly attempts: number;
  readonly namespace?: string;
  readonly connection?: string;
  /**
   * Whether this instance read its job queues just now. `multiInstance` only says the configured backend is shared;
   * this says it answers. Neither checks that every instance runs the same configuration.
   */
  readonly queueStatus: 'reachable' | 'unreachable';
  /** Whether the backend the Scheduler's schedules run on answered just now; see {@link SchedulerBackendReadiness}. */
  readonly backendStatus: SchedulerBackendStatus;
  readonly queues: readonly SchedulerQueueView[];
  readonly settings: SchedulerSettingsView;
}

/**
 * `reachable` when the backend answered a request just now, `unreachable` when it failed or did not answer in time,
 * `unverified` when this instance has nothing on that backend to ask (an empty queue list is no answer).
 */
export type SchedulerBackendStatus = 'reachable' | 'unreachable' | 'unverified';

/** The readiness of the Scheduler's jobs backend in this instance, as a cluster check reads it. */
export interface SchedulerBackendReadiness {
  readonly status: SchedulerBackendStatus;
  /** What answered: the Scheduler's own schedule rules, a job queue on the same configuration, or nothing. */
  readonly evidence: 'schedule-backend' | 'job-queue' | 'none';
  readonly configuration: string | null;
  readonly adapter: string;
  readonly multiInstance: boolean;
  readonly checkedAt: string;
}

export interface ScheduleCounts {
  readonly all: number;
  readonly business: number;
  readonly system: number;
  readonly enabled: number;
  readonly paused: number;
  /** Active Schedules whose latest firing failed. */
  readonly attention: number;
}

export interface ScheduleListMeta {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly counts: ScheduleCounts;
  /** Whether the reader holds `manage`; write buttons show only then. */
  readonly canManage: boolean;
  readonly jobs: SchedulerJobsView;
}

export interface OccurrencePageMeta {
  /** Pass back as `pageToken`; absent on the last page. */
  readonly nextPageToken?: string;
}

/** `POST .../run` and `POST .../retry`. */
export interface ScheduleRunReceipt {
  /** The id of the occurrence the run records. */
  readonly occurrenceId: string;
  readonly scheduleId: string;
  readonly enqueuedAt: string;
}

/** `PATCH /api/scheduler/config`. */
export interface SchedulerConfigUpdate {
  readonly revision: string;
  readonly retentionDays?: number;
  readonly maxOccurrencesPerSchedule?: number;
  readonly restore?: true | readonly SchedulerSettingField[];
}

export interface SchedulerConfigChange {
  readonly settings: SchedulerSettingsView;
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
}

/** Error reasons the API answers, for the page to branch on. */
export const SCHEDULER_ERROR_REASONS = {
  operationDisabled: 'SCHEDULE_OPERATION_DISABLED',
  alreadyRunning: 'SCHEDULE_ALREADY_RUNNING',
  notRetryable: 'OCCURRENCE_NOT_RETRYABLE',
  inactive: 'SCHEDULE_INACTIVE',
  unavailable: 'SCHEDULER_UNAVAILABLE',
} as const;

export const SETTING_LIMITS = {
  retentionDays: { min: 1, max: 3650, default: 90 },
  maxOccurrencesPerSchedule: { min: 100, max: 50_000, default: 1000 },
} as const;
