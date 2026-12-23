import {
  modelFieldAt,
  parseDocumentModel,
} from '../../shared/definition/model.js';
import type { ApprovalCheckContext } from './check.js';
import type { UsesScope } from '../../shared/user-scope.js';
import { pointerSegment } from './json-source.js';
import { canonical } from '../../shared/definition/canonical.js';
import {
  UserScopeError,
  type UserScopeCondition,
} from '@nocobase/app-plugin-users/server/tokens';
import type { ApprovalProblem } from '../../shared/definition/problems.js';
/**
 * Environment values on a version (`docs/approval/spec/env.md` sections 2 and 5): files name people by username, a
 * version stores user ids. Also the two hashes that tell versions apart: the content hash of the package without its
 * environment files, and the hash of the stored values.
 */
import { createHash } from 'node:crypto';

import {
  envApplies,
  envFields,
  envRequired,
  nodeType,
  START_CONFIG_SCHEMA,
} from '../../shared/definition/node-types.js';
import type { Flow, FlowNode } from '../../shared/definition/types.js';
import type { StoredLists, StoredEnv } from '../compiler/model.js';

/** `env.json` and `env.<name>.json`: never part of a version's files or content hash. */
export const ENV_FILE: RegExp = /^env(?:\.[a-z0-9][a-z0-9_-]{0,63})?\.json$/;

/** The files a version stores: the package without its environment files. */
export function versionFiles(
  files: ReadonlyMap<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    [...files]
      .filter(([path]) => !ENV_FILE.test(path))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/** The test cases and fixtures of a package (agent-and-dev.md section 2.1): kept with it, but not part of its definition. */
export const TEST_FILE: RegExp = /^tests\//;

/**
 * The hash that tells definitions apart: the content hash without `tests/`, so changing only the test cases makes no
 * new version, and importing them alone is skipped.
 */
export function definitionHash(
  files: Readonly<Record<string, string>>,
): string {
  return contentHash(
    Object.fromEntries(
      Object.entries(files).filter(([path]) => !TEST_FILE.test(path)),
    ),
  );
}

/** SHA-256 over the files in path order, each as `path\0content\0`. */
export function contentHash(files: Readonly<Record<string, string>>): string {
  const hash = createHash('sha256');
  for (const path of Object.keys(files).sort()) {
    hash.update(path);
    hash.update('\0');
    hash.update(files[path] ?? '');
    hash.update('\0');
  }
  return hash.digest('hex');
}

/** SHA-256 of the stored values, independent of key order; the order of people counts (`seq`). */
export function envHash(env: StoredEnv): string {
  return createHash('sha256')
    .update(JSON.stringify(canonical(env)))
    .digest('hex');
}

/** A username in an environment file that names nobody here. */
export interface UnknownUser {
  /** `start` or a node key. */
  readonly node: string;
  readonly username: string;
}

/** Turns usernames into user ids; usernames nobody has are left out and reported. */
export async function storeEnv(
  env: StoredEnv | undefined,
  lookup: (
    usernames: readonly string[],
  ) => Promise<ReadonlyMap<string, string>>,
): Promise<{ readonly env: StoredEnv; readonly unknown: UnknownUser[] }> {
  const usernames = new Set<string>([
    ...Object.values(env?.start ?? {}).flat(),
    ...Object.values(env?.nodes ?? {}).flatMap((node) =>
      Object.values(node).flat(),
    ),
  ]);
  const ids =
    usernames.size > 0
      ? await lookup([...usernames])
      : new Map<string, string>();
  const unknown: UnknownUser[] = [];
  const convert = (node: string, users: readonly string[]): string[] =>
    users.flatMap((username) => {
      const id = ids.get(username);
      if (id !== undefined) return [id];
      unknown.push({ node, username });
      return [];
    });
  const lists = (key: string, fields: StoredLists) =>
    Object.fromEntries(
      Object.entries(fields).map(([field, users]) => [
        field,
        convert(key, users),
      ]),
    );
  const stored: { start?: StoredLists; nodes?: Record<string, StoredLists> } =
    {};
  if (env?.start && Object.keys(env.start).length)
    stored.start = lists('start', env.start);
  for (const [key, fields] of Object.entries(env?.nodes ?? {}))
    if (Object.keys(fields).length)
      (stored.nodes ??= {})[key] = lists(key, fields);
  return {
    env: { ...stored, ...(env?.scopes ? { scopes: env.scopes } : {}) },
    unknown,
  };
}

export function listFields(
  usesScope: UsesScope,
  owner: string,
): readonly import('../../shared/definition/node-types.js').EnvField[] {
  const schema =
    owner === 'start'
      ? START_CONFIG_SCHEMA
      : (nodeType(owner)?.configSchema ?? {});
  return [
    ...envFields(schema),
    ...(usesScope.envLists ?? [])
      .filter((list) => list.owner === owner)
      .map(({ name, requiredWhen }) => ({
        name,
        env: { kind: 'users' as const, requiredWhen },
      })),
  ];
}

function* walk(nodes: readonly FlowNode[]): Generator<FlowNode> {
  for (const node of nodes) {
    yield node;
    if (node.type === 'branch')
      for (const branch of node.branches ?? []) yield* walk(branch.nodes);
  }
}

/** Only referenced slots participate in inheritance, delivery identity and the designer.
 * A start condition temporarily bypassed by allUsers remains configured.
 */
export function referencedEnv(
  flow: Flow,
  env: StoredEnv,
  usesScope: UsesScope,
): StoredEnv {
  const selected: {
    start?: NonNullable<StoredEnv['start']>;
    nodes?: Record<string, StoredLists>;
    scopes?: Record<string, readonly UserScopeCondition[]>;
  } = {};
  const keepScope = (key: string) => {
    const scope = env.scopes?.[key];
    if (scope?.length) (selected.scopes ??= {})[key] = scope;
  };
  if (flow.start?.initiators?.some((entry) => usesScope(entry.type)))
    keepScope('start');
  const keepLists = (
    owner: string,
    config: unknown,
    lists: StoredLists | undefined,
  ) => {
    const entries = listFields(usesScope, owner).flatMap(({ name, env }) => {
      const users = lists?.[name];
      return users?.length &&
        envApplies(
          env,
          owner === 'start' && name !== 'users' ? flow.settings : config,
        )
        ? [[name, users] as const]
        : [];
    });
    return entries.length ? Object.fromEntries(entries) : undefined;
  };
  const start = keepLists('start', flow.start, env.start);
  if (start) selected.start = start;
  for (const node of walk(flow.nodes)) {
    if (
      (node.type === 'approve' || node.type === 'handle') &&
      node.assignee &&
      [node.assignee].flat().some((entry) => usesScope(entry.type))
    )
      keepScope(node.key);
    const lists = keepLists(node.type, node, env.nodes?.[node.key]);
    if (lists) (selected.nodes ??= {})[node.key] = lists;
  }
  return selected;
}

/** A draft may still have an incomplete flow. Never mutate the original assignments. */
export function versionEnv(
  version: {
    files: Readonly<Record<string, string>>;
    env: StoredEnv;
  },
  usesScope: UsesScope,
): StoredEnv {
  try {
    return referencedEnv(
      JSON.parse(version.files['flow.json'] ?? '{}') as Flow,
      version.env,
      usesScope,
    );
  } catch {
    return {};
  }
}

/** A required environment value that is empty (env.md section 6). */
export interface MissingEnv {
  readonly node: string;
  readonly field: string;
}

/** The required environment values `env` does not provide for `flow`. */
export function missingEnv(
  flow: Flow,
  env: StoredEnv,
  usesScope: UsesScope,
): MissingEnv[] {
  const missing: MissingEnv[] = [];
  const empty = (
    owner: Readonly<Record<string, unknown>> | undefined,
    field: string,
  ): boolean => {
    const values = owner?.[field];
    return !Array.isArray(values) || values.length === 0;
  };
  if (
    !flow.start?.allUsers &&
    flow.start?.initiators?.some((entry) => usesScope(entry.type)) &&
    !env.scopes?.start?.length
  )
    missing.push({ node: 'start', field: 'scope' });
  for (const field of listFields(usesScope, 'start'))
    if (
      (field.name !== 'users' || !flow.start?.allUsers) &&
      envRequired(
        field.env,
        field.name === 'users' ? flow.start : flow.settings,
      ) &&
      empty(env.start, field.name)
    )
      missing.push({ node: 'start', field: field.name });
  for (const node of walk(flow.nodes)) {
    if (
      (node.type === 'approve' || node.type === 'handle') &&
      [node.assignee].flat().some((entry) => usesScope(entry.type)) &&
      !env.scopes?.[node.key]?.length
    )
      missing.push({ node: node.key, field: 'scope' });
    const type = nodeType(node.type);
    if (!type) continue;
    for (const field of listFields(usesScope, node.type))
      if (
        envRequired(field.env, node) &&
        empty(env.nodes?.[node.key], field.name)
      )
        missing.push({ node: node.key, field: field.name });
  }
  return missing;
}

/** Summarizes personnel diagnostics on writes so list queries need only version metadata. */
export function needsPeople(
  files: Readonly<Record<string, string>>,
  env: StoredEnv,
  usesScope: UsesScope,
): boolean {
  try {
    const flow = JSON.parse(files['flow.json'] ?? '{}') as Flow;
    return (
      Array.isArray(flow.nodes) && missingEnv(flow, env, usesScope).length > 0
    );
  } catch {
    // Incomplete candidate definitions receive structural diagnostics in the editor.
    return false;
  }
}

export async function scopeProblems(
  flow: Flow,
  env: StoredEnv,
  usesScope: UsesScope,
  resolve: (
    conditions: readonly UserScopeCondition[],
  ) => Promise<readonly string[]>,
  context?: ApprovalCheckContext,
  source?: string,
): Promise<ApprovalProblem[]> {
  const problems: ApprovalProblem[] = [];
  const keys = [...walk(flow.nodes)]
    .filter(
      (node) =>
        (node.type === 'approve' || node.type === 'handle') &&
        [node.assignee].flat().some((entry) => usesScope(entry.type)),
    )
    .map((node) => node.key);
  if (
    !flow.start?.allUsers &&
    flow.start?.initiators?.some((entry) => usesScope(entry.type))
  )
    keys.push('start');
  for (const node of keys) {
    for (const [index, condition] of (env.scopes?.[node] ?? []).entries()) {
      try {
        if (context?.userScopes) {
          if (
            ['env', 'envScope', 'applicant', 'subjectId'].includes(
              condition.type,
            )
          )
            throw new UserScopeError(
              'USER_SCOPE_REFERENCE_NOT_FOUND',
              'This condition is not available here.',
              { field: 'type' },
            );
          const [needs] = context.userScopes.validate([condition], {
            subject: true,
            variables: node !== 'start',
          });
          validatePaths(needs, condition, context, parseDocumentModel(source));
          if (needs.subject || needs.variables?.length) continue;
        }
        await resolve([condition]);
      } catch (error) {
        if (!(error instanceof UserScopeError)) throw error;
        if (error.code !== 'USER_SCOPE_SUBJECT_REQUIRED')
          problems.push({
            level: 'error',
            code: 'ENV_SCHEMA',
            file: 'env.json',
            path:
              '/scopes/' +
              node +
              '/' +
              index +
              (error.field
                ? '/' + error.field.split('.').map(pointerSegment).join('/')
                : ''),
            message: error.message,
            params: { node, field: 'scope' },
          });
      }
    }
  }
  return problems;
}

/** Replace file-only check 23 with the people still missing on the target version. */
export function withStoredPeople(
  checked: readonly ApprovalProblem[],
  missing: readonly MissingEnv[],
): ApprovalProblem[] {
  return [
    ...checked.filter((p) => !(p.code === 'ENV_MISSING' && p.check === 23)),
    ...missing.map(({ node, field }): ApprovalProblem => ({
      level: 'error',
      code: 'ENV_MISSING',
      file: 'env.json',
      message:
        field === 'scope'
          ? `No user scope is configured for "${node}".`
          : field !== 'users'
            ? `${node === 'start' ? 'start' : 'nodes.' + node}.${field} is empty`
            : node === 'start'
              ? `Nobody is set as start.${field}: start.initiators names specific people.`
              : `Nobody is set as nodes.${node}.${field}: the node is assigned to specific people.`,
      params: { node, field },
    })),
  ];
}

export function validatePaths(
  needs: import('@nocobase/app-plugin-users/server/tokens').UserScopeNeeds,
  condition: UserScopeCondition,
  context: ApprovalCheckContext,
  document: ReturnType<typeof parseDocumentModel>,
): void {
  for (const variable of needs.variables ?? []) {
    const [root, ...parts] = variable.split('.');
    const field = parts.join('.');
    const target = modelFieldAt(document, field);
    if (
      parts.length > 3 ||
      parts.some(
        (part) =>
          !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(part) ||
          ['prototype', 'constructor'].includes(part),
      ) ||
      !(root === 'values'
        ? target &&
          (!context.extensions?.some(({ runtime }) =>
            runtime.userRelationScopes.has(condition.type),
          ) ||
            (parts.length === 1 && target.source?.target === 'users'))
        : root === 'applicant' && context.applicantFields?.has(field))
    )
      throw new UserScopeError(
        'USER_SCOPE_REFERENCE_NOT_FOUND',
        'Invalid field ' + variable,
        { field: 'params.field' },
      );
  }
}
