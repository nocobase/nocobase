/**
 * Runs an approval package's test cases (`docs/approval/spec/agent-and-dev.md` section 5.6), each on a throwaway engine
 * of its own (`scratch.ts`), and reports what each did. The same runner serves `approvals test run` online and
 * `approval-flows test` locally, so the two report alike.
 *
 * A case using an assertion of a later phase is `unsupported`, a browser case `needsBrowser`, test code `localOnly`.
 */
import { containerBranches } from '../../shared/definition/node-paths.js';
import { randomUUID } from 'node:crypto';

import type { DatabaseConnection } from '@nocobase/db';

import { z } from 'zod';
import {
  dataName,
  dataScalar,
  MAIN_CONNECTION,
} from '../../shared/definition/access.js';
import type { ApprovalFunctions } from '../code/functions.js';
import { precheckSchemas } from '../routes/schemas.js';
import { COLLECTIONS } from '../../shared/names.js';
import type {
  ApprovalCheckContext,
  ApprovalPackage,
} from '../definitions/check.js';
import type { DocumentFields } from '../documents/lifecycle.js';
import type { TaskActionInput } from '../engine/engine.js';
import type { RunRow, TaskRow } from '../engine/rows.js';
import { ApprovalFlowsError } from '../errors.js';
import {
  LATER_EXPECTS,
  readTestSuite,
  taskActionNames,
  type JsonObject,
  type TestCase,
  type TestSuite,
} from './cases.js';
import {
  openModelScratch,
  openScratch,
  ScratchUnavailableError,
  type Scratch,
} from './scratch.js';

import type {
  TestCaseStatus,
  TestCaseResult,
  BranchCondition,
  TestReport,
} from '../../shared/test-report.js';
export type {
  TestCaseStatus,
  TestCaseResult,
  BranchCondition,
  TestReport,
} from '../../shared/test-report.js';

export interface RunTestsOptions {
  /** The condition types other plugins provide, so that a flow using one passes the import checks of a case. */
  readonly userScopes?: ApprovalCheckContext['userScopes'];
  readonly actions?: import('../engine/actions.js').ApprovalActions | undefined;
  readonly functions?: ApprovalFunctions | undefined;
  /** Only the case with this id. */
  readonly only?: string;
  /** Only the cases with this tag. */
  readonly tag?: string;
  /** Stops starting cases after this many milliseconds; the rest are `skipped`. */
  readonly timeLimitMs?: number;
  /** The application's default language: the approval's locale keys are checked in it, as when it is imported. */
  readonly defaultLocale?: string | undefined;
  /** Asked before each case; true stops the run, and the rest are `skipped`. */
  readonly cancelled?: () => Promise<boolean>;
  readonly extensions?:
    readonly import('../spi.js').ApprovalCheckExtension[] | undefined;
}

export const MAX_CASES = 200;
export const MAX_STEPS = 50;
const DEFAULT_TIME_LIMIT_MS = 120_000;

class StepFailure extends Error {
  public constructor(
    message: string,
    public readonly expected?: unknown,
    public readonly actual?: unknown,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Matching

/** A step's value as text: strings as they are, anything else as JSON. */
const text = (value: unknown): string =>
  typeof value === 'string' ? value : (JSON.stringify(value) ?? '');

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether `actual` is what `expected` describes: objects as subsets, arrays and scalars exactly, matchers by meaning. */
export function matches(expected: unknown, actual: unknown): boolean {
  if (isObject(expected)) {
    if ('$any' in expected) return actual !== undefined && actual !== null;
    if ('$absent' in expected)
      return actual === undefined || actual === null || actual === '';
    if ('$contains' in expected)
      return (
        typeof actual === 'string' &&
        actual.includes(String(expected['$contains']))
      );
    if ('$match' in expected)
      return (
        typeof actual === 'string' &&
        new RegExp(String(expected['$match'])).test(actual)
      );
    if ('$len' in expected)
      return (
        Array.isArray(actual) && actual.length === Number(expected['$len'])
      );
    if ('$approx' in expected) {
      const digits =
        typeof expected['digits'] === 'number' ? expected['digits'] : 2;
      return (
        typeof actual === 'number' &&
        Math.abs(actual - Number(expected['$approx'])) < 10 ** -digits / 2
      );
    }
    if (!isObject(actual)) return false;
    return Object.entries(expected).every(([key, value]) =>
      matches(value, actual[key]),
    );
  }
  if (Array.isArray(expected))
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((value, index) => matches(value, actual[index]))
    );
  return expected === actual;
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length &&
  [...a].sort().every((value, index) => value === [...b].sort()[index]);

// ---------------------------------------------------------------------------------------------------------------------
// Where a path difference comes from

/** For each node of `flow.json`, the branches it lies in, outermost first. */
function branchesOf(
  files: ReadonlyMap<string, string>,
): Map<string, Omit<BranchCondition, 'node'>[]> {
  const found = new Map<string, Omit<BranchCondition, 'node'>[]>();
  let flow: unknown;
  try {
    flow = JSON.parse(files.get('flow.json') ?? '');
  } catch {
    return found;
  }
  const walk = (
    nodes: unknown,
    within: Omit<BranchCondition, 'node'>[],
  ): void => {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      if (!isObject(node) || typeof node['key'] !== 'string') continue;
      found.set(node['key'], within);
      for (const child of containerBranches(node))
        walk(
          [child.node],
          [
            ...within,
            {
              gate: node['key'],
              branch: child.node.key,
              ...(child.when !== undefined ? { when: child.when } : {}),
            },
          ],
        );
      if (Array.isArray(node['branches']))
        for (const branch of node['branches'])
          if (isObject(branch) && typeof branch['key'] === 'string')
            walk(branch['nodes'], [
              ...within,
              {
                gate: node['key'],
                branch: branch['key'],
                ...(typeof branch['when'] === 'string'
                  ? { when: branch['when'] }
                  : {}),
              },
            ]);
    }
  };
  if (isObject(flow)) walk(flow['nodes'], []);
  return found;
}

/** The node keys an expected or actual value of `path` or `pendingExactly` names. */
function nodeKeysOf(value: unknown): string[] {
  if (Array.isArray(value))
    return value.filter((item): item is string => typeof item === 'string');
  if (isObject(value)) return Object.keys(value);
  return [];
}

/** The branch conditions behind the nodes that one side has and the other has not. */
function conditionsFor(
  files: ReadonlyMap<string, string>,
  expected: unknown,
  actual: unknown,
): BranchCondition[] {
  const want = new Set(nodeKeysOf(expected));
  const got = new Set(nodeKeysOf(actual));
  const differing = [...want, ...got].filter(
    (node) => want.has(node) !== got.has(node),
  );
  const branches = branchesOf(files);
  const conditions: BranchCondition[] = [];
  for (const node of new Set(differing))
    for (const branch of branches.get(node) ?? [])
      conditions.push({ node, ...branch });
  return conditions;
}

// ---------------------------------------------------------------------------------------------------------------------
// One case

/** Why an import made no active version, in a few words: its first errors, or the people it misses. */
function importReason(imported: Scratch['imported']): string {
  const errors = imported.problems.filter(
    (problem) => problem.level === 'error',
  );
  if (errors.length > 0)
    return `: ${errors
      .slice(0, 3)
      .map((problem) => `${problem.code} in ${problem.file}`)
      .join(', ')}${errors.length > 3 ? ` and ${errors.length - 3} more` : ''}`;
  if (imported.missingEnv.length > 0)
    return `: people missing for ${imported.missingEnv.map((entry) => entry.node).join(', ')}; name them in tests/fixtures/people.json "env"`;
  return '';
}

/** The assertions that need no document, so no database. */
const MODEL_EXPECTS: ReadonlySet<string> = new Set(['path', 'visible']);

/** The database of a scratch that has one; a case that starts a document always does. */
function connectionOf(scratch: Scratch) {
  if (!scratch.database) throw new Error('This case has no database.');
  return scratch.database.connection();
}

/**
 * `{ "$file": "invoice.pdf" }` anywhere in a step's values stands for a file the actor uploaded: a row of the
 * attachments table of this case's database, as the upload route would write it, replaced by its reference. The content
 * is never stored; an attachment field only keeps the reference.
 */
async function withUploads(
  db: ReturnType<typeof connectionOf>,
  actorId: string,
  value: unknown,
): Promise<Record<string, unknown>> {
  const MIME: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    txt: 'text/plain',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
  const walk = async (item: unknown): Promise<unknown> => {
    if (Array.isArray(item)) return Promise.all(item.map(walk));
    if (!isObject(item)) return item;
    if (typeof item['$file'] === 'string') {
      const filename = item['$file'];
      const ext = filename.includes('.')
        ? filename.split('.').pop()!.toLowerCase()
        : '';
      const id = randomUUID();
      const now = new Date();
      const row = {
        id,
        documentId: null,
        uploadedById: actorId,
        disk: 'test',
        key: `tests/${id}`,
        filename,
        ext,
        mimeType: MIME[ext] ?? 'application/octet-stream',
        size: typeof item['size'] === 'number' ? item['size'] : 1024,
        createdAt: now,
        updatedAt: now,
      };
      await db.repository(COLLECTIONS.attachments).createOne({ values: row });
      return { fileId: id, filename, mimeType: row.mimeType, size: row.size };
    }
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(item))
      out[key] = await walk(child);
    return out;
  };
  return (await walk(value)) as Record<string, unknown>;
}

interface CaseState {
  readonly key: string;

  documentId?: string;
  readonly receipts: Map<string, string>;
  readonly opened: Map<string, number>;
  now: Date;
}

function stepValues(
  step: JsonObject,
  suite: TestSuite,
): Record<string, unknown> {
  const from =
    typeof step['valuesFrom'] === 'string'
      ? (suite.documents[step['valuesFrom']] ?? {})
      : {};
  const values = isObject(step['values']) ? step['values'] : {};
  return { ...from, ...values };
}

async function lastRun(
  db: DatabaseConnection,
  documentId: string,
): Promise<RunRow | undefined> {
  const runs = await db.repository<RunRow>(COLLECTIONS.runs).findMany({
    filter: { documentId },
    sort: (s) => s.field('seq').desc(),
    limit: 1,
  });
  return runs[0];
}

async function openTasks(
  db: DatabaseConnection,
  documentId: string,
): Promise<TaskRow[]> {
  const run = await lastRun(db, documentId);
  if (!run) return [];
  return [
    ...(await db.repository<TaskRow>(COLLECTIONS.tasks).findMany({
      filter: { runId: run.id },
      sort: (s) => s.field('id').asc(),
    })),
  ];
}

async function extensionInput(
  scratch: Scratch,
  state: CaseState,
  step: JsonObject,
  actorId: string,
) {
  if (!state.documentId) throw new StepFailure('Submit a document first.');
  const db = connectionOf(scratch);
  const run = await lastRun(db, state.documentId);
  const task = step['node']
    ? (await openTasks(db, state.documentId)).find(
        (t) =>
          t.nodeKey === step['node'] &&
          t.assigneeId === actorId &&
          t.status === 'pending',
      )
    : undefined;
  const input = Object.fromEntries(
    Object.entries(isObject(step['input']) ? step['input'] : {}).map(
      ([name, value]) => {
        if (isObject(value) && typeof value['$user'] === 'string')
          return [name, scratch.userId(value['$user'])];
        if (isObject(value) && typeof value['$event'] === 'string') {
          const id = state.receipts.get(value['$event']);
          if (!id)
            throw new StepFailure('Unknown event alias: ' + value['$event']);
          return [name, id];
        }
        return [name, value];
      },
    ),
  );
  return {
    key: text(step['key']),
    input,
    revision: run?.revision,
    taskId: task ? String(task.id) : undefined,
  };
}

async function act(
  scratch: Scratch,
  suite: TestSuite,
  testCase: TestCase,
  state: CaseState,
  step: JsonObject,
): Promise<void> {
  const { engine } = scratch;
  const action = text(step['action']);
  const applicant = testCase.applicant ?? suite.people.defaultApplicant;
  const alias = typeof step['as'] === 'string' ? step['as'] : applicant;
  if (!alias)
    throw new StepFailure(
      'The step names no "as" and the case has no applicant.',
    );
  const actor = { id: scratch.userId(alias) };
  const requestId = randomUUID();
  const db = connectionOf(scratch);
  const document = () => {
    if (!state.documentId)
      throw new StepFailure('No document was started yet.');
    return state.documentId;
  };

  if (action === 'resumeNode') {
    const run = await lastRun(db, document());
    const key = text(step['node']);
    const row =
      run &&
      (await db
        .repository<import('../engine/rows.js').NodeRunRow>(
          COLLECTIONS.nodeRuns,
        )
        .findOne({
          filter: { runId: run.id, nodeKey: key, status: 'active' },
        }));
    if (!row || !scratch.runtime?.nodeTypes.has(row.nodeType))
      throw new StepFailure('No active plugin node: ' + key);
    const result = step['result'];
    if (
      !isObject(result) ||
      typeof result['kind'] !== 'string' ||
      !['complete', 'return', 'reject', 'cancel'].includes(result['kind']) ||
      (result['kind'] === 'complete' &&
        typeof result['outcome'] !== 'string') ||
      ['values', 'save'].some(
        (k) => result[k] !== undefined && !isObject(result[k]),
      ) ||
      (result['comment'] !== undefined && typeof result['comment'] !== 'string')
    )
      throw new StepFailure('Invalid plugin node result.');
    await engine.kernel.resumeNode({
      nodeRunId: String(row.id),
      requestId,
      result: result as Exclude<
        import('../node-types.js').NodeResult,
        { kind: 'wait' }
      >,
    });
    return;
  }
  if (action === 'submit' || action === 'save') {
    if (action === 'submit' && state.documentId) {
      await engine.submit({ documentId: state.documentId, actor, requestId });
      return;
    }
    const { documentId } = await engine.start({
      key: state.key,
      actor,
      requestId,
      submit: action === 'submit',
      values: await withUploads(db, actor.id, stepValues(step, suite)),
      ...(typeof step['refKey'] === 'string' ? { refKey: step['refKey'] } : {}),
    });
    state.documentId = String(documentId);
    return;
  }
  if (action === 'resubmit') {
    const run = await lastRun(db, document());
    await engine.resubmit({
      ...(run ? { runId: String(run.id), revision: run.revision } : {}),
      documentId: document(),
      actor,
      requestId,
      values: await withUploads(db, actor.id, stepValues(step, suite)),
    });
    return;
  }
  if (action === 'withdraw' || action === 'cancel') {
    await engine[action]({ documentId: document(), actor, requestId });
    return;
  }
  if (action === 'executeAction') {
    const result = await engine.executeAction(
      document(),
      actor,
      await extensionInput(scratch, state, step, actor.id),
      text(step['requestId'] ?? requestId),
    );
    if (typeof step['saveAs'] === 'string')
      state.receipts.set(step['saveAs'], result.response['eventId'] as string);
    return;
  }
  if (action === 'terminate') {
    // Terminating is an administrator's; the test actor stands for one.
    await engine.terminate({
      documentId: document(),
      actor: { ...actor, admin: true },
      requestId,
      reason:
        typeof step['reason'] === 'string'
          ? step['reason']
          : 'Terminated by a test case.',
    });
    return;
  }
  if (action === 'view') {
    const run = await lastRun(db, document());
    state.opened.set(text(step['saveAs'] ?? alias), run?.revision ?? 0);
    return;
  }
  const status = action === 'markRead' ? 'unread' : 'pending';
  const node = typeof step['node'] === 'string' ? step['node'] : undefined;
  const task = (await openTasks(db, document())).find(
    (row) =>
      row.assigneeId === actor.id &&
      row.status === status &&
      (!node || row.nodeKey === node),
  );
  if (!task)
    throw new ApprovalFlowsError(
      'TASK_NOT_FOUND',
      `${alias} has no ${status} task${node ? ` at ${node}` : ''}.`,
    );
  const run = await lastRun(db, document());
  const opened =
    typeof step['opened'] === 'string'
      ? state.opened.get(step['opened'])
      : undefined;
  const handler = scratch.runtime?.taskActions.get(action);
  const input: TaskActionInput = {
    requestId,
    revision: opened ?? run?.revision ?? 0,
    ...(typeof step['comment'] === 'string'
      ? { comment: step['comment'] }
      : {}),
    ...(typeof step['target'] === 'string' ? { target: step['target'] } : {}),
    ...(typeof step['userId'] === 'string'
      ? { userId: scratch.userId(step['userId']) }
      : {}),
    ...(Array.isArray(step['userIds']) && handler?.target
      ? handler.target(step['userIds'].map((id) => scratch.userId(text(id))))
      : {}),
    ...Object.fromEntries(
      Object.keys(handler?.input ?? {})
        .filter((field) => step[field] !== undefined)
        .map((field) => [field, step[field]]),
    ),
    ...(isObject(step['values']) || typeof step['valuesFrom'] === 'string'
      ? { values: await withUploads(db, actor.id, stepValues(step, suite)) }
      : {}),
  };
  await engine.act(String(task.id), action, actor, input);
}

async function assertPath(
  scratch: Scratch,
  suite: TestSuite,
  testCase: TestCase,
  step: JsonObject,
): Promise<void> {
  const alias =
    (typeof step['as'] === 'string' ? step['as'] : undefined) ??
    testCase.applicant ??
    suite.people.defaultApplicant;
  if (!alias)
    throw new StepFailure(
      'The step names no "as" and the case has no applicant.',
    );
  const model = await scratch.model();
  if (!model) throw new StepFailure('The approval has no current version.');
  const userId = scratch.userId(alias);
  const actual: Record<string, unknown> = {};
  if ('startable' in step)
    actual['startable'] = await scratch.engine.isInitiator(model, userId);
  if ('nodes' in step || 'assignees' in step) {
    const path = await scratch.engine.previewPath(
      model,
      stepValues(step, suite),
      userId,
    );
    actual['nodes'] = path.map((entry) => entry.nodeKey);
    actual['assignees'] = Object.fromEntries(
      path.map((entry) => [
        entry.nodeKey,
        entry.assignees.map((id) => scratch.alias(id)),
      ]),
    );
    actual['modes'] = Object.fromEntries(
      path.map((entry) => [entry.nodeKey, entry.policy?.name ?? null]),
    );
  }
  if ('startable' in step && step['startable'] !== actual['startable'])
    throw new StepFailure(
      'Who may start it differs.',
      step['startable'],
      actual['startable'],
    );
  if ('nodes' in step && !matches(step['nodes'], actual['nodes']))
    throw new StepFailure('The path differs.', step['nodes'], actual['nodes']);
  if (isObject(step['assignees']))
    for (const [node, expected] of Object.entries(step['assignees'])) {
      const people =
        (actual['assignees'] as Record<string, string[]>)[node] ?? [];
      const want = isObject(expected) ? expected['users'] : expected;
      if (Array.isArray(want) && !sameSet(want.map(String), people))
        throw new StepFailure(`The people of ${node} differ.`, want, people);
      if (isObject(expected) && 'mode' in expected) {
        const mode = (actual['modes'] as Record<string, unknown>)[node];
        if (expected['mode'] !== mode)
          throw new StepFailure(
            `The mode of ${node} differs.`,
            expected['mode'],
            mode,
          );
      }
    }
}

async function assertVisible(
  scratch: Scratch,
  state: CaseState,
  step: JsonObject,
): Promise<void> {
  const participant = typeof step['as'] === 'string' ? step['as'] : undefined;
  const column = participant ?? text(step['node']);
  if (!column)
    throw new StepFailure('"visible" needs a node or a participant (as).');
  const access = new Map<string, string>();
  if (participant) {
    if (!state.documentId || !scratch.views)
      throw new StepFailure('No document was started yet.');
    try {
      const detail = await scratch.views.document(state.documentId, {
        id: scratch.userId(participant),
      });
      for (const field of detail.fields)
        access.set(field.name, field.permission);
      for (const field of Object.keys({
        ...detail.values,
        ...detail.initialValues,
      }))
        if (!access.has(field))
          throw new StepFailure(
            `The detail exposes a hidden value for ${field}.`,
          );
    } catch (error) {
      if (error instanceof ApprovalFlowsError)
        throw new StepFailure(
          `${participant} cannot open the document: ${error.code}.`,
        );
      throw error;
    }
  } else {
    const model = await scratch.model();
    if (!model) throw new StepFailure('The approval has no current version.');
    for (const [name, value] of model.columnFields(column))
      access.set(name, value);
  }
  const check = (
    list: unknown,
    wanted: (value: string | undefined) => boolean,
    label: string,
  ) => {
    if (!Array.isArray(list)) return;
    for (const field of list.map(String))
      if (!wanted(access.get(field)))
        throw new StepFailure(
          `${field} is not ${label} at ${column}.`,
          label,
          access.get(field) ?? 'hide',
        );
  };
  check(
    step['fields'],
    (value) => value !== undefined && value !== 'hide',
    'visible',
  );
  check(
    step['hidden'],
    (value) => value === undefined || value === 'hide',
    'hidden',
  );
  check(step['readonly'], (value) => value === 'read', 'read-only');
  check(
    step['editable'],
    (value) => value === 'edit' || value === 'req',
    'editable',
  );
}

function assertCalls(scratch: Scratch, step: JsonObject): void {
  const actual = scratch.calls ?? [];
  if (!matches(step['calls'], actual))
    throw new StepFailure(
      'The approval function calls differ.',
      step['calls'],
      actual,
    );
}

async function assertWrites(
  scratch: Scratch,
  suite: TestSuite,
  step: JsonObject,
): Promise<void> {
  const input = z
    .object({
      collection: dataName,
      connection: dataName.optional(),
      filter: z.record(dataName, dataScalar).optional(),
      rows: z.array(z.record(dataName, z.unknown())).optional(),
      delta: z.record(dataName, z.number()).optional(),
    })
    .parse(step);
  if (!input.rows && !input.delta)
    throw new StepFailure('A writes assertion needs rows or delta.');
  const connection = input.connection ?? MAIN_CONNECTION;
  const tables =
    connection === MAIN_CONNECTION
      ? suite.records.collections
      : suite.records.connections[connection];
  if (!tables || !Object.hasOwn(tables, input.collection))
    throw new StepFailure('The collection needs a records fixture.');
  const db = scratch.database!.connection(
    connection === MAIN_CONNECTION ? undefined : connection,
  );
  const definition = await db.collections.get(input.collection);
  const primary =
    definition?.constraints?.flatMap((constraint) =>
      constraint.type === 'primary' && 'fields' in constraint
        ? constraint.fields
        : [],
    ) ?? [];
  const rows = await db.repository(input.collection).findMany({
    ...(input.filter ? { filter: input.filter } : {}),
    ...(primary.length
      ? { sort: (sort) => primary.map((name) => sort.field(name).asc()) }
      : {}),
  });
  if (input.rows && !matches(input.rows, rows))
    throw new StepFailure(
      'The final collection rows differ.',
      input.rows,
      rows,
    );
  if (input.delta) {
    const fixtures = input.connection
      ? scratch.fixtures?.connections[input.connection]
      : scratch.fixtures?.collections;
    const previous = (fixtures?.[input.collection]?.rows ?? []).filter((row) =>
      matches(input.filter ?? {}, row),
    );
    const sum = (rows: readonly Record<string, unknown>[], field: string) =>
      rows.reduce((total, row) => total + Number(row[field] ?? 0), 0);
    const actual = Object.fromEntries(
      Object.keys(input.delta).map((field) => [
        field,
        sum(rows, field) - sum(previous, field),
      ]),
    );
    if (!matches(input.delta, actual))
      throw new StepFailure(
        'The collection changes differ.',
        input.delta,
        actual,
      );
  }
}

async function assertPrecheck(
  scratch: Scratch,
  suite: TestSuite,
  testCase: TestCase,
  state: CaseState,
  step: JsonObject,
): Promise<void> {
  if (!state.documentId)
    throw new StepFailure('Save a document before prechecking it.');
  const alias =
    typeof step['as'] === 'string'
      ? step['as']
      : (testCase.applicant ?? suite.people.defaultApplicant);
  if (!alias)
    throw new StepFailure(
      'The step names no "as" and the case has no applicant.',
    );
  const {
    event,
    taskId,
    decision: action,
    revision,
    values,
    comment,
    target,
  } = step;
  const precheck = precheckSchemas(scratch.runtime);
  const body = precheck.body.parse({
    event,
    ...(event === 'extension'
      ? await extensionInput(scratch, state, step, scratch.userId(alias))
      : {}),
    ...(action === undefined ? {} : { action }),
    ...(taskId === undefined ? {} : { taskId }),
    ...(revision === undefined ? {} : { revision }),
    ...(comment === undefined ? {} : { comment }),
    ...(target === undefined ? {} : { target }),
    ...(values === undefined && step['valuesFrom'] === undefined
      ? {}
      : { values: stepValues(step, suite) }),
  });
  const actual = await scratch.engine.precheck(
    state.documentId,
    { id: scratch.userId(alias) },
    precheck.input(body),
  );
  if (!isObject(step['result']) || !matches(step['result'], actual))
    throw new StepFailure(
      'The precheck result differs.',
      step['result'],
      actual,
    );
}

async function assertCopies(
  scratch: Scratch,
  db: DatabaseConnection,
  documentId: string,
  step: JsonObject,
): Promise<void> {
  const actor = scratch.userId(text(step['actor']));
  const copies = (await openTasks(db, documentId)).filter(
    (task) =>
      task.kind === 'cc' &&
      task.assigneeId === actor &&
      (!step['node'] || task.nodeKey === step['node']),
  );
  const read = step['read'];
  if (
    copies.length !== step['count'] ||
    (typeof read === 'boolean' &&
      copies.some((task) => task.status !== (read ? 'read' : 'unread')))
  )
    throw new StepFailure(
      'The copy records differ.',
      step,
      copies.map((task) => ({ node: task.nodeKey, status: task.status })),
    );
}

function assertNotices(
  scratch: Scratch,
  documentId: string,
  step: JsonObject,
): void {
  const actual = (scratch.notices ?? [])
    .filter((item) => item.documentId === documentId)
    .map(({ type, to, channel, title, body }) => ({
      type,
      to,
      channel,
      title,
      body,
    }));
  const remaining = [...actual];
  const items = step['items'];
  if (
    !Array.isArray(items) ||
    ((step['exact'] || !items.length) && items.length !== actual.length)
  )
    throw new StepFailure('The notifications differ.', items, actual);
  // A broad event match must not consume a specifically requested delivery.
  for (const item of [...items].sort(
    (a, b) => Object.keys(b ?? {}).length - Object.keys(a ?? {}).length,
  )) {
    const index = remaining.findIndex((sent) => matches(item, sent));
    if (index < 0)
      throw new StepFailure('The notifications differ.', items, actual);
    remaining.splice(index, 1);
  }
}

async function assertPendingExactly(
  scratch: Scratch,
  db: DatabaseConnection,
  documentId: string,
  step: JsonObject,
): Promise<void> {
  const actual: Record<string, string[]> = {};
  for (const task of await openTasks(db, documentId))
    if (task.status === 'pending' && task.assigneeId && task.kind !== 'cc')
      (actual[task.nodeKey] ??= []).push(scratch.alias(task.assigneeId));
  const expected = isObject(step['tasks']) ? step['tasks'] : {};
  const nodes = new Set([...Object.keys(expected), ...Object.keys(actual)]);
  for (const node of nodes) {
    const want = Array.isArray(expected[node]) ? expected[node].map(text) : [];
    if (!sameSet(want, actual[node] ?? []))
      throw new StepFailure('The open tasks differ.', expected, actual);
  }
}

async function assertDocument(
  db: DatabaseConnection,
  documentId: string,
  step: JsonObject,
): Promise<void> {
  const row = await db
    .repository<DocumentFields>(COLLECTIONS.documents)
    .findOne({ filter: { id: documentId } });
  if (!row) throw new StepFailure('The document is gone.');
  const run = await lastRun(db, documentId);
  const actual: Record<string, unknown> = {
    status: row.status,
    title: row.title,
    refKey: row.refKey,
    documentNo: row.documentNo ?? null,
    data: JSON.parse(row.data) as unknown,
    initialValues: run ? (JSON.parse(run.initialData) as unknown) : null,
    revision: run?.revision ?? null,
  };
  for (const field of [
    'status',
    'title',
    'refKey',
    'documentNo',
    'data',
    'initialValues',
    'revision',
  ])
    if (field in step && !matches(step[field], actual[field]))
      throw new StepFailure(
        `The document's ${field} differs.`,
        step[field],
        actual[field],
      );
}

async function assert(
  scratch: Scratch,
  suite: TestSuite,
  testCase: TestCase,
  state: CaseState,
  step: JsonObject,
): Promise<void> {
  const kind = text(step['expect']);
  if (kind === 'path') return assertPath(scratch, suite, testCase, step);
  if (kind === 'visible') return assertVisible(scratch, state, step);
  if (kind === 'calls') return assertCalls(scratch, step);
  if (kind === 'writes') return assertWrites(scratch, suite, step);
  if (kind === 'precheck')
    return assertPrecheck(scratch, suite, testCase, state, step);
  if (!state.documentId) throw new StepFailure('No document was started yet.');
  const db = connectionOf(scratch);
  if (kind === 'copies')
    return assertCopies(scratch, db, state.documentId, step);
  if (kind === 'notices') return assertNotices(scratch, state.documentId, step);
  if (kind === 'pendingExactly')
    return assertPendingExactly(scratch, db, state.documentId, step);
  if (kind === 'document') return assertDocument(db, state.documentId, step);
  throw new StepFailure(`"${kind}" is not an assertion of this phase.`);
}

function expectedError(
  error: unknown,
  expected: JsonObject,
): { ok: boolean; actual: unknown } {
  const code = error instanceof ApprovalFlowsError ? error.code : undefined;
  const details = error instanceof ApprovalFlowsError ? error.details : {};
  const fields = Array.isArray(details['fieldViolations'])
    ? (details['fieldViolations'] as { field?: unknown }[]).map(
        (entry) => entry.field,
      )
    : typeof details['field'] === 'string'
      ? [details['field']]
      : [];
  const actual = {
    reason: code ?? (error instanceof Error ? error.message : String(error)),
    ...(fields.length > 0 ? { fields } : {}),
  };
  if (code !== expected['reason']) return { ok: false, actual };
  const field = expected['field'];
  if (
    typeof field === 'string' &&
    !fields.includes(field) &&
    !fields.includes(`values.${field}`)
  )
    return { ok: false, actual };
  return { ok: true, actual };
}

async function runCase(
  pkg: ApprovalPackage,
  suite: TestSuite,
  testCase: TestCase,
  options: RunTestsOptions,
): Promise<TestCaseResult> {
  const base = { id: testCase.id, file: testCase.file, title: testCase.title };
  if (testCase.skip !== undefined)
    return { ...base, status: 'skipped', message: testCase.skip };
  const usesPage = testCase.steps.some(
    (step) => 'open' in step || 'fill' in step || step['expect'] === 'page',
  );
  if (testCase.runs === 'browser' || usesPage)
    return {
      ...base,
      status: 'needsBrowser',
      message: 'This case needs a browser runner.',
    };
  const missing = [
    ...new Set(
      testCase.steps
        .map((step) =>
          typeof step['expect'] === 'string'
            ? LATER_EXPECTS[step['expect']]
            : undefined,
        )
        .filter((value): value is string => value !== undefined),
    ),
  ];
  if (missing.length > 0)
    return {
      ...base,
      status: 'unsupported',
      missing,
      message: `Unsupported assertions: ${missing.join(', ')}.`,
    };
  if (testCase.steps.length > MAX_STEPS)
    return {
      ...base,
      status: 'error',
      message: `A case has at most ${MAX_STEPS} steps.`,
    };

  const state: CaseState = {
    key: pkg.key,

    receipts: new Map(),
    opened: new Map(),
    now: testCase.clock
      ? new Date(testCase.clock)
      : new Date('2026-01-05T09:00:00Z'),
  };
  let scratch: Scratch;
  try {
    // A case that starts nothing needs no database, so it runs even where SQLite is missing.
    const open = testCase.steps.every((step) =>
      MODEL_EXPECTS.has(text(step['expect'])),
    )
      ? openModelScratch
      : openScratch;
    scratch = await open({
      pkg,
      people: suite.people,
      clock: () => state.now,
      defaultLocale: options.defaultLocale,
      records: suite.records,
      stubs: suite.functions,
      actions: options.actions,
      functions: options.functions,
      userScopes: options.userScopes,
      extensions: options.extensions,
    });
  } catch (error) {
    return {
      ...base,
      status: 'error',
      message:
        error instanceof ScratchUnavailableError
          ? error.message
          : `The test environment could not start: ${error instanceof Error ? error.message : String(error)}`,
      ...(error instanceof ScratchUnavailableError
        ? { missing: ['sqlite'] }
        : {}),
    };
  }
  try {
    if (!scratch.imported.activated)
      return {
        ...base,
        status: 'error',
        message: `The approval did not import as an active version (${scratch.imported.status})${importReason(scratch.imported)}.`,
        actual: {
          problems: scratch.imported.problems.filter(
            (problem) => problem.level === 'error',
          ),
          missingEnv: scratch.imported.missingEnv,
        },
      };
    for (const [index, step] of testCase.steps.entries()) {
      try {
        if ('clock' in step) {
          const to = text(step['clock']);
          const relative = /^\+(\d+)([smhd])$/.exec(to);
          state.now = relative
            ? new Date(
                state.now.getTime() +
                  Number(relative[1]) *
                    { s: 1e3, m: 6e4, h: 3.6e6, d: 8.64e7 }[relative[2] as 's'],
              )
            : new Date(to);
          continue;
        }
        if (typeof step['action'] === 'string') {
          const expected = isObject(step['expectError'])
            ? step['expectError']
            : undefined;
          try {
            await act(scratch, suite, testCase, state, step);
          } catch (error) {
            if (!expected) throw error;
            const outcome = expectedError(error, expected);
            if (!outcome.ok)
              throw new StepFailure(
                'The step failed differently.',
                expected,
                outcome.actual,
              );
            continue;
          }
          if (expected)
            throw new StepFailure(
              'The step was expected to fail but succeeded.',
              expected,
              'success',
            );
          continue;
        }
        await assert(scratch, suite, testCase, state, step);
      } catch (error) {
        const run =
          state.documentId && scratch.database
            ? await lastRun(connectionOf(scratch), state.documentId)
            : undefined;
        const nodePath = run?.cursor ?? [];
        const node = nodePath.at(-1);
        const comparePaths =
          error instanceof StepFailure &&
          (step['expect'] === 'path' || step['expect'] === 'pendingExactly');
        const conditions = comparePaths
          ? conditionsFor(pkg.files, error.expected, error.actual)
          : node
            ? conditionsFor(pkg.files, [], [node])
            : [];
        const at = {
          failedStep: index + 1,
          stepPath: `/steps/${index}`,
          step,
          ...(nodePath.length ? { nodePath } : {}),
          ...(conditions.length ? { conditions } : {}),
        };
        if (error instanceof StepFailure) {
          return {
            ...base,
            status: 'failed',
            ...at,
            message: error.message,
            ...(error.expected !== undefined
              ? { expected: error.expected }
              : {}),
            ...(error.actual !== undefined ? { actual: error.actual } : {}),
          };
        }
        return {
          ...base,
          status: 'failed',
          ...at,
          message:
            error instanceof ApprovalFlowsError
              ? `${error.code}: ${error.message}`
              : error instanceof Error
                ? error.message
                : String(error),
          ...(error instanceof ApprovalFlowsError
            ? { actual: { reason: error.code } }
            : {}),
        };
      }
    }
    return { ...base, status: 'passed' };
  } finally {
    await scratch.destroy();
  }
}

/** Runs the test cases of `pkg`, one throwaway engine each, and lists the test code it does not run. */
export async function runPackageTests(
  pkg: ApprovalPackage,
  options: RunTestsOptions = {},
): Promise<TestReport> {
  const started = Date.now();
  const suite = readTestSuite(pkg.files, taskActionNames(options.extensions));
  const deadline = started + (options.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS);
  const selected = suite.cases
    .filter(
      (testCase) => options.only === undefined || testCase.id === options.only,
    )
    .filter(
      (testCase) =>
        options.tag === undefined || testCase.tags.includes(options.tag),
    );
  const results: TestCaseResult[] = [];
  for (const [index, testCase] of selected.entries()) {
    const stop =
      index >= MAX_CASES
        ? `A run has at most ${MAX_CASES} cases.`
        : Date.now() > deadline
          ? 'The run ran out of time.'
          : (await options.cancelled?.())
            ? 'The run was cancelled.'
            : undefined;
    if (stop) {
      results.push({
        id: testCase.id,
        file: testCase.file,
        title: testCase.title,
        status: 'skipped',
        message: stop,
      });
      continue;
    }
    const caseStarted = Date.now();
    const result = await runCase(pkg, suite, testCase, options);
    results.push({ ...result, durationMs: Date.now() - caseStarted });
  }
  if (options.only === undefined && options.tag === undefined)
    for (const file of suite.codeFiles)
      results.push({
        id: file,
        file,
        status: 'localOnly',
        message:
          'Run this TypeScript test separately with the application test runner.',
      });
  const summary: Record<TestCaseStatus, number> = {
    passed: 0,
    failed: 0,
    error: 0,
    skipped: 0,
    needsBrowser: 0,
    localOnly: 0,
    unsupported: 0,
  };
  for (const result of results) summary[result.status] += 1;
  const executed = summary.passed + summary.failed;
  return {
    executed,
    notRun: results.length - executed,
    summary,
    cases: results,
    problems: suite.problems,
    durationMs: Date.now() - started,
  };
}
