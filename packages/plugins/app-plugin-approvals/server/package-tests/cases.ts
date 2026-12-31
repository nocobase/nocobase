/**
 * The test cases of an approval package (`docs/approval/spec/agent-and-dev.md` section 5): `tests/**\/*.test.json`
 * with the fixtures in `tests/fixtures/`. This module reads them from a package's files and finds what is wrong with
 * them; `runner.ts` runs them.
 */
import { containerBranches } from '../../shared/definition/node-paths.js';
import {
  FUNCTIONS_FILE,
  RECORDS_FILE,
  functionsFixture,
  recordsFixture,
  type FunctionStubs,
  type RecordsFixture,
} from './hook-fixtures.js';
import type { TestProblem } from '../../shared/test-report.js';
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import { TEST_FILE } from '../definitions/env.js';
import { isPeopleField } from '../../shared/user-scope.js';

/** A test case file: one scenario. */
export const CASE_FILE: RegExp =
  /^tests\/(?:[A-Za-z0-9_][A-Za-z0-9._-]*\/)*[A-Za-z0-9_][A-Za-z0-9._-]*\.test\.json$/;
/** Test code, run only by a local agent, a Runner or CI. */
export const CODE_TEST_FILE: RegExp = /^tests\/.*\.test\.tsx?$/;
export const PEOPLE_FILE = 'tests/fixtures/people.json';
export const DOCUMENTS_FILE = 'tests/fixtures/documents.json';
const FIXTURE_FILE = /^tests\/fixtures\/[A-Za-z0-9_][A-Za-z0-9._-]*\.json$/;

export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };

export interface TestPeople {
  /** Alias → the roles the test user has. */
  readonly actors: Readonly<
    Record<string, { readonly roles: readonly string[] }>
  >;
  /** The environment's named people, by alias, as `env.json` writes them by username. */
  readonly env?: import('../compiler/model.js').StoredEnv;
  readonly defaultApplicant?: string;
}

export interface TestCase {
  /** The path below `tests/` without `.test.json`. */
  readonly id: string;
  readonly file: string;
  readonly title: string;
  readonly runs: 'server' | 'browser';
  readonly tags: readonly string[];
  readonly skip?: string;
  readonly applicant?: string;
  readonly clock?: string;
  readonly steps: readonly JsonObject[];
}

export interface TestSuite {
  readonly people: TestPeople;
  readonly records: RecordsFixture;
  readonly functions: FunctionStubs;
  readonly documents: Readonly<Record<string, JsonObject>>;
  readonly cases: readonly TestCase[];
  /** `tests/**\/*.test.ts(x)`: listed, never run here. */
  readonly codeFiles: readonly string[];
  readonly problems: readonly TestProblem[];
}

export type { TestProblem } from '../../shared/test-report.js';

/**
 * The actions a case may take, as the engine names them, and the steps that only stand for something; the task actions
 * of installed extensions besides.
 */
export const ACTIONS: ReadonlySet<string> = new Set([
  'resumeNode',
  'submit',
  'save',
  'resubmit',
  'approve',
  'reject',
  'complete',
  'return',
  'markRead',
  'executeAction',
  'withdraw',
  'cancel',
  'terminate',
  'view',
]);
/** What the first phase asserts on the server. */
export const SERVER_EXPECTS: ReadonlySet<string> = new Set([
  'path',
  'pendingExactly',
  'document',
  'visible',
  'copies',
  'notices',
  'precheck',
  'calls',
  'writes',
]);
/** Assertions planned for later phases: a case using one is reported `unsupported`. */
export const LATER_EXPECTS: Readonly<Record<string, string>> = {
  function: 'functions',
  changes: 'changes',
  events: 'events',
};

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parse(
  files: ReadonlyMap<string, string>,
  file: string,
  problems: TestProblem[],
): unknown {
  const text = files.get(file);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    problems.push({
      level: 'error',
      code: 'TEST_JSON',
      file,
      message: `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    });
    return undefined;
  }
}

function readPeople(
  files: ReadonlyMap<string, string>,
  problems: TestProblem[],
): TestPeople {
  const raw = parse(files, PEOPLE_FILE, problems);
  if (raw === undefined) return { actors: {} };
  const shape = (message: string, path?: string) =>
    problems.push({
      level: 'error',
      code: 'TEST_SHAPE',
      file: PEOPLE_FILE,
      message,
      ...(path ? { path } : {}),
    });
  if (!isObject(raw) || !isObject(raw['actors'])) {
    shape('people.json needs an "actors" object.');
    return { actors: {} };
  }
  const actors: Record<string, { roles: string[] }> = {};
  for (const [alias, actor] of Object.entries(raw['actors'])) {
    const roles =
      isObject(actor) && Array.isArray(actor['roles']) ? actor['roles'] : [];
    if (!/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(alias))
      shape(`"${alias}" is not a usable alias.`, `/actors/${alias}`);
    actors[alias] = {
      roles: roles.filter((role): role is string => typeof role === 'string'),
    };
  }
  const env = isObject(raw['env'])
    ? (raw['env'] as TestPeople['env'])
    : undefined;
  const defaultApplicant =
    typeof raw['defaultApplicant'] === 'string'
      ? raw['defaultApplicant']
      : undefined;
  const known = (alias: unknown, path: string) => {
    if (typeof alias === 'string' && !(alias in actors))
      problems.push({
        level: 'error',
        code: 'TEST_UNKNOWN_ACTOR',
        file: PEOPLE_FILE,
        message: `"${alias}" is not one of the actors.`,
        path,
      });
  };
  known(defaultApplicant, '/defaultApplicant');
  const checkLists = (
    lists: NonNullable<TestPeople['env']>['start'],
    path: string,
  ) => {
    for (const [field, aliases] of Object.entries(lists ?? {})) {
      // Conditions name people by id, not by alias.
      if (isPeopleField(field)) continue;
      if (!Array.isArray(aliases)) {
        shape('Expected an array of aliases.', path + '/' + field);
        continue;
      }
      aliases.forEach((alias, index) =>
        known(alias, `${path}/${field}/${index}`),
      );
    }
  };
  checkLists(env?.start, '/env/start');
  for (const [node, entry] of Object.entries(env?.nodes ?? {}))
    checkLists(entry, '/env/nodes/' + node);
  return {
    actors,
    ...(env ? { env } : {}),
    ...(defaultApplicant ? { defaultApplicant } : {}),
  };
}

/** The node keys of `flow.json`, branches included; undefined when it does not parse. */
function flowNodeKeys(
  files: ReadonlyMap<string, string>,
): Set<string> | undefined {
  let flow: unknown;
  try {
    flow = JSON.parse(files.get('flow.json') ?? '');
  } catch {
    return undefined;
  }
  const keys = new Set<string>();
  const walk = (nodes: unknown): void => {
    if (!Array.isArray(nodes)) return;
    for (const node of nodes) {
      if (!isObject(node)) continue;
      if (typeof node['key'] === 'string') keys.add(node['key']);
      for (const child of containerBranches(node)) walk([child.node]);
      if (Array.isArray(node['branches']))
        for (const branch of node['branches'])
          if (isObject(branch)) walk(branch['nodes']);
    }
  };
  if (isObject(flow)) walk(flow['nodes']);
  return keys;
}

/** Where a step names a node: `node`, the keys of `assignees` and `tasks`, the list of `nodes` and a `return` target. */
function namedNodes(step: JsonObject): { node: string; path: string }[] {
  const named: { node: string; path: string }[] = [];
  if (typeof step['node'] === 'string')
    named.push({ node: step['node'], path: '/node' });
  if (step['action'] === 'return' && typeof step['target'] === 'string')
    named.push({ node: step['target'], path: '/target' });
  if (Array.isArray(step['nodes']))
    for (const [index, node] of step['nodes'].entries())
      if (typeof node === 'string')
        named.push({ node, path: `/nodes/${index}` });
  for (const field of ['assignees', 'tasks'])
    if (isObject(step[field]))
      for (const node of Object.keys(step[field]))
        named.push({ node, path: `/${field}/${node}` });
  return named;
}

/** Columns and targets that are not nodes of the flow. */
const NOT_NODES: ReadonlySet<string> = new Set([
  'start',
  'resubmit',
  'applicant',
  'previous',
]);

/** The task actions the installed extensions register, which a case may take as well. */
export function taskActionNames(
  extensions: readonly Pick<
    import('../spi.js').ApprovalCheckExtension,
    'runtime'
  >[] = [],
): ReadonlySet<string> {
  return new Set(
    extensions.flatMap(({ runtime }) => [...runtime.taskActions.keys()]),
  );
}

/** Collects the problems of one test case file, in the order they are found. */
class CaseProblems {
  public constructor(
    private readonly file: string,
    private readonly people: TestPeople,
    private readonly problems: TestProblem[],
  ) {}

  public add(code: TestProblem['code'], message: string, path?: string): void {
    this.problems.push({
      level: 'error',
      code,
      file: this.file,
      message,
      ...(path ? { path } : {}),
    });
  }

  public shape(message: string, path?: string): void {
    this.add('TEST_SHAPE', message, path);
  }

  /** Reports an alias that names none of the actors; a value that is no string is not an alias. */
  public actor(alias: unknown, path: string): void {
    if (typeof alias === 'string' && !(alias in this.people.actors))
      this.add(
        'TEST_UNKNOWN_ACTOR',
        `"${alias}" is not one of the actors in ${PEOPLE_FILE}.`,
        path,
      );
  }
}

function readDocuments(
  files: ReadonlyMap<string, string>,
  problems: TestProblem[],
): Record<string, JsonObject> {
  const raw = parse(files, DOCUMENTS_FILE, problems);
  if (raw === undefined) return {};
  if (!isObject(raw)) {
    problems.push({
      level: 'error',
      code: 'TEST_SHAPE',
      file: DOCUMENTS_FILE,
      message: 'documents.json holds named form values: { "<name>": { … } }.',
    });
    return {};
  }
  const documents: Record<string, JsonObject> = {};
  for (const [name, values] of Object.entries(raw))
    if (isObject(values)) documents[name] = values;
  return documents;
}

function readFixture<T>(
  files: ReadonlyMap<string, string>,
  file: string,
  schema: import('zod').ZodType<T>,
  fallback: T,
  problems: TestProblem[],
): T {
  const raw = parse(files, file, problems);
  if (raw === undefined) return fallback;
  const parsed = schema.safeParse(raw);
  if (parsed.success) return parsed.data;
  for (const issue of parsed.error.issues)
    problems.push({
      level: 'error',
      code: 'TEST_SHAPE',
      file,
      message: issue.message,
      path: '/' + issue.path.map(String).join('/'),
    });
  return fallback;
}

/** The case a file holds; undefined, with the reason reported, when it holds none. */
function readCase(
  file: string,
  raw: unknown,
  problems: CaseProblems,
): TestCase | undefined {
  if (
    !isObject(raw) ||
    typeof raw['title'] !== 'string' ||
    !Array.isArray(raw['steps'])
  ) {
    problems.shape('A test case needs a "title" and a "steps" array.');
    return undefined;
  }
  const steps = raw['steps'].filter(isObject);
  if (steps.length !== raw['steps'].length)
    problems.shape('Every step is an object.', '/steps');
  return {
    id: file.slice('tests/'.length, -'.test.json'.length),
    file,
    title: raw['title'],
    runs: raw['runs'] === 'browser' ? 'browser' : 'server',
    tags: Array.isArray(raw['tags'])
      ? raw['tags'].filter((tag): tag is string => typeof tag === 'string')
      : [],
    ...(typeof raw['skip'] === 'string' ? { skip: raw['skip'] } : {}),
    ...(typeof raw['applicant'] === 'string'
      ? { applicant: raw['applicant'] }
      : {}),
    ...(typeof raw['clock'] === 'string' ? { clock: raw['clock'] } : {}),
    steps,
  };
}

function checkCopies(
  step: JsonObject,
  at: string,
  problems: CaseProblems,
): void {
  problems.actor(step['actor'], `${at}/actor`);
  if (
    typeof step['actor'] !== 'string' ||
    !Number.isInteger(step['count']) ||
    Number(step['count']) < 0 ||
    ('read' in step && typeof step['read'] !== 'boolean')
  )
    problems.shape(
      'A copies assertion needs an actor, a nonnegative count and optionally a boolean read flag.',
      at,
    );
}

const NOTICE_FIELDS: readonly string[] = [
  'type',
  'to',
  'channel',
  'title',
  'body',
];

function checkNotices(
  step: JsonObject,
  at: string,
  problems: CaseProblems,
): void {
  if ('exact' in step && typeof step['exact'] !== 'boolean')
    problems.shape('The exact flag must be a boolean.', at);
  if (!Array.isArray(step['items'])) {
    problems.shape('A notices assertion needs an items array.', at);
    return;
  }
  for (const [index, item] of step['items'].entries()) {
    const path = `${at}/items/${index}`;
    if (
      !isObject(item) ||
      typeof item['type'] !== 'string' ||
      Object.entries(item).some(
        ([key, value]) =>
          !NOTICE_FIELDS.includes(key) || typeof value !== 'string',
      )
    )
      problems.shape(
        'A notice needs a type and optionally a recipient (to), channel, title and body.',
        path,
      );
    else problems.actor(item['to'], `${path}/to`);
  }
}

/** What a person sees of the finished document, rather than of a node: `as` with lists of fields. */
function checkDetailVisibility(
  step: JsonObject,
  at: string,
  problems: CaseProblems,
): void {
  const lists = ['fields', 'hidden', 'readonly', 'editable']
    .filter((key) => key in step)
    .map((key) => step[key]);
  const areFields = lists.every(
    (list) =>
      Array.isArray(list) && list.every((field) => typeof field === 'string'),
  );
  if ('node' in step || !lists.length || !areFields)
    problems.shape(
      'For detail visibility, use as and lists of fields, hidden, readonly or editable fields without a node.',
      at,
    );
}

function checkAssertion(
  step: JsonObject,
  at: string,
  problems: CaseProblems,
): void {
  if (step['expect'] === 'copies') checkCopies(step, at, problems);
  if (step['expect'] === 'notices') checkNotices(step, at, problems);
  if (step['expect'] === 'visible' && 'as' in step)
    checkDetailVisibility(step, at, problems);
}

/** Checks what a step names: nodes of the flow, people and named form values. */
function checkReferences(
  step: JsonObject,
  at: string,
  nodeKeys: ReadonlySet<string> | undefined,
  documents: Readonly<Record<string, JsonObject>>,
  problems: CaseProblems,
): void {
  if (nodeKeys)
    for (const { node, path } of namedNodes(step))
      if (!nodeKeys.has(node) && !NOT_NODES.has(node))
        problems.add(
          'TEST_UNKNOWN_NODE',
          `"${node}" is not a node of flow.json.`,
          `${at}${path}`,
        );
  for (const field of ['userId', 'userIds']) {
    const value = step[field];
    if (Array.isArray(value))
      value.forEach((alias, index) =>
        problems.actor(alias, `${at}/${field}/${index}`),
      );
    else problems.actor(value, `${at}/${field}`);
  }
  const valuesFrom = step['valuesFrom'];
  if (typeof valuesFrom === 'string' && !(valuesFrom in documents))
    problems.add(
      'TEST_UNKNOWN_DOCUMENT',
      `"${valuesFrom}" is not in ${DOCUMENTS_FILE}.`,
      `${at}/valuesFrom`,
    );
}

/** Checks that a step does one known thing: an action, an assertion, or a browser or clock step. */
function checkStepKind(
  step: JsonObject,
  at: string,
  extensionActions: ReadonlySet<string>,
  problems: CaseProblems,
): void {
  const { action, expect } = step;
  if (typeof action === 'string') {
    if (!ACTIONS.has(action) && !extensionActions.has(action))
      problems.shape(`"${action}" is not an action.`, `${at}/action`);
  } else if (typeof expect === 'string') {
    if (
      !SERVER_EXPECTS.has(expect) &&
      !(expect in LATER_EXPECTS) &&
      expect !== 'page'
    )
      problems.shape(`"${expect}" is not an assertion.`, `${at}/expect`);
  } else if (!('clock' in step || 'open' in step || 'fill' in step))
    problems.shape(
      'A step has an "action", an "expect", a "clock", an "open" or a "fill".',
      at,
    );
}

/** The test cases and fixtures of a package's files, with what is wrong with them. */
export function readTestSuite(
  files: ReadonlyMap<string, string>,
  extensionActions: ReadonlySet<string> = new Set(),
): TestSuite {
  const nodeKeys = flowNodeKeys(files);
  const problems: TestProblem[] = [];
  const people = readPeople(files, problems);
  const documents = readDocuments(files, problems);
  const records = readFixture(
    files,
    RECORDS_FILE,
    recordsFixture,
    { collections: {}, connections: {} },
    problems,
  );
  const functions = readFixture(
    files,
    FUNCTIONS_FILE,
    functionsFixture,
    {},
    problems,
  );

  const cases: TestCase[] = [];
  const codeFiles: string[] = [];
  for (const file of [...files.keys()].sort()) {
    if (!TEST_FILE.test(file)) continue;
    if (CODE_TEST_FILE.test(file)) {
      codeFiles.push(file);
      continue;
    }
    if (FIXTURE_FILE.test(file)) continue;
    if (!CASE_FILE.test(file)) {
      problems.push({
        level: 'warning',
        code: 'TEST_FILE_IGNORED',
        file,
        message: `${file} is neither a test case (*.test.json), test code (*.test.ts, *.test.tsx) nor a fixture (tests/fixtures/*.json), so nothing reads it.`,
      });
      continue;
    }
    const raw = parse(files, file, problems);
    if (raw === undefined) continue;
    const found = new CaseProblems(file, people, problems);
    const testCase = readCase(file, raw, found);
    if (!testCase) continue;
    cases.push(testCase);
    found.actor(testCase.applicant, '/applicant');
    for (const [index, step] of testCase.steps.entries()) {
      const at = `/steps/${index}`;
      found.actor(step['as'], `${at}/as`);
      checkAssertion(step, at, found);
      checkReferences(step, at, nodeKeys, documents, found);
      checkStepKind(step, at, extensionActions, found);
    }
  }
  return { people, documents, records, functions, cases, codeFiles, problems };
}

/** The problems of a package's test files, as `check` reports them beside the package's own. */
export function checkTestFiles(
  files: ReadonlyMap<string, string>,
  extensions?: readonly Pick<
    import('../spi.js').ApprovalCheckExtension,
    'runtime'
  >[],
): ApprovalProblem[] {
  if (![...files.keys()].some((file) => TEST_FILE.test(file))) return [];
  return readTestSuite(files, taskActionNames(extensions)).problems.map(
    (problem) => ({
      level: problem.level,
      code: problem.code,
      file: problem.file,
      message: problem.message,
      ...(problem.path === undefined ? {} : { path: problem.path }),
    }),
  );
}
