export interface TestProblem {
  readonly level: 'error' | 'warning';
  readonly code:
    | 'TEST_JSON'
    | 'TEST_SHAPE'
    | 'TEST_UNKNOWN_ACTOR'
    | 'TEST_UNKNOWN_DOCUMENT'
    | 'TEST_UNKNOWN_NODE'
    | 'TEST_FILE_IGNORED';
  readonly file: string;
  readonly message: string;
  readonly path?: string;
}

export type TestCaseStatus =
  | 'passed'
  | 'failed'
  | 'error'
  | 'skipped'
  | 'needsBrowser'
  | 'localOnly'
  | 'unsupported';

export interface TestCaseResult {
  /** A case's id; a test code file's path. */
  readonly id: string;
  readonly file: string;
  readonly title?: string;
  readonly status: TestCaseStatus;
  /** The step that failed, counted from 1; `stepPath` points at it in the case file. */
  readonly failedStep?: number;
  readonly stepPath?: string;
  readonly step?: Readonly<Record<string, unknown>>;
  /** The engine cursor at the failed step, including enclosing gate and branch keys. */
  readonly nodePath?: readonly string[];
  readonly conditions?: readonly BranchCondition[];
  readonly expected?: unknown;
  readonly actual?: unknown;
  readonly message?: string;
  /** What an `unsupported` case waits for. */
  readonly missing?: readonly string[];
  readonly durationMs?: number;
}

export interface BranchCondition {
  /** The node the condition decides on. */
  readonly node: string;
  /** The branch gate and branch it lies in. */
  readonly gate: string;
  readonly branch: string;
  /** The branch's `when`; absent for the `else` branch. */
  readonly when?: string;
}

export interface TestReport {
  readonly executed: number;
  readonly notRun: number;
  readonly summary: Readonly<Record<TestCaseStatus, number>>;
  readonly cases: readonly TestCaseResult[];
  /** What is wrong with the test files themselves. */
  readonly problems: readonly TestProblem[];
  readonly durationMs: number;
}

export type TestRunStatus = 'running' | 'finished' | 'cancelled' | 'error';

export interface TestRunView {
  readonly id: string;
  readonly key: string;
  readonly source: 'draft' | 'version';
  /** The version run; for the draft, the version it is based on. */
  readonly versionNo: number | null;
  /** Runs recorded before revision tracking have no revision. */
  readonly revision: number | null;
  /** The content hash of the files run. */
  readonly hash: string;
  readonly status: TestRunStatus;
  readonly options: { readonly only?: string; readonly tag?: string };
  readonly createdAt: string;
  readonly finishedAt: string | null;
  /** Present once the run is no longer `running`, unless it failed before running any case. */
  readonly report: TestReport | null;
  /** Why a run ended in `error`. */
  readonly error: string | null;
}
