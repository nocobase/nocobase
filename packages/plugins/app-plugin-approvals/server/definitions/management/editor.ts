import { hookManifest, versionMap, compiledHooks } from '../../code/hooks.js';
import { isCodeFile } from '../../../shared/definition/code-files.js';
import { envFileName } from '../../settings/config.js';
import type { DatabaseConnection } from '@nocobase/db';
import {
  flowCondition,
  isPeopleField,
  peopleField,
  PEOPLE_FIELDS,
  scopeValues,
  type EnvFields,
  type UserScopeCondition,
} from '../../../shared/user-scope.js';
import {
  MODEL_FILE,
  parseDocumentModel,
} from '../../../shared/definition/model.js';

import {
  isTestProblem,
  type ApprovalProblem,
} from '../../../shared/definition/problems.js';
import { defaultPeople } from '../../../shared/definition/environment.js';
import { placedNodes } from '../../../shared/definition/node-paths.js';
import type { Flow } from '../../../shared/definition/types.js';
import { COLLECTIONS, USER_COLLECTION } from '../../../shared/names.js';
import { flowNodes, parse } from '../version-labels.js';
import type { StoredEnv } from '../../compiler/model.js';
import { userRefs } from '../../documents/users.js';
import type {
  ApprovalVersionEditor,
  EnvFieldsPatch,
  EnvPatch,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import {
  checkApprovalPackageFully,
  checkEnvConditions,
  withEnvPeople,
} from '../../code/check.js';
import { checkEnvPeople, type ApprovalPackage } from '../check.js';
import { normalizeEnv, fileChanges, fileHash } from '../version-files.js';
import {
  definitionHash,
  versionEnv,
  envHash,
  needsPeople,
  missingEnv,
  withStoredPeople,
  listFields,
  editableEnv,
  envSelections,
  isMissingReference,
} from '../env.js';
import { canonical } from '../../../shared/definition/canonical.js';
import { lockFlow, type FlowRow, type VersionRow } from '../service.js';
import {
  type ManagementContext,
  type ManagementActor,
  draftChanged,
} from './shared.js';
import { envIds, envView, settingsRow } from './rows.js';

export async function editorView(
  ctx: ManagementContext,
  version: VersionRow,
): Promise<ApprovalVersionEditor> {
  const db = ctx.db();
  const key = version.key;
  const { files } = version;
  const env = versionEnv(version, ctx.envLists);
  const meta = version.fileMeta ?? {};
  const refs = await userRefs(db, [
    ...envIds(env),
    ...Object.values(meta).map((entry) => entry.updatedById),
  ]);
  return {
    key,
    mode: ctx.options.config.mode,
    agent: ctx.options.config.agent,
    version: { id: String(version.id), no: version.no },
    revision: version.revision,
    hash: version.hash,
    files,

    hookManifest: await hookManifest(versionMap(files, version.compiledHooks)),
    nodeWrites: meta['flow.json']?.nodes ?? {},
    fileList: Object.entries(files).map(([path, content]) => {
      const entry = meta[path];
      return {
        path,
        hash: fileHash(content),

        updatedBy: entry ? (refs.get(entry.updatedById) ?? null) : null,
        viaAgent: entry?.viaAgent ?? false,
        at: entry?.at ?? null,
      };
    }),
    env: envView(env, refs),

    envUpdatedBy: meta.env ? (refs.get(meta.env.updatedById) ?? null) : null,

    problems: await checkVersion(ctx, version),
    // The community plugin has no editor: without an extension's hook, definitions change by import only.
    editable:
      (ctx.options.extensions?.definitionHooks?.editable ?? false) &&
      !version.firstUsedAt,
    imports: (await ctx.options.uiCode?.().imports()) ?? [],
  };
}

export async function check(
  ctx: ManagementContext,
  key: string,
  no?: number,
): Promise<readonly ApprovalProblem[]> {
  const version = await ctx.selectedVersion(ctx.db(), key, no);
  return checkVersion(ctx, version);
}

export async function checkDirectory(
  ctx: ManagementContext,
  pkg: ApprovalPackage,
  no?: number,
): Promise<ApprovalProblem[]> {
  const version = await ctx.selectedVersion(ctx.db(), pkg.key, no);
  return collectProblems(
    ctx,
    pkg.key,
    Object.fromEntries(pkg.files),
    versionEnv(version, ctx.envLists),
    'directory',
    compiledHooks(pkg.files),
    version,
  );
}

async function checkVersion(
  ctx: ManagementContext,
  version: VersionRow,
): Promise<ApprovalProblem[]> {
  const problems = await collectProblems(
    ctx,
    version.key,
    version.files,
    version.env,
    'version',
    version.compiledHooks,
  );
  if (version.legacyConflicts)
    problems.push({
      level: 'error',
      code: 'LEGACY_CONFLICTS',
      file: 'flow.json',
      message: version.legacyConflicts,
    });
  return problems;
}

/**
 * Where a version's `origin` records the steps whose people someone settled, each with the defaults they were settled
 * against: a later change of those defaults is news again.
 */
export const KEPT_PEOPLE = 'keptPeople';

export function keptPeople(
  origin: VersionRow['origin'],
): Readonly<Record<string, unknown>> {
  const kept = origin?.[KEPT_PEOPLE];
  return kept && typeof kept === 'object' && !Array.isArray(kept)
    ? (kept as Record<string, unknown>)
    : {};
}

/** Conditions as text to compare, whichever way a role names the application. */
const conditionsText = (conditions: readonly UserScopeCondition[]): string =>
  JSON.stringify(canonical(conditions.map(flowCondition)));

/** The conditions `env` puts in place of the defaults of a step, as text to compare; undefined without any. */
export function replacedPeople(
  env: StoredEnv,
  key: string,
): string | undefined {
  const fields = key === 'start' ? env.start : env.nodes?.[key];
  const people = PEOPLE_FIELDS.map((field) => fields?.[field]).find(
    (value) => value?.length,
  );
  return people && conditionsText(people);
}

/** The default people of the start or of a step, `allUsers` included, as text to compare. */
export function defaultsText(flow: Flow | undefined, key: string): string {
  if (key === 'start' && flow?.start?.allUsers) return 'true';
  const owner =
    key === 'start'
      ? flow?.start
      : [...placedNodes(flow?.nodes ?? [])].find((p) => p.node.key === key)
          ?.node;
  return conditionsText(defaultPeople(owner));
}

/** The steps of `after` whose people differ from those of `before`, or that `keep` names. */
function settledPeople(
  flow: Flow | undefined,
  before: StoredEnv,
  after: StoredEnv,
  keep: readonly string[],
): Record<string, string> {
  return Object.fromEntries(
    ['start', ...Object.keys(after.nodes ?? {})]
      .filter((key) => {
        const people = replacedPeople(after, key);
        return (
          people &&
          (keep.includes(key) || people !== replacedPeople(before, key))
        );
      })
      .map((key) => [key, defaultsText(flow, key)]),
  );
}

export async function patchEnv(
  ctx: ManagementContext,
  actor: ManagementActor,
  key: string,
  input: EnvPatch & { readonly revision: number },
  no: number,
): Promise<ApprovalVersionEditor> {
  const version = await ctx.selectedVersion(ctx.db(), key, no);
  const env = await ctx.applyEnvPatch(
    ctx.db(),
    version.files,
    version.env,
    input,
  );
  return ctx.editorView(
    await ctx.saveVersion(
      actor,
      version,
      input.revision,
      version.files,
      env,
      false,
      input.keep,
    ),
  );
}

export async function validateExecutable(
  ctx: ManagementContext,
  key: string,
  files: Readonly<Record<string, string>>,
  env: StoredEnv,
  artifact?: string | null,
): Promise<void> {
  const problems = (
    await collectProblems(ctx, key, files, env, 'version', artifact)
  ).filter((p) => p.level === 'error' && !isTestProblem(p));
  if (problems.length)
    throw new ApprovalFlowsError(
      problems.every((p) => p.code === 'ENV_MISSING')
        ? 'ENV_MISSING'
        : 'DEFINITION_INVALID',
      'This approval version cannot be executed.',
      {
        key,
        problems,
        ...(problems.some((p) => p.params?.['rebuild'] === 'required')
          ? { rebuild: true }
          : {}),
        missing: problems
          .filter((p) => p.code === 'ENV_MISSING')
          .map((p) => ({ nodeKey: p.params?.node, field: p.params?.field })),
      },
    );
}

export async function saveVersion(
  ctx: ManagementContext,
  actor: ManagementActor,
  version: VersionRow,
  revision: number,
  files: Record<string, string>,
  env: StoredEnv,
  resolveConflicts = false,
  keep: readonly string[] = [],
): Promise<VersionRow> {
  const { key, id } = version;
  if (version.firstUsedAt)
    throw new ApprovalFlowsError(
      'VERSION_FROZEN',
      'This version has been used for submissions and cannot be changed.',
      { key, id },
    );
  if (version.revision !== revision) throw draftChanged(key, version.revision);
  const paths = Object.keys(fileChanges(version.files, files));
  if (paths.some(isCodeFile) && !actor.canCode)
    throw new ApprovalFlowsError(
      'CODE_NOT_ALLOWED',
      'Changing code requires the flows/code permission.',
    );
  const isCurrent = (flow: FlowRow) =>
    String(flow.currentVersionId) === String(id);
  const isLive = async (conn: DatabaseConnection) => {
    const live =
      ((await settingsRow(conn, key))?.enabled ?? false) &&
      isCurrent(await ctx.flowRow(conn, key));
    if (live && !actor.canActivate)
      throw new ApprovalFlowsError(
        'VERSION_ACTIVE',
        'This version is in use. Copy it to a candidate or request publish permission.',
        { key, id, no: version.no },
      );
    return live;
  };
  const artifact =
    definitionHash(files) === version.hash
      ? (version.compiledHooks ?? null)
      : null;
  const active = await isLive(ctx.db());
  if (active) {
    await validateExecutable(ctx, key, files, env, artifact);
  }
  const now = ctx.clock();
  if (envHash(env) !== version.envHash) paths.push('env');
  const fileMeta = ctx.fileMeta({
    actor,
    before: version.files,
    files,
    previous: version.fileMeta ?? null,
    paths,
    now,
  });
  const resolved = resolveConflicts && Boolean(version.legacyConflicts);
  const settled = settledPeople(
    parse<Flow>(files['flow.json']),
    editableEnv(version),
    editableEnv({ files, env }),
    keep,
  );
  const originChanges = {
    ...(resolved ? { unresolvedConflicts: false } : {}),
    ...(actor.source === 'cli' ? { cli: 'push' } : {}),
    ...(Object.keys(settled).length
      ? { [KEPT_PEOPLE]: { ...keptPeople(version.origin), ...settled } }
      : {}),
  };
  const origin = Object.keys(originChanges).length
    ? { origin: { ...version.origin, ...originChanges } }
    : {};
  const resolution = {
    ...(resolved ? { legacyConflicts: null } : {}),
    ...origin,
  };
  const saved = {
    ...version,
    ...resolution,
    compiledHooks: artifact,
    files,
    hash: definitionHash(files),
    env,
    envHash: envHash(env),
    revision: revision + 1,
    fileMeta,
    viaAgent: version.viaAgent || Boolean(actor.viaAgent),
  };
  await ctx.db().transaction(async (tx) => {
    await lockFlow(tx, key);
    if ((await isLive(tx)) !== active) throw draftChanged(key, revision);
    const written = await tx.repository(COLLECTIONS.versions).updateMany({
      filter: (f) =>
        f.and([
          f.string('key').eq(key),
          f.number('id').eq(id),
          f.string('state').eq(version.state),
          f.number('revision').eq(revision),
          f.date('firstUsedAt').empty(),
        ]),
      values: {
        ...origin,
        files: JSON.stringify(files),
        compiledHooks: artifact,
        hash: saved.hash,
        needsPeople: needsPeople(files, env, ctx.envLists),
        env: { ...env },
        envHash: saved.envHash,
        revision: revision + 1,
        updatedById: actor.id || null,
        updatedAt: now,
      },
    });
    if (written.updatedCount === 1 && ctx.options.extensions?.versionMeta) {
      await ctx.options.extensions.versionMeta.write(tx, String(id), {
        ...(resolved ? { legacyConflicts: null } : {}),
        uiBroken: null,
        fileMeta,
        viaAgent: saved.viaAgent,
      });
    }
    ctx.options.definitions.announce(
      tx,
      { ...version, revision: revision + 1 },
      'updated',
      paths,
    );
    if (written.updatedCount !== 1) {
      const latest = await ctx.options.definitions.version(id, tx);
      if (latest?.firstUsedAt)
        throw new ApprovalFlowsError(
          'VERSION_FROZEN',
          'This version has been used for submissions and cannot be changed.',
          { key, id },
        );
      throw draftChanged(key, latest?.revision ?? revision);
    }
  });
  return saved;
}

export async function applyEnvPatch(
  ctx: ManagementContext,
  db: DatabaseConnection,
  files: Readonly<Record<string, string>>,
  env: StoredEnv,
  patch: EnvPatch,
): Promise<StoredEnv> {
  const violations: { field: string; description: string }[] = [];
  const nodes = new Map(flowNodes(files).map((node) => [node.key, node]));
  const startFields = new Set(
    listFields(ctx.envLists, 'start').map((field) => field.name),
  );
  const current = editableEnv({ files, env });
  const next: {
    start: Record<string, EnvFields[string]>;
    nodes: Record<string, Record<string, EnvFields[string]>>;
  } = {
    start: { ...current.start },
    nodes: Object.fromEntries(
      Object.entries(current.nodes ?? {}).map(([node, fields]) => [
        node,
        { ...fields },
      ]),
    ),
  };
  const ids = new Set<string>();
  const set = (
    target: Record<string, EnvFields[string]>,
    field: string,
    value: EnvFieldsPatch[string],
  ) => {
    if (isPeopleField(field)) {
      const conditions = (value ?? []) as readonly UserScopeCondition[];
      scopeValues(conditions, 'users').forEach((id) => ids.add(id));
      target[field] = conditions;
      return;
    }
    const unique = [...new Set((value ?? []) as readonly string[])];
    unique.forEach((id) => ids.add(id));
    target[field] = unique;
  };
  for (const [field, value] of Object.entries(patch.start ?? {}))
    if (!startFields.has(field) && field !== peopleField('start'))
      violations.push({
        field: `start.${field}`,
        description: `The start has no environment value "${field}".`,
      });
    else set(next.start, field, value);
  for (const [nodeKey, fields] of Object.entries(patch.nodes ?? {})) {
    const node = nodes.get(nodeKey);
    if (!node) {
      violations.push({
        field: `nodes.${nodeKey}`,
        description: `The flow has no node "${nodeKey}".`,
      });
      continue;
    }
    const declared = new Set(
      listFields(ctx.envLists, node.type).map((field) => field.name),
    );
    for (const [field, value] of Object.entries(fields))
      if (!declared.has(field) && field !== peopleField(node.type))
        violations.push({
          field: `nodes.${nodeKey}.${field}`,
          description: `A ${node.type} node has no environment value "${field}".`,
        });
      else set((next.nodes[nodeKey] ??= {}), field, value);
  }
  for (const [index, nodeKey] of (patch.keep ?? []).entries())
    if (nodeKey !== 'start' && !nodes.has(nodeKey))
      violations.push({
        field: `keep.${index}`,
        description: `The flow has no node "${nodeKey}".`,
      });
  if (ids.size > 0) {
    const known = new Set(
      (
        await db.repository<{ id: string | number }>(USER_COLLECTION).findMany({
          filter: (f) => f.or([...ids].map((id) => f.string('id').eq(id))),
          select: (s) => s.fields('id'),
        })
      ).map((row) => String(row.id)),
    );
    const unknownIn = (owner: string, fields: EnvFieldsPatch | undefined) => {
      const check = (field: string, users: readonly string[]) => {
        for (const id of users)
          if (!known.has(id))
            violations.push({
              field: `${owner}.${field}`,
              description: `There is no user "${id}".`,
            });
      };
      for (const [field, value] of Object.entries(fields ?? {}))
        if (isPeopleField(field))
          for (const [index, condition] of (
            (value ?? []) as readonly UserScopeCondition[]
          ).entries())
            check(`${field}.${index}`, scopeValues([condition], 'users'));
        else check(field, (value ?? []) as readonly string[]);
    };
    unknownIn('start', patch.start);
    for (const [nodeKey, fields] of Object.entries(patch.nodes ?? {}))
      unknownIn(`nodes.${nodeKey}`, fields);
  }
  violations.push(...(await conditionViolations(ctx, files, patch)));
  if (violations.length > 0)
    throw new ApprovalFlowsError(
      'INVALID_ARGUMENT',
      'Some environment values are not valid.',
      { fieldViolations: violations },
    );
  return normalizeEnv(next);
}

/**
 * What is wrong with the conditions of a patch: a type or parameter the position does not take. A role or department that
 * is gone is saved and reported as a problem of the version instead.
 */
async function conditionViolations(
  ctx: ManagementContext,
  files: Readonly<Record<string, string>>,
  patch: EnvPatch,
): Promise<{ field: string; description: string }[]> {
  const flow = parse<Flow>(files['flow.json']);
  // The patch holds these fields as the environment stores them, and only the fields it sets are checked.
  const env = patch as StoredEnv;
  if (!flow || ![...envSelections(flow, env)].length) return [];
  const context = await ctx.options.checkContext();
  const problems = [...checkEnvPeople(flow, env, context)];
  if (!problems.length)
    problems.push(
      ...(await checkEnvConditions(
        flow,
        env,
        context,
        parseDocumentModel(files[MODEL_FILE]),
      )),
    );
  return problems
    .filter((problem) => !isMissingReference(problem))
    .map((problem) => ({
      field: (problem.path ?? '').split('/').slice(1).join('.'),
      description: problem.message,
    }));
}

/** `approvals check` on the draft's files, with the required people its stored values miss as errors. */
async function collectProblems(
  ctx: ManagementContext,
  key: string,
  files: Readonly<Record<string, string>>,
  storedEnv: StoredEnv,
  source: 'version' | 'directory' = 'version',
  artifact?: string | null,
  current?: VersionRow,
): Promise<ApprovalProblem[]> {
  const context = await ctx.options.checkContext();
  const pkg = { key, files: versionMap(files, artifact) };
  let checked = await checkApprovalPackageFully(
    pkg,
    source === 'version' ? { ...context, storedEnv } : context,
  );
  const flow = parse<Flow>(files['flow.json']);
  let env = storedEnv;
  if (source === 'directory') {
    const file = envFileName(context.envFile);
    if (
      !checked.some(
        (p) =>
          (p.file === file || p.file === 'flow.json') && p.level === 'error',
      )
    )
      env = await ctx.options.definitions.directoryEnv(pkg, current);
    if (flow && Array.isArray(flow.nodes))
      checked = await withEnvPeople(checked, flow, env, context, files);
  }
  const problems =
    flow &&
    Array.isArray(flow.nodes) &&
    !checked.some((p) => p.file === 'flow.json' && p.level === 'error')
      ? withStoredPeople(checked, missingEnv(flow, env, ctx.envLists))
      : checked;
  if (source === 'version')
    problems.push(
      ...((await ctx.options.uiCode?.().problems(key, files)) ?? []),
    );
  return problems;
}
