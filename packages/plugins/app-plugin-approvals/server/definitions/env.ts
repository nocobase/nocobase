import { placedNodes } from '../../shared/definition/node-paths.js';
import {
  modelFieldAt,
  parseDocumentModel,
} from '../../shared/definition/model.js';
import type { ApprovalCheckContext } from './check.js';
import {
  defaultPeople,
  modernEnv,
} from '../../shared/definition/environment.js';
import {
  envOverride,
  envUsers,
  isPeopleField,
  LEGACY_ENV_SCOPE,
  peopleField,
  userConditions,
  type EnvFields,
  type EnvLists,
} from '../../shared/user-scope.js';
import type { ApprovalSelection } from '../engine/assignees.js';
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
import type { StoredEnv } from '../compiler/model.js';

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

/** The lists of user ids among an environment's fields; the people fields hold conditions instead. */
const userLists = (fields: EnvFields | undefined) =>
  Object.keys(fields ?? {})
    .filter((name) => !isPeopleField(name))
    .map((name) => [name, envUsers(fields, name)] as const);

/** Turns usernames into user ids; usernames nobody has are left out and reported. Conditions stay as written. */
export async function storeEnv(
  env: StoredEnv | undefined,
  lookup: (
    usernames: readonly string[],
  ) => Promise<ReadonlyMap<string, string>>,
): Promise<{ readonly env: StoredEnv; readonly unknown: UnknownUser[] }> {
  const usernames = new Set<string>(
    [env?.start, ...Object.values(env?.nodes ?? {})].flatMap((fields) =>
      userLists(fields).flatMap(([, users]) => users),
    ),
  );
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
  const stored = (key: string, fields: EnvFields): EnvFields => ({
    ...fields,
    ...Object.fromEntries(
      userLists(fields).map(([name, users]) => [name, convert(key, users)]),
    ),
  });
  const nodes = Object.entries(env?.nodes ?? {}).filter(
    ([, fields]) => Object.keys(fields).length,
  );
  return {
    env: {
      ...(env?.start && Object.keys(env.start).length
        ? { start: stored('start', env.start) }
        : {}),
      ...(nodes.length
        ? {
            nodes: Object.fromEntries(
              nodes.map(([key, fields]) => [key, stored(key, fields)]),
            ),
          }
        : {}),
      ...(env?.scopes ? { scopes: env.scopes } : {}),
    },
    unknown,
  };
}

export function listFields(
  envLists: EnvLists,
  owner: string,
): readonly import('../../shared/definition/node-types.js').EnvField[] {
  const schema =
    owner === 'start'
      ? START_CONFIG_SCHEMA
      : (nodeType(owner)?.configSchema ?? {});
  return [
    ...envFields(schema),
    ...envLists
      .filter((list) => list.owner === owner)
      .map(({ name, requiredWhen }) => ({
        name,
        env: { kind: 'users' as const, requiredWhen },
      })),
  ];
}

function* walk(nodes: readonly FlowNode[]): Generator<FlowNode> {
  for (const { node } of placedNodes(nodes)) yield node;
}

/** What a declared list depends on: the settings for the lists extensions add to the start, or the step itself. */
export const listConfig = (
  flow: Flow,
  owner: Flow['start'] | FlowNode,
  list: string,
): unknown =>
  owner && 'type' in owner
    ? owner
    : list === 'users'
      ? flow.start
      : flow.settings;

export interface ReferencedEnvOptions {
  /** Keep the `users` of a step that does not read them now, so a later version that does finds them. */
  readonly keepUsers?: boolean;
}

/**
 * The values `flow` can use: lists that apply, and conditions that replace the people of an existing step. They take
 * part in inheritance and delivery identity. The retired `scopes` keep their stored form here, so the hashes of
 * versions and deliveries made before stay equal; `versionEnv` reads them as people fields.
 */
export function referencedEnv(
  flow: Flow,
  env: StoredEnv,
  envLists: EnvLists,
  options: ReferencedEnvOptions = {},
): StoredEnv {
  const scopes: Record<string, readonly UserScopeCondition[]> = {};
  const keep = (
    key: string,
    type: string,
    owner: Flow['start'] | FlowNode,
    fields: EnvFields | undefined,
  ): EnvFields | undefined => {
    const scope = env.scopes?.[key];
    if (
      scope?.length &&
      defaultPeople(owner).some((entry) => entry.type === LEGACY_ENV_SCOPE)
    )
      scopes[key] = scope;
    const kept: Record<string, EnvFields[string]> = {};
    const field = peopleField(type);
    const override = envOverride(fields, type);
    for (const { name, env: declaration } of listFields(envLists, type)) {
      const users = envUsers(fields, name);
      // Conditions that replace the people of a step leave its `users` without effect.
      if (name === 'users' && override && !options.keepUsers) continue;
      if (
        users.length &&
        ((options.keepUsers && name === 'users') ||
          envApplies(declaration, listConfig(flow, owner, name)))
      )
        kept[name] = users;
    }
    if (field && override) kept[field] = override;
    return Object.keys(kept).length ? kept : undefined;
  };
  const start = keep('start', 'start', flow.start, env.start);
  const nodes: Record<string, EnvFields> = {};
  for (const node of walk(flow.nodes)) {
    const fields = keep(node.key, node.type, node, env.nodes?.[node.key]);
    if (fields) nodes[node.key] = fields;
  }
  return {
    ...(start ? { start } : {}),
    ...(Object.keys(nodes).length ? { nodes } : {}),
    ...(Object.keys(scopes).length ? { scopes } : {}),
  };
}

export interface VersionContent {
  readonly files: Readonly<Record<string, string>>;
  readonly env: StoredEnv;
}

function versionFlow(version: VersionContent): Flow | undefined {
  try {
    return JSON.parse(version.files['flow.json'] ?? '{}') as Flow;
  } catch {
    return undefined;
  }
}

/** The values a version uses, in the form they are stored: for comparing with stored hashes and deliveries. */
export function storedVersionEnv(
  version: VersionContent,
  envLists: EnvLists,
): StoredEnv {
  try {
    return referencedEnv(
      versionFlow(version) ?? { nodes: [] },
      version.env,
      envLists,
    );
  } catch {
    // A draft may still have an incomplete flow.
    return {};
  }
}

/** The values a version uses, with the retired `scopes` read as people fields. Never mutates the stored values. */
export function versionEnv(
  version: VersionContent,
  envLists: EnvLists,
): StoredEnv {
  try {
    const flow = versionFlow(version) ?? { nodes: [] };
    return referencedEnv(flow, modernEnv(version.env, flow), envLists);
  } catch {
    return {};
  }
}

/** All values of a version, `scopes` read as people fields, including the ones its flow does not use now. */
export function editableEnv(version: VersionContent): StoredEnv {
  try {
    return modernEnv(version.env, versionFlow(version));
  } catch {
    return {};
  }
}

/** Who can start a version in its environment: everyone, or the people of these conditions. */
export function startPeople(version: VersionContent): {
  readonly allUsers: boolean;
  readonly conditions: readonly UserScopeCondition[];
} {
  const flow = versionFlow(version);
  const env = modernEnv(version.env, flow);
  const replaced = envOverride(env.start, 'start');
  const allUsers = !replaced && flow?.start?.allUsers === true;
  return {
    allUsers,
    conditions: allUsers
      ? []
      : userConditions(
          replaced ?? defaultPeople(flow?.start),
          envUsers(env.start),
        ),
  };
}

/** A required environment value that is empty (env.md section 6). */
export interface MissingEnv {
  readonly node: string;
  readonly field: string;
}

/** The required environment values `env` does not provide for `flow`. Replaced people need no `users`. */
export function missingEnv(
  flow: Flow,
  stored: StoredEnv,
  envLists: EnvLists,
): MissingEnv[] {
  const env = modernEnv(stored, flow);
  const missing: MissingEnv[] = [];
  const check = (
    key: string,
    type: string,
    owner: Flow['start'] | FlowNode,
    fields: EnvFields | undefined,
  ) => {
    const covered =
      Boolean(envOverride(fields, type)) ||
      (type === 'start' && flow.start?.allUsers === true);
    for (const { name, env: declaration } of listFields(envLists, type))
      if (
        !(name === 'users' && covered) &&
        envRequired(declaration, listConfig(flow, owner, name)) &&
        !envUsers(fields, name).length
      )
        missing.push({ node: key, field: name });
  };
  check('start', 'start', flow.start, env.start);
  for (const node of walk(flow.nodes))
    check(node.key, node.type, node, env.nodes?.[node.key]);
  return missing;
}

/** Summarizes personnel diagnostics on writes so list queries need only version metadata. */
export function needsPeople(
  files: Readonly<Record<string, string>>,
  env: StoredEnv,
  envLists: EnvLists,
): boolean {
  try {
    const flow = JSON.parse(files['flow.json'] ?? '{}') as Flow;
    return (
      Array.isArray(flow.nodes) && missingEnv(flow, env, envLists).length > 0
    );
  } catch {
    // Incomplete candidate definitions receive structural diagnostics in the editor.
    return false;
  }
}

/** The conditions `env` puts in place of the defaults of `flow`, each as a selection with its path in the file. */
export function* envSelections(
  flow: Flow,
  env: StoredEnv,
): Generator<ApprovalSelection> {
  const start = envOverride(env.start, 'start') ?? [];
  for (const [index, condition] of start.entries())
    yield {
      condition,
      path: `/start/initiators/${index}`,
      position: 'initiator',
      key: 'start',
      field: 'initiators',
    };
  for (const node of walk(flow.nodes)) {
    const field = peopleField(node.type);
    const people = envOverride(env.nodes?.[node.key], node.type) ?? [];
    if (field)
      for (const [index, condition] of people.entries())
        yield {
          condition,
          path: `/nodes/${pointerSegment(node.key)}/${field}/${index}`,
          position: field === 'to' ? 'cc' : 'assignee',
          key: node.key,
          field,
        };
  }
}

/** Whether `env` replaces the people a selection of flow.json belongs to, so the selection has no effect. */
export const isReplaced = (
  { key, field }: ApprovalSelection,
  env: StoredEnv | undefined,
): boolean =>
  field !== undefined &&
  Boolean(
    (field === 'initiators' ? env?.start : env?.nodes?.[key])?.[field]?.length,
  );

/** Whether a problem only says that something named here does not exist in this environment: it never stops an import. */
export const isMissingReference = (problem: ApprovalProblem): boolean =>
  problem.code === 'REFERENCE_NOT_FOUND';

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
        field !== 'users'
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
