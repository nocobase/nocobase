/**
 * What `approval-flows check` and `POST /api/approvalFlows/{key}/versions/{versionNo}/check` report about an approval package: one
 * structure for both (flow-json.md section 6, check.json). `message` is English; a page shows its own text for `code`,
 * filled from `params`.
 */

export type ApprovalProblemLevel = 'error' | 'warning';

export type ApprovalProblemCode =
  | (string & {})
  /** The approval directory's name is not a valid approval key. */
  | 'KEY_INVALID'
  | 'LEGACY_CONFLICTS'
  /** approval.json, flow.json or permissions.json is missing. */
  | 'FILE_MISSING'
  /** A JSON file does not parse. */
  | 'JSON_SYNTAX'
  /** A file does not match its schema. */
  | 'SCHEMA'
  /** No installed extension provides this field, value or file. */
  | 'FEATURE_UNAVAILABLE'
  /** A locale file is not an object of strings. */
  | 'LOCALE_INVALID'
  /** approval.json names a collection the application does not have. */
  /** A definition references a field that is not among the form fields. */
  | 'MODEL_INVALID'
  | 'FIELD_UNKNOWN'
  /** approval.json lists more summary fields than a document card shows (`MAX_SUMMARY_FIELDS`). */
  | 'SUMMARY_TOO_MANY'
  /** approval.json's `numbering` is not a valid template; `params` say why (`NumberingProblem`). */
  | 'NUMBERING_INVALID'
  /** fields.json gives a field a widget its type cannot use; the field is shown as inferred. */
  | 'FIELD_WIDGET_TYPE'
  // flow-json.md section 4, checks 1-11
  | 'NODE_KEY_DUPLICATE'
  | 'NODE_KEY_RESERVED'
  | 'BRANCH_ELSE_MISSING'
  | 'BRANCH_ELSE_MULTIPLE'
  | 'BRANCH_ELSE_NOT_LAST'
  | 'BRANCH_KEY_DUPLICATE'
  /** A branch or one of its arms has no name, so documents could only show its key. */
  | 'BRANCH_NAME_MISSING'
  | 'WHEN_SYNTAX'
  | 'WHEN_FIELD_UNKNOWN'
  | 'WHEN_TYPE'
  | 'NO_ASSIGNEE_NODE'
  | 'PERMISSIONS_COLUMN_UNKNOWN'
  | 'PERMISSIONS_COLUMN_MISSING'
  | 'PERMISSIONS_CC_WRITABLE'
  | 'STEP_UNKNOWN'
  | 'LOCALE_KEY_MISSING'
  | 'ROLE_UNKNOWN'
  /** Someone or something a selection names does not exist in this environment. An import still lands as a candidate. */
  | 'REFERENCE_NOT_FOUND'
  /** flow.json names people or departments by id, which other environments do not have. */
  | 'PEOPLE_NOT_PORTABLE'
  | 'OPTIONAL_ASSIGNEE_FIELD'
  | 'UNRESTRICTED_USER_FIELD'
  | 'RETURN_NO_TARGET'
  | 'DEDUPE_INEFFECTIVE'
  /** The package has a `rules.ts`, which approvals no longer run: its logic moves to `hooks/*.ts` (hooks.md). */
  | 'RULES_REMOVED'
  // hooks.md section 11.2
  /** `hooks/*.ts` does not compile, or imports something other than `@nocobase/app-plugin-approvals/hooks` and `lib/*.ts`. */
  | 'HOOKS_COMPILE'
  /** `hooks/*.ts` or a `lib/*.ts` it imports does not type-check against `approval-env.d.ts`. */
  | 'HOOKS_TYPE'
  /** `nodes` names a key that is not an approve, handle or cc node of flow.json. */
  | 'HOOKS_UNKNOWN_NODE'
  /** The default export is not hooks: an unknown moment, a cc node's beforeAct, a hook that is not a function. */
  | 'HOOKS_SHAPE'
  | 'HOOKS_METADATA_REQUIRED'
  | 'HOOKS_DUPLICATE_ID'
  | 'HOOKS_WHEN_INVALID'
  | 'HOOKS_UNKNOWN_FUNCTION'
  | 'HOOKS_FUNCTION_NOT_READONLY'
  | 'HOOKS_FUNCTION_DEPRECATED'
  | 'HOOKS_SET_FORBIDDEN'
  | 'HOOKS_LOCALE_MISSING'
  | 'HOOKS_LOAD_TIMEOUT'
  | 'HOOKS_EMPTY_RUN_TIMEOUT'
  | 'HOOKS_EMPTY_RUN'
  | 'HOOKS_DATA_NOT_ALLOWED'
  // checks 21-24
  | 'ENV_IN_FLOW'
  | 'ENV_SCHEMA'
  | 'ENV_FIELD_UNDECLARED'
  | 'ENV_MISSING'
  | 'ENV_UNUSED'
  /** Check 25: a page (`steps/*.tsx`, `components/`) does not compile against what the application shares. */
  | 'UI_COMPILE'
  /** Check 25: a page imports a package the application neither shares nor lists in `approvals.ui.packages`. */
  | 'UI_IMPORT'
  /** A test file under `tests/` does not parse (agent-and-dev.md section 5). */
  | 'TEST_JSON'
  /** A test case or fixture does not have the shape the runner reads. */
  | 'TEST_SHAPE'
  /** A test case names an actor `tests/fixtures/people.json` does not have. */
  | 'TEST_UNKNOWN_ACTOR'
  /** A test case names a document `tests/fixtures/documents.json` does not have. */
  | 'TEST_UNKNOWN_DOCUMENT'
  /** A test case names a node `flow.json` does not have. */
  | 'TEST_UNKNOWN_NODE'
  /** A file under `tests/` that nothing reads, such as a misspelled suffix. */
  | 'TEST_FILE_IGNORED';

export interface ApprovalProblem {
  readonly level: ApprovalProblemLevel;
  readonly code: ApprovalProblemCode;
  /** The number of the check in flow-json.md section 4, when it is one of them. */
  readonly check?: number;
  /** The file, relative to the approval directory; `.` for the directory itself. */
  readonly file: string;
  /** 1-based. */
  readonly line?: number;
  /** 1-based. */
  readonly column?: number;
  /** A JSON Pointer into the file, such as `/nodes/1/branches/0/when`. */
  readonly path?: string;
  readonly message: string;
  readonly params?: Readonly<Record<string, string | number>>;
}

/**
 * Whether a problem is in the test cases (`tests/`, agent-and-dev.md section 5). Tests are not part of the definition:
 * `check` and the build report their errors, but they never stop importing or publishing.
 */
export function isTestProblem(problem: ApprovalProblem): boolean {
  return problem.file.startsWith('tests/');
}

/** Whether a problem blocks activating or publishing the version. */
export function isBlockingProblem(problem: ApprovalProblem): boolean {
  return problem.level === 'error' && !isTestProblem(problem);
}

/** Blocking problems that keep a version from being activated. */
export function blockingProblems(
  problems: readonly ApprovalProblem[],
): ApprovalProblem[] {
  return problems.filter(isBlockingProblem);
}

/** Whether a list of problems stops publishing: it has an error outside the test cases. Warnings never do. */
export function hasErrors(problems: readonly ApprovalProblem[]): boolean {
  return problems.some(isBlockingProblem);
}
