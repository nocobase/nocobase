import {
  envSelections,
  isReplaced,
  listConfig,
  listFields,
  missingEnv,
} from './env.js';
import { z } from 'zod';
import {
  applicant,
  environmentLists,
  offlineRoleParams,
  offlineUserParams,
  selections,
  type ApprovalSelection,
  type AssigneeResolver,
} from '../engine/assignees.js';
import {
  envOverride,
  flowCondition,
  isEnvPlaceholder,
  LEGACY_ENV_SCOPE,
  peopleField,
  type EnvFields,
  type EnvLists,
} from '../../shared/user-scope.js';
import {
  defaultPeople,
  modernEnv,
} from '../../shared/definition/environment.js';
import {
  sharedDocumentFields,
  unsafeDocumentReferences,
  isDocumentNo,
} from './document-templates.js';
import {
  containerBranches,
  placedNodes,
} from '../../shared/definition/node-paths.js';
import {
  MAX_NUMBERING_LENGTH,
  parseNumbering,
  type NumberingProblem,
} from '../../shared/definition/numbering.js';
import { checkNotifications } from './check-notifications.js';
import { flattenMessages } from '../../shared/definition/locale.js';
import {
  NOTIFICATIONS_FILE,
  type NoticeConfig,
} from '../../shared/notifications/templates.js';
/**
 * `approval-flows check` and `POST /api/approvalFlows/{key}/draft/check`: the structure and semantic checks of one
 * approval package (flow-json.md sections 1 and 4, env.md section 6.1). It reads only what it is given: the package's
 * files, and what the application knows about collections and roles, which the caller looks up beforehand.
 * The checks that compile code are `server/code/check.ts`, which is asynchronous; whether environment people exist is checked when a version is published or activated (env.md
 * section 6.1).
 */
import {
  checkExpressionTypes,
  ExpressionSyntaxError,
  parseExpression,
  type FieldReference,
  type ValueType,
} from '../../shared/expressions.js';
import { envApplies, nodeType } from '../../shared/definition/node-types.js';
import type {
  ApprovalProblem,
  ApprovalProblemCode,
} from '../../shared/definition/problems.js';
import {
  MAX_SUMMARY_FIELDS,
  RESERVED_NODE_KEYS,
  SYSTEM_COLUMNS,
  type ApprovalInfo,
  type BranchNode,
  type FieldPermissions,
  type Flow,
  type FlowEnv,
  type FlowNode,
} from '../../shared/definition/types.js';
import {
  MODEL_FILE,
  modelValueType,
  type ApprovalModel,
} from '../../shared/definition/model.js';
import reservedKeys from '../../reserved-approval-keys.json' with { type: 'json' };
import { APPROVAL_KEY_PATTERN } from '../../shared/names.js';
import {
  approvalSchema,
  permissionsSchema,
  type JsonSchema,
} from '../../shared/schemas/index.js';
import {
  parseJsonSource,
  pointerSegment,
  type ParsedJson,
} from './json-source.js';
import type { StoredEnv } from '../compiler/model.js';
import { checkFieldModel } from './field-model-check.js';
import { compileFieldModel } from '../../shared/definition/field-model.js';
import {
  validateAgainstSchema,
  unavailableMessage,
} from './schema-validation.js';
import { definitionSchemas } from './definition-schemas.js';
import type { ApprovalCheckExtension } from '../spi.js';
import type { ResultFieldTypes } from '../node-types.js';

/** A field of a collection as the checks see it: its type, as `@nocobase/db` names field types. */
export type CheckFieldTypes = ReadonlyMap<string, string>;
type ModelFieldTypes = ReadonlyMap<string, ValueType | 'relation'>;

export interface ApprovalCheckContext {
  /**
   * The condition types the application's plugins provide. Without `resolve`, as in checks that do not start the
   * application, only the types and their parameters are checked, not whether what they name still exists.
   */
  readonly userScopes?: import('@nocobase/app-plugin-users/server/tokens').UserScopeValidator &
    Partial<
      Pick<
        import('@nocobase/app-plugin-users/server/tokens').UserScopeService,
        'resolve'
      >
    >;
  /** Version checks use stored IDs for unused-slot warnings without synthesizing a file. */
  readonly storedEnv?: StoredEnv;
  readonly actionExtensions?: readonly import('../../shared/actions.js').ActionOption[];
  readonly noticeExtensions?: readonly import('../../shared/notifications/templates.js').NoticeExtension[];
  readonly functions?: readonly import('../code/functions.js').ApprovalFunctionView[];
  readonly relationDatabase?: import('@nocobase/db').DatabaseConnection;
  readonly hookDatabase?: Pick<
    import('@nocobase/db').DatabaseManager,
    'connection'
  >;
  /** The locale whose file must hold every locale key a name uses (check 8); defaults to `en-US`. */
  readonly defaultLocale?: string;
  /** `approvals.env.file`: the environment file of this environment is `env.<file>.json`, else `env.json`. */
  readonly envFile?: string;
  /** The fields of the applicant (the users collection). */
  readonly applicantFields?: CheckFieldTypes;
  /** The application's role keys; leave it out to skip check 9. */
  readonly roles?: ReadonlySet<string>;
  /** Extensions supplied by the application or discovered by the offline CLI. */
  readonly extensions?: readonly ApprovalCheckExtension[];
  /** By node key, what `resolveResultFields` answered. Without an entry the node's `resultFields` decide. */
  readonly resultFields?: ReadonlyMap<string, ResultFieldTypes>;
}

export interface ApprovalPackage {
  /** The approval key: the name of its directory. */
  readonly key: string;
  /** The package's files, by path relative to its directory with `/` separators, as text. */
  readonly files: ReadonlyMap<string, string>;
}

const ENV_FILE = /^env(?:\.([a-z0-9][a-z0-9_-]{0,63}))?\.json$/;

const CORE_FILE =
  /^(?:(?:approval|model|permissions|flow|env|hooks\.config|[a-z]+\.schema)\.json|(?:locales|hooks|tests|lib|assets)\/.+|[^/]+\.(?:md|ts|css))$/;

const LOCALE_KEY = /^[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)+$/;
const TEMPLATE_PLACEHOLDER = /\{\{\s*([^}]*?)\s*\}\}/g;
const RELATION_TYPES = new Set([
  'belongsTo',
  'hasOne',
  'hasMany',
  'belongsToMany',
]);

/** How a collection field reads in a `when` expression. */
export function valueTypeOf(fieldType: string): ValueType | 'relation' {
  if (RELATION_TYPES.has(fieldType)) return 'relation';
  if (
    ['increments', 'integer', 'bigInt', 'decimal', 'float', 'double'].includes(
      fieldType,
    )
  )
    return 'number';
  if (['string', 'char', 'enum', 'text', 'uuid'].includes(fieldType))
    return 'string';
  if (fieldType === 'boolean') return 'boolean';
  if (['date', 'time', 'datetime', 'datetimeTz'].includes(fieldType))
    return 'date';
  return 'unknown';
}

interface LocatedNode {
  readonly node: FlowNode;
  readonly pointer: string;
}

/** The assignee nodes a flow can reach first, and whether it can reach none at all. */
function firstAssigneeNodes(
  nodes: readonly FlowNode[],
  pointer: string,
): { readonly found: LocatedNode[]; readonly passable: boolean } {
  const found: LocatedNode[] = [];
  for (const [index, node] of nodes.entries()) {
    const at = `${pointer}/${index}`;
    if (node.type === 'approve' || node.type === 'handle') {
      found.push({ node, pointer: at });
      return { found, passable: false };
    }
    const children = containerBranches(node);
    for (const child of children)
      found.push({
        node: child.node,
        pointer: `${at}/config/branches/${child.index}/node`,
      });
    if (children.some((child) => child.when === undefined))
      return { found, passable: false };
    if (node.type === 'branch') {
      const branches = node.branches ?? [];
      let passable = branches.length === 0;
      for (const [branchIndex, branch] of branches.entries()) {
        const inner = firstAssigneeNodes(
          branch.nodes,
          `${at}/branches/${branchIndex}/nodes`,
        );
        found.push(...inner.found);
        passable ||= inner.passable;
      }
      if (!passable) return { found, passable: false };
    }
  }
  return { found, passable: true };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

class ProblemList {
  public readonly items: ApprovalProblem[] = [];
  private readonly sources = new Map<string, ParsedJson>();

  public source(file: string, parsed: ParsedJson): void {
    this.sources.set(file, parsed);
  }

  public add(
    level: ApprovalProblem['level'],
    code: ApprovalProblemCode,
    file: string,
    message: string,
    options: {
      readonly check?: number;
      readonly path?: string;
      readonly atKey?: boolean;
      readonly params?: Readonly<Record<string, string | number>>;
    } = {},
  ): void {
    const parsed = this.sources.get(file);
    const position =
      parsed?.ok && options.path !== undefined
        ? options.atKey
          ? parsed.locateKey(options.path)
          : parsed.locate(options.path)
        : undefined;
    this.items.push({
      level,
      code,
      ...(options.check === undefined ? {} : { check: options.check }),
      file,
      ...(position ? { line: position.line, column: position.column } : {}),
      ...(options.path === undefined ? {} : { path: options.path }),
      message,
      ...(options.params ? { params: options.params } : {}),
    });
  }
}

/** Removes the environment values written into flow.json (check 21) and reports each of them. */
function takeEnvValuesOutOfFlow(
  flow: unknown,
  problems: ProblemList,
  lists: readonly import('../../shared/user-scope.js').ApprovalEnvList[],
): unknown {
  if (!isObject(flow)) return flow;
  const copy = structuredClone(flow);
  const misplaced = (
    owner: Record<string, unknown>,
    pointer: string,
    target: string,
    field = 'users',
  ): void => {
    if (!Object.hasOwn(owner, field)) return;
    delete owner[field];
    problems.add(
      'error',
      'ENV_IN_FLOW',
      'flow.json',
      `"${field}" is an environment value: move it to env.json ${target}`,
      {
        check: 21,
        path: `${pointer}/${field}`,
        atKey: true,
        params: { target },
      },
    );
  };
  const start = copy['start'];
  if (isObject(start)) {
    misplaced(start, '/start', 'start.users');
    for (const { owner, name } of lists)
      if (owner === 'start') misplaced(start, '/start', 'start.' + name, name);
    if (Array.isArray(start['initiators']))
      start['initiators'].forEach((item, index) => {
        if (isObject(item))
          misplaced(item, `/start/initiators/${index}`, 'start.users');
      });
  }
  const visit = (nodes: unknown, pointer: string, single = false): void => {
    if (!Array.isArray(nodes)) return;
    nodes.forEach((node, index) => {
      if (!isObject(node)) return;
      const at = single ? pointer : `${pointer}/${index}`;
      const key = typeof node['key'] === 'string' ? node['key'] : '<key>';
      const target = `nodes.${key}.users`;
      for (const { owner, name } of lists)
        if (owner === node['type'])
          misplaced(node, at, `nodes.${key}.${name}`, name);
      if (
        node['type'] === 'approve' ||
        node['type'] === 'handle' ||
        node['type'] === 'cc'
      )
        misplaced(node, at, target);
      if (isObject(node['assignee']))
        misplaced(node['assignee'], `${at}/assignee`, target);
      if (Array.isArray(node['to']))
        node['to'].forEach((item, itemIndex) => {
          if (isObject(item)) misplaced(item, `${at}/to/${itemIndex}`, target);
        });
      for (const child of containerBranches(node))
        visit([child.node], `${at}/config/branches/${child.index}/node`, true);
      if (Array.isArray(node['branches']))
        node['branches'].forEach((branch, branchIndex) => {
          if (isObject(branch))
            visit(branch['nodes'], `${at}/branches/${branchIndex}/nodes`);
        });
    });
  };
  visit(copy['nodes'], '/nodes');
  return copy;
}

/** Parses a JSON file and checks it against its schema; returns the value when both pass. */
function readJson(
  pkg: ApprovalPackage,
  file: string,
  schema: JsonSchema | undefined,
  problems: ProblemList,
  options: {
    readonly required?: boolean;
    readonly code?: ApprovalProblemCode;
    readonly check?: number;
    readonly prepare?: (value: unknown) => unknown;
  } = {},
): { readonly value: unknown } | undefined {
  const text = pkg.files.get(file);
  if (text === undefined) {
    if (options.required)
      problems.add('error', 'FILE_MISSING', file, `${file} is missing`);
    return undefined;
  }
  const parsed = parseJsonSource(text);
  problems.source(file, parsed);
  if (!parsed.ok) {
    problems.items.push({
      level: 'error',
      code: 'JSON_SYNTAX',
      file,
      line: parsed.position.line,
      column: parsed.position.column,
      message: `${file} is not valid JSON: ${parsed.message}`,
    });
    return undefined;
  }
  const value = options.prepare ? options.prepare(parsed.value) : parsed.value;
  if (!schema) return { value };
  const violations = validateAgainstSchema(schema, value);
  for (const violation of violations)
    problems.add(
      'error',
      violation.feature ? 'FEATURE_UNAVAILABLE' : (options.code ?? 'SCHEMA'),
      file,
      violation.message,
      {
        ...(options.check === undefined ? {} : { check: options.check }),
        path: violation.pointer,
        atKey: violation.atKey,
      },
    );
  if (violations.length > 0) return undefined;
  return { value };
}

/**
 * Reserve fixed route segments across editions, even before optional routes are installed (api.md section 1).
 * The documents list can coexist with an approval named "documents" because document IDs are numeric.
 */
export function approvalKeyError(key: string): string | undefined {
  if (!APPROVAL_KEY_PATTERN.test(key))
    return `"${key}" is not a valid approval key: use lowercase letters, digits, "-" and "_", starting with a letter`;
  if (reservedKeys.includes(key))
    return `"${key}" is reserved for an approval route.`;
  return undefined;
}

export function reservedCollections(
  context: ApprovalCheckContext,
): ReadonlySet<string> {
  return new Set(
    context.extensions?.flatMap(({ runtime }) => [
      ...runtime.reservedHookCollections,
    ]),
  );
}

/** Checks one approval package. The problems come in file order, then in the order of the checks. */
export function checkApprovalPackage(
  pkg: ApprovalPackage,
  context: ApprovalCheckContext = {},
  inspectFlow?: (flow: Flow) => void,
): readonly ApprovalProblem[] {
  const problems = new ProblemList();
  const keyError = approvalKeyError(pkg.key);
  if (keyError)
    problems.add('error', 'KEY_INVALID', '.', keyError, {
      params: { key: pkg.key },
    });

  const schemas = definitionSchemas(context);
  const handlers =
    context.extensions?.flatMap(({ runtime }) => runtime.files) ?? [];
  const steps = new Map<string, string>();
  const documents = new Map<string, unknown>();
  for (const file of [...pkg.files.keys()].sort()) {
    if (CORE_FILE.test(file)) continue;
    const handler = handlers.find((entry) => entry.matches(file));
    if (handler) {
      const key = handler.stepKey?.(file);
      if (key) steps.set(file, key);
      if (handler.schema)
        documents.set(
          file,
          readJson(pkg, file, handler.schema, problems)?.value,
        );
      continue;
    }
    // Sidecar documentation and images are not executable package extensions.
    if (/^(?:docs\/.*\.md|[^/]+\.(?:png|jpe?g|gif|svg|webp))$/i.test(file))
      continue;
    problems.items.push({
      level: 'error',
      code: 'FEATURE_UNAVAILABLE',
      file,
      line: 1,
      column: 1,
      path: '',
      message: unavailableMessage(file),
    });
  }

  const approval = readJson(pkg, 'approval.json', approvalSchema, problems, {
    required: true,
  })?.value as ApprovalInfo | undefined;
  const flow = readJson(pkg, 'flow.json', schemas.flow, problems, {
    required: true,
    prepare: (value) =>
      takeEnvValuesOutOfFlow(
        value,
        problems,
        environmentLists(context.extensions),
      ),
  })?.value as Flow | undefined;
  const permissions = readJson(
    pkg,
    'permissions.json',
    permissionsSchema,
    problems,
    { required: true },
  )?.value as FieldPermissions | undefined;

  const rawModel = readJson(pkg, MODEL_FILE, undefined, problems, {
    required: true,
  });
  const documentFields =
    rawModel &&
    checkFieldModel(
      rawModel.value,
      (path, message) =>
        problems.add('error', 'MODEL_INVALID', MODEL_FILE, message, { path }),
      permissions,
      reservedCollections(context),
    );
  const model: ApprovalModel | undefined = documentFields
    ? compileFieldModel({ fields: documentFields })
    : undefined;
  const fields =
    model &&
    new Map(
      Object.entries(model.properties).map(([name, field]) => [
        name,
        modelValueType(field),
      ]),
    );

  if (approval && fields)
    checkApprovalInfo(approval, fields, context, problems);
  const nodes = flow ? [...placedNodes(flow.nodes)] : [];
  if (flow) {
    if (model && fields) {
      function visit(
        field: import('../../shared/definition/model.js').ModelField,
        path: string,
        depth: number,
      ) {
        if (field.items) {
          fields!.set(path, 'list');
          return;
        }
        if (depth < 3)
          for (const [name, child] of Object.entries(field.properties ?? {})) {
            const nested = path + '.' + name;
            fields!.set(nested, modelValueType(child));
            visit(child, nested, depth + 1);
          }
      }
      for (const [name, field] of Object.entries(model.properties))
        visit(field, name, 1);
    }
    checkFlow(flow, nodes, fields, context, problems, model, permissions);
    inspectFlow?.(flow);
  }
  if (permissions)
    checkPermissions(permissions, flow ? nodes : undefined, fields, problems);
  if (flow && approval && permissions && fields) {
    for (const [member, field] of unsafeDocumentReferences(
      approval,
      sharedDocumentFields(flow.nodes, permissions),
      (name) => fields.has(name),
    )) {
      // Unknown references already have a more specific diagnostic.
      if (
        field.startsWith('applicant.')
          ? context.applicantFields &&
            !context.applicantFields.has(field.slice('applicant.'.length))
          : !fields.has(field)
      )
        continue;
      problems.add(
        'error',
        'SCHEMA',
        'approval.json',
        `${member} uses "${field}". Only applicant.nickname and fields visible at start, resubmission and every task can be shared in titles. References require shared form fields.`,
        { path: '/' + member, params: { field } },
      );
    }
  }
  if (flow && steps.size) checkSteps(steps, nodes, problems);
  const locales = checkLocales(pkg, approval, nodes, context, problems);
  const notices = documents.get(NOTIFICATIONS_FILE) as NoticeConfig | undefined;
  checkNotifications(
    notices ?? {},
    nodes,
    [...(fields?.keys() ?? [])],
    permissions,
    locales,
    (file, path, message, params) =>
      problems.add('error', 'SCHEMA', file, message, {
        path,
        params,
      }),
    context.noticeExtensions,
    context.extensions?.find((e) => e.runtime.noticeResolver)?.runtime
      .noticeResolver,
    context.extensions?.find((e) => e.runtime.noticeFields)?.runtime
      .noticeFields,
    context.extensions?.flatMap((e) => e.runtime.notices),
  );
  checkEnvironments(pkg, flow, nodes, context, problems, schemas.env);
  if (pkg.files.has('rules.ts'))
    problems.add(
      'error',
      'RULES_REMOVED',
      'rules.ts',
      'rules.ts is no longer supported: approvals do not run it. Remove it; its checks and computations move to hooks/<moment>.ts',
    );
  return problems.items;
}

function numberingMessage({
  reason,
  position,
  token,
}: NumberingProblem): string {
  const at = `"${token}" at position ${position} of numbering`;
  switch (reason) {
    case 'sequenceMissing':
      return 'numbering has no sequence; add one, such as {{0000}}';
    case 'sequenceMultiple':
      return `${at} is a second sequence; keep exactly one`;
    case 'yearMissing':
      return `${at} needs a year; add YYYY or YY`;
    case 'monthMissing':
      return `${at} has a day without a month; add MM`;
    case 'yearMonthMissing':
      return `${at} has a day without a year and a month; add YYYY or YY, and MM`;
    case 'placeholder':
      return `${at} is not supported; use a sequence such as {{0000}}, or a date made of YYYY, YY, MM and DD, such as {{YYYY-MM}}`;
    case 'tooLong':
      return `numbering is longer than ${MAX_NUMBERING_LENGTH} characters`;
  }
}

function checkApprovalInfo(
  approval: ApprovalInfo,
  fields: ModelFieldTypes,
  context: ApprovalCheckContext,
  problems: ProblemList,
): void {
  const templates = {
    title: approval.title,
    refKey: approval.refKey,
    ...Object.fromEntries(
      Object.entries(approval.localizedTitles ?? {}).map(
        ([locale, template]) => [`localizedTitles/${locale}`, template],
      ),
    ),
  };
  for (const [member, template] of Object.entries(templates)) {
    for (const match of (template ?? '').matchAll(TEMPLATE_PLACEHOLDER)) {
      const reference = match[1];
      const applicant =
        member !== 'refKey' && reference.startsWith('applicant.');
      const known = applicant
        ? (context.applicantFields?.has(reference.slice('applicant.'.length)) ??
          true)
        : fields.has(reference) ||
          (member !== 'refKey' &&
            isDocumentNo(reference, approval, (name) => fields.has(name)));
      if (!known)
        problems.add(
          'error',
          'FIELD_UNKNOWN',
          'approval.json',
          `${member} uses "${reference}", which is not a declared field`,
          { path: `/${member}`, params: { field: reference } },
        );
    }
  }
  const numbering =
    approval.numbering === undefined
      ? undefined
      : parseNumbering(approval.numbering).problem;
  if (numbering)
    problems.add(
      'error',
      'NUMBERING_INVALID',
      'approval.json',
      numberingMessage(numbering),
      { path: '/numbering', params: { ...numbering } },
    );
  if ((approval.summary?.length ?? 0) > MAX_SUMMARY_FIELDS)
    problems.add(
      'warning',
      'SUMMARY_TOO_MANY',
      'approval.json',
      `The summary lists ${approval.summary!.length} fields; a document card shows at most ${MAX_SUMMARY_FIELDS}`,
      {
        path: '/summary',
        params: { count: approval.summary!.length, max: MAX_SUMMARY_FIELDS },
      },
    );
  approval.summary?.forEach((field, index) => {
    if (!fields.has(field))
      problems.add(
        'error',
        'FIELD_UNKNOWN',
        'approval.json',
        `The summary lists "${field}", which is not among the form fields`,
        {
          path: `/summary/${index}`,
          params: { field },
        },
      );
  });
}

const FLOW_FILE = 'flow.json';

function checkFlow(
  flow: Flow,
  nodes: readonly LocatedNode[],
  fields: ModelFieldTypes | undefined,
  context: ApprovalCheckContext,
  problems: ProblemList,
  model?: ApprovalModel,
  permissions?: FieldPermissions,
): void {
  // 1, 2: keys are unique across the tree and are not reserved.
  const seen = new Map<string, string>();
  for (const located of nodes) {
    checkActionExtensions(located, context, problems);
    checkNodeKey(located, seen, problems);
  }
  checkBranches(flow.nodes, '/nodes', new Map(), fields, context, problems);
  checkHasAssigneeNode(nodes, context, problems);
  // 9: selection parameters, application dependencies and role references.
  const stored = context.storedEnv && modernEnv(context.storedEnv, flow);
  for (const selection of selections(flow, context.extensions)) {
    // Nobody reads the defaults this environment replaces, so whom they name does not matter.
    const replaced = isReplaced(selection, stored);
    if (!replaced)
      checkUserRelation(selection, flow, context, problems, model, permissions);
    checkSelection(
      selection,
      context,
      problems,
      { file: FLOW_FILE, code: 'SCHEMA' },
      !replaced && !(selection.key === 'start' && flow.start?.allUsers),
    );
    checkPortable(selection, flow, problems);
  }
  for (const { runtime } of context.extensions ?? [])
    for (const check of runtime.flowChecks)
      for (const issue of check(flow, context))
        problems.add(issue.level, issue.code, FLOW_FILE, issue.message, issue);
  checkFirstReturns(flow, problems);
  checkDecisions(flow, nodes, context, problems);
}

/** The actions that installed extensions add to a task: each must exist and suit the node's type. */
function checkActionExtensions(
  { node, pointer }: LocatedNode,
  context: ApprovalCheckContext,
  problems: ProblemList,
): void {
  if (
    !context.actionExtensions ||
    (node.type !== 'approve' && node.type !== 'handle')
  )
    return;
  for (const key of Object.keys(node.actions?.extensions ?? {})) {
    const action = context.actionExtensions.find((a) => a.key === key);
    if (action?.nodes.includes(node.type)) continue;
    problems.add(
      'error',
      action ? 'SCHEMA' : 'FEATURE_UNAVAILABLE',
      FLOW_FILE,
      action ? 'Incompatible approval action: ' + key : unavailableMessage(key),
      { path: pointer + '/actions/extensions/' + key },
    );
  }
}

/** `seen` collects the keys met so far with where each was. */
function checkNodeKey(
  { node, pointer }: LocatedNode,
  seen: Map<string, string>,
  problems: ProblemList,
): void {
  const first = seen.get(node.key);
  if (first !== undefined)
    problems.add(
      'error',
      'NODE_KEY_DUPLICATE',
      FLOW_FILE,
      `Node key "${node.key}" is already used at ${first}`,
      {
        check: 1,
        path: `${pointer}/key`,
        params: { key: node.key, first },
      },
    );
  else seen.set(node.key, pointer);
  if ((RESERVED_NODE_KEYS as readonly string[]).includes(node.key))
    problems.add(
      'error',
      'NODE_KEY_RESERVED',
      FLOW_FILE,
      `Node key "${node.key}" is reserved`,
      {
        check: 2,
        path: `${pointer}/key`,
        params: { key: node.key },
      },
    );
}

/**
 * Checks each branch against the nodes whose results it can read. A branch choice is available inside its selected arm
 * and after the join. Results produced inside one arm are only guaranteed within that arm.
 */
function checkBranches(
  sequence: readonly FlowNode[],
  path: string,
  incoming: ReadonlyMap<string, FlowNode>,
  fields: ModelFieldTypes | undefined,
  context: ApprovalCheckContext,
  problems: ProblemList,
): void {
  const available = new Map(incoming);
  sequence.forEach((node, index) => {
    if (node.type === 'cc') return;
    const pointer = `${path}/${index}`;
    if (node.type === 'branch')
      checkBranch(node, pointer, fields, context, problems, available);
    else {
      const children = containerBranches(node);
      checkConditions(
        children,
        pointer + '/config',
        fields,
        context,
        problems,
        available,
      );
      for (const child of children) available.set(child.node.key, child.node);
    }
    available.set(node.key, node);
    if (node.type === 'branch')
      node.branches?.forEach((arm, i) =>
        checkBranches(
          arm.nodes,
          `${pointer}/branches/${i}/nodes`,
          available,
          fields,
          context,
          problems,
        ),
      );
  });
}

/** 6: at least one approval, handling or plugin step. */
function checkHasAssigneeNode(
  nodes: readonly LocatedNode[],
  context: ApprovalCheckContext,
  problems: ProblemList,
): void {
  if (
    nodes.some(
      ({ node }) =>
        node.type === 'approve' ||
        node.type === 'handle' ||
        context.extensions?.some((e) => e.runtime.nodeTypes.has(node.type)),
    )
  )
    return;
  problems.add(
    'error',
    'NO_ASSIGNEE_NODE',
    FLOW_FILE,
    'The flow needs at least one approve, handle or registered plugin node',
    {
      check: 6,
      path: '/nodes',
    },
  );
}

/** 31, 32: a selection of the people a field of the form names. */
function checkUserRelation(
  { condition, path, position }: ApprovalSelection,
  flow: Flow,
  context: ApprovalCheckContext,
  problems: ProblemList,
  model: ApprovalModel | undefined,
  permissions: FieldPermissions | undefined,
): void {
  const { type, params } = flowCondition(condition);
  const relation = context.extensions?.some(({ runtime }) =>
    runtime.userRelationScopes.has(type),
  );
  if (!relation || !isObject(params) || typeof params.field !== 'string')
    return;
  const name = params.field;
  const field = model?.properties[name]?.source;
  if (field?.target !== 'users') return;
  const location = {
    path: path + '/params/field',
    params: { field: name },
  };
  if (
    position === 'assignee' &&
    flow.settings?.onEmpty === 'fail' &&
    permissions &&
    permissions.fields[name]?.start !== 'req'
  )
    problems.add(
      'warning',
      'OPTIONAL_ASSIGNEE_FIELD',
      FLOW_FILE,
      `"${name}" is optional at submission. The step will fail if no one is assigned.`,
      { ...location, check: 31 },
    );
  if (!field.filter)
    problems.add(
      'warning',
      'UNRESTRICTED_USER_FIELD',
      FLOW_FILE,
      `"${name}" has no candidate filter. All active users are eligible.`,
      { ...location, check: 32 },
    );
}

/** The schema of a selection's parameters; undefined when nothing here knows the type. */
function selectionSchema(
  type: string,
  resolver: AssigneeResolver | undefined,
  context: ApprovalCheckContext,
): z.ZodType | undefined {
  if (resolver?.params) return resolver.params;
  if (isEnvPlaceholder(type)) return z.undefined();
  // With the application's types at hand, the users plugin checks their parameters.
  if (context.userScopes) return undefined;
  return { role: offlineRoleParams, users: offlineUserParams }[type];
}

/** One selection's type, position and parameters; the first thing wrong with it ends its checks. */
function checkSelection(
  { condition, path, position, key }: ApprovalSelection,
  context: ApprovalCheckContext,
  problems: ProblemList,
  source: { readonly file: string; readonly code: 'SCHEMA' | 'ENV_SCHEMA' },
  inEffect = true,
): void {
  const { type, params } = flowCondition(condition);
  const refuse = (message: string, at: string) =>
    problems.add('error', source.code, source.file, message, { path: at });
  // Older flows listed the applicant among a step's people. An environment always holds a list, so it is no sign there.
  if (
    (source.code === 'SCHEMA' &&
      type === 'applicant' &&
      position === 'assignee' &&
      /\/assignee\/\d+$/.test(path)) ||
    type === 'subjectId'
  )
    return refuse('Replace or remove the legacy applicant condition.', path);
  const resolver =
    context.extensions
      ?.map((ext) => ext.runtime.assignees.get(type))
      .find(Boolean) ?? (type === applicant.key ? applicant : undefined);
  const positions =
    type === LEGACY_ENV_SCOPE
      ? ['initiator', 'assignee']
      : resolver && (resolver.positions ?? ['assignee']);
  if (positions && !positions.includes(position))
    return refuse(
      'Invalid ' + position + ' type "' + type + '".',
      path + '/type',
    );
  // The environment types take no parameters, which an empty object says as well.
  const omitted =
    isEnvPlaceholder(type) && isObject(params) && !Object.keys(params).length;
  const result = selectionSchema(type, resolver, context)?.safeParse(
    omitted ? undefined : params,
  );
  if (result && !result.success) {
    const issue = result.error.issues[0];
    const field = ['params', ...issue.path.map(String)];
    return refuse(
      field.join('.') + ': ' + issue.message,
      path + '/' + field.map(pointerSegment).join('/'),
    );
  }
  const unavailable = resolver?.unavailable?.(context);
  if (unavailable)
    problems.add('error', unavailable.code, source.file, unavailable.message, {
      path,
      params: { key },
    });
  if (type === 'role' && inEffect)
    checkRoles(params, path, context, problems, source.file);
}

/** People and departments named by id exist only in the environment they were written for. */
function checkPortable(
  { condition, path, key, field }: ApprovalSelection,
  flow: Flow,
  problems: ProblemList,
): void {
  const { type } = condition;
  if (!field || (key === 'start' && flow.start?.allUsers)) return;
  const params = isObject(condition.params) ? condition.params : {};
  const departments = params['departmentIds'];
  if (
    type !== 'users' &&
    !(
      (type === 'department.members' || type === 'department.leaders') &&
      Array.isArray(departments) &&
      departments.length
    )
  )
    return;
  problems.add(
    'warning',
    'PEOPLE_NOT_PORTABLE',
    FLOW_FILE,
    `"${type}" names ids of one environment. Use {"type":"env"} here and set the people in each environment`,
    { path, params: { node: key, type } },
  );
}

/** The roles of the application a role condition names that do not exist, with their positions in its list. */
export function unknownRoles(
  params: unknown,
  context: ApprovalCheckContext,
): readonly (readonly [index: number, name: string])[] {
  const { roles } = context;
  const parsed = offlineRoleParams.safeParse(params);
  if (!roles || !parsed.success || parsed.data.scope !== 'app') return [];
  return [...parsed.data.roles.entries()].filter(
    ([, name]) => !roles.has(name),
  );
}

/** The application's roles a selection names must exist. */
function checkRoles(
  params: unknown,
  path: string,
  context: ApprovalCheckContext,
  problems: ProblemList,
  file: string,
): void {
  for (const [index, name] of unknownRoles(params, context))
    problems.add(
      'warning',
      'ROLE_UNKNOWN',
      file,
      `The application has no role "${name}"`,
      {
        check: 9,
        path: `${path}/params/roles/${index}`,
        params: { role: name },
      },
    );
}

/** 10: the first assignee node has nothing before it to return to. */
function checkFirstReturns(flow: Flow, problems: ProblemList): void {
  for (const { node, pointer } of firstAssigneeNodes(flow.nodes, '/nodes')
    .found) {
    if (node.type !== 'approve' && node.type !== 'handle') continue;
    const targets = node.actions?.return;
    if (
      Array.isArray(targets) &&
      targets.some((target) => target === 'previous' || target === 'visited')
    )
      problems.add(
        'warning',
        'RETURN_NO_TARGET',
        FLOW_FILE,
        `"${node.key}" can be the first node with assignees: there is no earlier node to return to, so a return goes to the applicant`,
        {
          check: 10,
          path: `${pointer}/actions/return`,
          params: { key: node.key },
        },
      );
  }
}

/** 11: what the installed decisions find in the approval nodes. */
function checkDecisions(
  flow: Flow,
  nodes: readonly LocatedNode[],
  context: ApprovalCheckContext,
  problems: ProblemList,
): void {
  for (const { runtime } of context.extensions ?? [])
    for (const decision of runtime.decisions.values()) {
      if (!decision.check) continue;
      for (const { node, pointer } of nodes) {
        if (node.type !== 'approve') continue;
        const warning = decision.check(flow.settings, node);
        if (warning)
          problems.add('warning', warning.code, FLOW_FILE, warning.message, {
            check: 11,
            path: pointer + '/' + pointerSegment(warning.field),
            params: { key: node.key },
          });
      }
    }
}

function checkBranch(
  node: BranchNode,
  pointer: string,
  fields: ModelFieldTypes | undefined,
  context: ApprovalCheckContext,
  problems: ProblemList,
  availableSteps: ReadonlyMap<string, FlowNode>,
): void {
  const file = 'flow.json';
  if (!node.branches?.length) return;
  // 3: exactly one else, last; branch keys unique within the branch node.
  const elses = node.branches.flatMap((branch, index) =>
    branch.else ? [index] : [],
  );
  if (elses.length === 0)
    problems.add(
      'error',
      'BRANCH_ELSE_MISSING',
      file,
      `The branch node "${node.key}" needs an else branch`,
      {
        check: 3,
        path: `${pointer}/branches`,
        params: { key: node.key },
      },
    );
  for (const index of elses.slice(1))
    problems.add(
      'error',
      'BRANCH_ELSE_MULTIPLE',
      file,
      `The branch node "${node.key}" has more than one else branch`,
      {
        check: 3,
        path: `${pointer}/branches/${index}`,
        params: { key: node.key },
      },
    );
  if (elses.length > 0 && elses[0] !== node.branches.length - 1)
    problems.add(
      'error',
      'BRANCH_ELSE_NOT_LAST',
      file,
      `The else branch of "${node.key}" must be the last one`,
      {
        check: 3,
        path: `${pointer}/branches/${elses[0]}`,
        params: { key: node.key },
      },
    );
  if (!node.name?.trim())
    problems.add(
      'warning',
      'BRANCH_NAME_MISSING',
      file,
      `The branch node "${node.key}" has no name; documents show only a generic label for it`,
      { path: `${pointer}/name`, params: { key: node.key } },
    );
  node.branches.forEach((branch, index) => {
    if (!branch.else && !branch.name?.trim())
      problems.add(
        'warning',
        'BRANCH_NAME_MISSING',
        file,
        `The branch "${branch.key}" of "${node.key}" has no name; documents show only a generic label for it`,
        {
          path: `${pointer}/branches/${index}/name`,
          params: { key: node.key, branch: branch.key },
        },
      );
  });
  const keys = new Set<string>();
  node.branches.forEach((branch, index) => {
    if (keys.has(branch.key))
      problems.add(
        'error',
        'BRANCH_KEY_DUPLICATE',
        file,
        `Branch key "${branch.key}" is used twice in "${node.key}"`,
        {
          check: 3,
          path: `${pointer}/branches/${index}/key`,
          params: { key: branch.key, node: node.key },
        },
      );
    keys.add(branch.key);
  });

  checkConditions(
    node.branches,
    pointer,
    fields,
    context,
    problems,
    availableSteps,
  );
}
function checkConditions(
  branches: readonly { when?: string }[],
  pointer: string,
  fields: ModelFieldTypes | undefined,
  context: ApprovalCheckContext,
  problems: ProblemList,
  availableSteps: ReadonlyMap<string, FlowNode>,
): void {
  const file = 'flow.json';
  // 4: each condition parses, and its fields exist with fitting types.
  branches.forEach((branch, index) => {
    if (branch.when === undefined) return;
    const path = `${pointer}/branches/${index}/when`;
    let tree;
    try {
      tree = parseExpression(branch.when);
    } catch (error) {
      if (!(error instanceof ExpressionSyntaxError)) throw error;
      problems.add(
        'error',
        'WHEN_SYNTAX',
        file,
        `The condition "${branch.when}" does not parse: ${error.message} at character ${error.at + 1}`,
        {
          check: 4,
          path,
          params: { at: error.at + 1 },
        },
      );
      return;
    }
    if (!fields) return;
    for (const problem of checkExpressionTypes(tree, (reference) => {
      const applicantType = context.applicantFields?.get(reference.name);
      const valueType =
        reference.scope === 'steps'
          ? stepValueType(reference, availableSteps, context)
          : reference.scope === 'values'
            ? fields.get(reference.name)
            : applicantType === undefined
              ? context.applicantFields
                ? undefined
                : 'unknown'
              : valueTypeOf(applicantType);
      if (valueType === 'relation')
        problems.add(
          'error',
          'WHEN_TYPE',
          file,
          `The condition uses "${reference.name}", a relation: conditions compare plain fields only`,
          {
            check: 4,
            path,
            params: { field: reference.name, at: reference.at + 1 },
          },
        );
      return valueType === 'relation' ? 'unknown' : valueType;
    }))
      problems.add(
        'error',
        problem.kind === 'unknownField' ? 'WHEN_FIELD_UNKNOWN' : 'WHEN_TYPE',
        file,
        `${problem.message} (character ${problem.at + 1} of the condition)`,
        {
          check: 4,
          path,
          params: { at: problem.at + 1 },
        },
      );
  });
}

/** What a condition reads from an earlier step: its outcome, or a result its type declares. */
function stepValueType(
  reference: Extract<FieldReference, { scope: 'steps' }>,
  availableSteps: ReadonlyMap<string, FlowNode>,
  context: ApprovalCheckContext,
): ValueType | 'relation' | undefined {
  const step = availableSteps.get(reference.step);
  if (!step) return undefined;
  if (reference.name === 'outcome') return 'string';
  if (!reference.name.startsWith('values.') || !('config' in step))
    return undefined;
  const name = reference.name.slice('values.'.length);
  const resolved = context.resultFields?.get(step.key);
  if (resolved)
    return Object.hasOwn(resolved, name) ? resolved[name] : undefined;
  for (const { runtime } of context.extensions ?? []) {
    const declared = runtime.nodeTypes
      .get(step.type)
      ?.resultFields?.(step.config);
    if (declared && Object.hasOwn(declared, name)) return declared[name];
  }
  return undefined;
}

function checkPermissions(
  permissions: FieldPermissions,
  nodes: readonly LocatedNode[] | undefined,
  fields: ModelFieldTypes | undefined,
  problems: ProblemList,
): void {
  const file = 'permissions.json';
  for (const [field, row] of Object.entries(permissions.fields)) {
    const path = `/fields/${pointerSegment(field)}`;
    if (fields && !fields.has(field))
      problems.add(
        'error',
        'FIELD_UNKNOWN',
        file,
        `There is no form field "${field}"`,
        {
          check: 7,
          path,
          atKey: true,
          params: { field },
        },
      );
    if (!nodes) continue;
    for (const [column, access] of Object.entries(row)) {
      const cellPath = `${path}/${pointerSegment(column)}`;
      if ((SYSTEM_COLUMNS as readonly string[]).includes(column)) continue;
      const located = nodes.find(({ node }) => node.key === column);
      const type = located ? nodeType(located.node.type) : undefined;
      if (!type?.hasColumn)
        problems.add(
          'error',
          'PERMISSIONS_COLUMN_UNKNOWN',
          file,
          `Column "${column}" is not start, resubmit or an approve, handle or cc node`,
          {
            check: 7,
            path: cellPath,
            atKey: true,
            params: { column },
          },
        );
      else if (!type.hasAssignees && (access === 'edit' || access === 'req'))
        problems.add(
          'error',
          'PERMISSIONS_CC_WRITABLE',
          file,
          `The cc node "${column}" can only hide or read a field`,
          {
            check: 7,
            path: cellPath,
            params: { column, field },
          },
        );
    }
  }
  if (!nodes) return;
  const columns = new Set(
    Object.values(permissions.fields).flatMap((row) => Object.keys(row)),
  );
  for (const { node } of nodes)
    if (
      (node.type === 'approve' || node.type === 'handle') &&
      !columns.has(node.key)
    )
      problems.add(
        'error',
        'PERMISSIONS_COLUMN_MISSING',
        file,
        `No field has a column for the ${node.type} node "${node.key}"; write "hide" for a field it should not see`,
        {
          check: 7,
          path: '/fields',
          params: { key: node.key },
        },
      );
}

function checkSteps(
  steps: ReadonlyMap<string, string>,
  nodes: readonly LocatedNode[],
  problems: ProblemList,
): void {
  const keys = new Set<string>([
    ...SYSTEM_COLUMNS,
    ...nodes
      .filter(({ node }) => nodeType(node.type)?.hasColumn)
      .map(({ node }) => node.key),
  ]);
  for (const [file, key] of steps) {
    if (!keys.has(key))
      problems.add(
        'error',
        'STEP_UNKNOWN',
        file,
        `${file} is not start, resubmit or an approve, handle or cc node`,
        {
          check: 7,
          params: { key },
        },
      );
  }
}

function checkLocales(
  pkg: ApprovalPackage,
  approval: ApprovalInfo | undefined,
  nodes: readonly LocatedNode[],
  context: ApprovalCheckContext,
  problems: ProblemList,
): Map<string, Record<string, string>> {
  const locales = new Map<string, Record<string, string>>();
  for (const [file, text] of pkg.files) {
    const match = /^locales\/([^/]+)\.json$/.exec(file);
    if (!match) continue;
    const parsed = parseJsonSource(text);
    problems.source(file, parsed);
    if (!parsed.ok) {
      problems.items.push({
        level: 'error',
        code: 'JSON_SYNTAX',
        file,
        line: parsed.position.line,
        column: parsed.position.column,
        message: `${file} is not valid JSON: ${parsed.message}`,
      });
      continue;
    }
    const invalid = (value: unknown, pointer: string): string | undefined => {
      if (typeof value === 'string') return undefined;
      if (!isObject(value)) return pointer;
      for (const [key, child] of Object.entries(value)) {
        const found = invalid(child, `${pointer}/${pointerSegment(key)}`);
        if (found !== undefined) return found;
      }
      return undefined;
    };
    const at = invalid(parsed.value, '');
    if (at !== undefined || !isObject(parsed.value)) {
      problems.add(
        'error',
        'LOCALE_INVALID',
        file,
        `${file} must be an object whose values are texts or objects of texts`,
        {
          path: at ?? '',
        },
      );
      continue;
    }
    locales.set(match[1], flattenMessages(parsed.value));
  }

  // 8: every locale key a name uses exists in the default language.
  const locale = context.defaultLocale ?? 'en-US';
  const localeFile = `locales/${locale}.json`;
  const messages = locales.get(locale);
  const names: {
    readonly file: string;
    readonly path: string;
    readonly name: string | undefined;
  }[] = [
    { file: 'approval.json', path: '/name', name: approval?.name },
    { file: 'approval.json', path: '/category', name: approval?.category },
    ...nodes.flatMap(({ node, pointer }) => [
      { file: 'flow.json', path: `${pointer}/name`, name: node.name },
      ...(node.type === 'branch'
        ? (node.branches ?? []).map((branch, index) => ({
            file: 'flow.json',
            path: `${pointer}/branches/${index}/name`,
            name: branch.name,
          }))
        : []),
    ]),
  ];
  for (const { file, path, name } of names) {
    if (
      name === undefined ||
      !LOCALE_KEY.test(name) ||
      typeof messages?.[name] === 'string'
    )
      continue;
    problems.add(
      'error',
      'LOCALE_KEY_MISSING',
      file,
      `The locale key "${name}" is not in ${localeFile}`,
      {
        check: 8,
        path,
        params: { key: name, locale },
      },
    );
  }
  return locales;
}

/** What the checks of the environment files share. */
interface EnvironmentCheck {
  readonly flow: Flow;
  readonly nodes: readonly LocatedNode[];
  readonly nodeByKey: ReadonlyMap<string, FlowNode>;
  readonly envLists: EnvLists;
  readonly problems: ProblemList;
}

function checkEnvironments(
  pkg: ApprovalPackage,
  flow: Flow | undefined,
  nodes: readonly LocatedNode[],
  context: ApprovalCheckContext,
  problems: ProblemList,
  envSchema: JsonSchema,
): void {
  const current =
    context.envFile === undefined ? 'env.json' : `env.${context.envFile}.json`;
  const files = [...pkg.files.keys()]
    .filter((file) => ENV_FILE.test(file))
    .sort();
  const values = new Map<string, StoredEnv>();
  const envLists = environmentLists(context.extensions);
  for (const file of files) {
    // 22: the file matches env.schema.json.
    const read = readJson(pkg, file, envSchema, problems, {
      code: 'ENV_SCHEMA',
      check: 22,
    });
    if (read) values.set(file, read.value as FlowEnv);
  }
  if (!flow) return;
  const nodeByKey = new Map(nodes.map(({ node }) => [node.key, node]));
  const check: EnvironmentCheck = {
    flow,
    nodes,
    nodeByKey,
    envLists,
    problems,
  };
  if (context.storedEnv) values.set('env.json', context.storedEnv);
  for (const [file, stored] of values) {
    checkUnusedScopes(check, file, stored);
    const env = modernEnv(stored, flow);
    values.set(file, env);
    checkUnusedStart(check, file, env);
    checkEnvNodes(check, file, env, context.storedEnv !== undefined);
    checkOverrides(check, file, env, context);
  }
  if (context.storedEnv) return;

  // 23: what this environment's file lacks. Importing keeps the current version's values, so this only warns.
  const env = values.get(current);
  if (!env && pkg.files.has(current)) return;
  checkMissing(check, current, env);
}

/** The structure checks of the conditions `env` puts in place of the defaults: their types, positions and parameters. */
export function checkEnvPeople(
  flow: Flow,
  env: StoredEnv,
  context: ApprovalCheckContext,
): readonly ApprovalProblem[] {
  const problems = new ProblemList();
  checkOverrides({ flow, problems }, 'env.json', env, context);
  return problems.items;
}

/** 22: the conditions that replace the defaults follow the rules of flow.json at the same position, without env. */
function checkOverrides(
  { flow, problems }: Pick<EnvironmentCheck, 'flow' | 'problems'>,
  file: string,
  env: StoredEnv,
  context: ApprovalCheckContext,
): void {
  const known = new Set([
    ...(context.userScopes?.list().map((type) => type.key) ?? [
      'role',
      'users',
    ]),
    ...(context.extensions ?? []).flatMap(({ runtime }) => [
      ...runtime.assignees.keys(),
    ]),
    applicant.key,
  ]);
  for (const selection of envSelections(flow, env)) {
    const { type } = selection.condition;
    if (isEnvPlaceholder(type) || !known.has(type))
      problems.add(
        'error',
        'ENV_SCHEMA',
        file,
        isEnvPlaceholder(type)
          ? `"${type}" is only a placeholder in flow.json. Name the people themselves here`
          : `No installed plugin provides the condition type "${type}"`,
        {
          check: 22,
          path: selection.path + '/type',
          params: { node: selection.key, field: selection.field! },
        },
      );
    else
      // The users plugin reports roles that do not exist here, with everything else a condition names.
      checkSelection(
        selection,
        context,
        problems,
        { file, code: 'ENV_SCHEMA' },
        false,
      );
  }
}

/** 24: a value nothing uses. */
function addUnused(
  problems: ProblemList,
  file: string,
  message: string,
  path: string,
  params: Readonly<Record<string, string>>,
): void {
  problems.add('warning', 'ENV_UNUSED', file, message, {
    check: 24,
    path,
    atKey: true,
    params,
  });
}

function checkUnusedScopes(
  { flow, nodeByKey, problems }: EnvironmentCheck,
  file: string,
  env: StoredEnv,
): void {
  for (const [key, scope] of Object.entries(env.scopes ?? {})) {
    const referenced = defaultPeople(
      key === 'start' ? flow.start : nodeByKey.get(key),
    ).some((entry) => entry.type === LEGACY_ENV_SCOPE);
    if (!referenced && scope?.length)
      addUnused(
        problems,
        file,
        `scopes.${key} is unused. Remove it from the file or clear it with "scopes": { "${key}": [] }.`,
        `/scopes/${pointerSegment(key)}`,
        { node: key, field: 'scope' },
      );
  }
}

/** 24: whether a value has no effect, and what to say about it. */
function unusedReason(
  owner: 'start' | FlowNode,
  field: string,
  fields: EnvFields,
  { flow, envLists }: EnvironmentCheck,
): string | undefined {
  if (!fields[field]?.length) return undefined;
  const type = owner === 'start' ? 'start' : owner.type;
  const at = owner === 'start' ? 'start' : `nodes.${owner.key}`;
  const clear =
    owner === 'start'
      ? `"start": { "${field}": [] }`
      : `"nodes": { "${owner.key}": { "${field}": [] } }`;
  const people = peopleField(type);
  if (field === people) return undefined;
  if (field === 'users' && envOverride(fields, type))
    return `${at}.users has no effect while ${at}.${people} is set. Remove it or clear it with ${clear}.`;
  const declaration = listFields(envLists, type).find(
    (candidate) => candidate.name === field,
  );
  const config = listConfig(
    flow,
    owner === 'start' ? flow.start : owner,
    field,
  );
  return declaration && envApplies(declaration.env, config)
    ? undefined
    : `Remove unused ${at}.${field} or clear it with ${clear}.`;
}

function checkUnusedStart(
  check: EnvironmentCheck,
  file: string,
  env: StoredEnv,
): void {
  const declared = listFields(check.envLists, 'start');
  for (const field of Object.keys(env.start ?? {})) {
    // The schema refuses fields nobody declares.
    if (!declared.some((candidate) => candidate.name === field)) continue;
    const reason = unusedReason('start', field, env.start!, check);
    if (reason)
      addUnused(
        check.problems,
        file,
        reason,
        `/start/${pointerSegment(field)}`,
        { node: 'start', field },
      );
  }
}

/** 22, 24: the values under `nodes`: of nodes that exist, declared by their type, and used. */
function checkEnvNodes(
  check: EnvironmentCheck,
  file: string,
  env: StoredEnv,
  stored: boolean,
): void {
  const { nodeByKey, envLists, problems } = check;
  for (const [key, nodeEnv] of Object.entries(env.nodes ?? {})) {
    const path = `/nodes/${pointerSegment(key)}`;
    const node = nodeByKey.get(key);
    if (!node) {
      addUnused(
        problems,
        file,
        `There is no node "${key}". Remove nodes.${key} from the environment file.`,
        path,
        { node: key },
      );
      continue;
    }
    for (const field of Object.keys(nodeEnv)) {
      const declared =
        field === peopleField(node.type) ||
        listFields(envLists, node.type).some(
          (candidate) => candidate.name === field,
        );
      if (!declared && !stored) {
        problems.add(
          'error',
          'ENV_FIELD_UNDECLARED',
          file,
          `A ${node.type} node has no environment value "${field}"`,
          {
            check: 22,
            path: `${path}/${pointerSegment(field)}`,
            atKey: true,
            params: { node: key, field },
          },
        );
        continue;
      }
      const reason = unusedReason(node, field, nodeEnv, check);
      if (reason)
        addUnused(problems, file, reason, `${path}/${pointerSegment(field)}`, {
          node: key,
          field,
        });
    }
  }
}

/** 23: the values the definition needs and the environment's file lacks. */
function checkMissing(
  { flow, envLists, problems }: EnvironmentCheck,
  file: string,
  env: StoredEnv | undefined,
): void {
  for (const { node, field } of missingEnv(flow, env ?? {}, envLists)) {
    const owner = node === 'start' ? 'start' : `nodes.${node}`;
    const nodePath = env?.nodes?.[node]
      ? `/nodes/${pointerSegment(node)}`
      : '/nodes';
    problems.add(
      'warning',
      'ENV_MISSING',
      file,
      field !== 'users'
        ? `${owner}.${field} is empty`
        : node === 'start'
          ? `${owner}.users is empty: start.initiators includes users`
          : `${owner}.users is empty: the node is assigned to specific people`,
      {
        check: 23,
        ...(env ? { path: node === 'start' ? '/start' : nodePath } : {}),
        params: { node, field },
      },
    );
  }
}
