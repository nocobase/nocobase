import { hookManifest, versionMap, compiledHooks } from '../../code/hooks.js';
import { isCodeFile } from '../../../shared/definition/code-files.js';
import { envFileName } from '../../settings/config.js';
import { resolveApprovalScope } from '../../engine/people.js';
import type { DatabaseConnection } from '@nocobase/db';
import { listFields } from '../env.js';

import {
  isTestProblem,
  type ApprovalProblem,
} from '../../../shared/definition/problems.js';
import type { Flow } from '../../../shared/definition/types.js';
import { COLLECTIONS, USER_COLLECTION } from '../../../shared/names.js';
import { flowNodes, parse } from '../version-labels.js';
import type { StoredEnv } from '../../compiler/model.js';
import { userRefs } from '../../documents/users.js';
import type {
  ApprovalVersionEditor,
  EnvPatch,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { checkApprovalPackageFully } from '../../code/check.js';
import { type ApprovalPackage } from '../check.js';
import { normalizeEnv, fileChanges, fileHash } from '../version-files.js';
import {
  definitionHash,
  versionEnv,
  envHash,
  needsPeople,
  missingEnv,
  withStoredPeople,
  scopeProblems,
} from '../env.js';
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
  const env = versionEnv(version, ctx.usesScope);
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
    versionEnv(version, ctx.usesScope),
    'directory',
    compiledHooks(pkg.files),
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
    await ctx.saveVersion(actor, version, input.revision, version.files, env),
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
      'Changing code requires the flows/manage permission.',
    );
  const isCurrent = (flow: FlowRow) =>
    String(flow.currentVersionId) === String(id);
  const isLive = async (conn: DatabaseConnection) => {
    const live =
      ((await settingsRow(conn, key))?.enabled ?? false) &&
      isCurrent(await ctx.flowRow(conn, key));
    if (live && actor.viaAgent)
      throw new ApprovalFlowsError(
        'VERSION_ACTIVE',
        'This version is in use. Ask whether to copy it, have the user switch versions, or have the user disable the approval.',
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
    if (!actor.canActivate)
      throw new ApprovalFlowsError(
        'PERMISSION_DENIED',
        'Changing the active version requires activation permission.',
      );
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
  const resolution =
    resolveConflicts && version.legacyConflicts
      ? {
          legacyConflicts: null,
          origin: { ...version.origin, unresolvedConflicts: false },
        }
      : {};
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
        ...(resolveConflicts && version.legacyConflicts
          ? { origin: { ...version.origin, unresolvedConflicts: false } }
          : {}),
        files: JSON.stringify(files),
        compiledHooks: artifact,
        hash: saved.hash,
        needsPeople: needsPeople(files, env, ctx.usesScope),
        env: { ...env },
        envHash: saved.envHash,
        revision: revision + 1,
        ...(actor.source === 'cli'
          ? { origin: { ...version.origin, cli: 'push' } }
          : {}),
        updatedById: actor.id || null,
        updatedAt: now,
      },
    });
    if (written.updatedCount === 1 && ctx.options.extensions?.versionMeta) {
      await ctx.options.extensions.versionMeta.write(tx, String(id), {
        ...(resolveConflicts && version.legacyConflicts
          ? { legacyConflicts: null }
          : {}),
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
    listFields(ctx.usesScope, 'start').map((field) => field.name),
  );
  const next: {
    start: Record<string, string[]>;
    nodes: Record<string, Record<string, string[]>>;
  } = {
    start: Object.fromEntries(
      Object.entries(env.start ?? {}).map(([field, value]) => [
        field,
        [...(value ?? [])],
      ]),
    ),
    nodes: Object.fromEntries(
      Object.entries(env.nodes ?? {}).map(([node, fields]) => [
        node,
        Object.fromEntries(
          Object.entries(fields).map(([field, value]) => [
            field,
            [...((value as readonly string[] | undefined) ?? [])],
          ]),
        ),
      ]),
    ),
  };
  const ids = new Set<string>();
  const set = (
    target: Record<string, string[]>,
    field: string,
    value: readonly string[] | null,
  ) => {
    const unique = [...new Set(value ?? [])];
    unique.forEach((id) => ids.add(id));
    target[field] = unique;
  };
  for (const [field, value] of Object.entries(patch.start ?? {}))
    if (!startFields.has(field))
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
      listFields(ctx.usesScope, node.type).map((field) => field.name),
    );
    for (const [field, value] of Object.entries(fields))
      if (!declared.has(field))
        violations.push({
          field: `nodes.${nodeKey}.${field}`,
          description: `A ${node.type} node has no environment value "${field}".`,
        });
      else set((next.nodes[nodeKey] ??= {}), field, value);
  }
  if (ids.size > 0) {
    const known = new Set(
      (
        await db.repository<{ id: string | number }>(USER_COLLECTION).findMany({
          filter: (f) => f.or([...ids].map((id) => f.string('id').eq(id))),
          select: (s) => s.fields('id'),
        })
      ).map((row) => String(row.id)),
    );
    const unknownIn = (owner: string, fields: EnvPatch['start']) => {
      for (const [field, value] of Object.entries(fields ?? {}))
        for (const id of value ?? [])
          if (!known.has(id))
            violations.push({
              field: `${owner}.${field}`,
              description: `There is no user "${id}".`,
            });
    };
    unknownIn('start', patch.start);
    for (const [nodeKey, fields] of Object.entries(patch.nodes ?? {}))
      unknownIn(`nodes.${nodeKey}`, fields);
  }
  if (violations.length > 0)
    throw new ApprovalFlowsError(
      'INVALID_ARGUMENT',
      'Some environment values are not valid.',
      { fieldViolations: violations },
    );
  const scopes = { ...env.scopes };
  for (const [key, conditions] of Object.entries(patch.scopes ?? {})) {
    const node = nodes.get(key);
    const declared =
      key === 'start'
        ? parse<Flow>(files['flow.json'])?.start?.initiators?.some((entry) =>
            ctx.usesScope(entry.type),
          )
        : (node?.type === 'approve' || node?.type === 'handle') &&
          [node.assignee].flat().some((entry) => ctx.usesScope(entry.type));
    if (!declared && conditions.length)
      throw new ApprovalFlowsError(
        'INVALID_ARGUMENT',
        'This step does not accept a user scope.',
        { node: key },
      );
    if (conditions.length) scopes[key] = conditions;
    else delete scopes[key];
  }
  return normalizeEnv({ ...next, scopes });
}

/** `approvals check` on the draft's files, with the required people its stored values miss as errors. */
async function collectProblems(
  ctx: ManagementContext,
  key: string,
  files: Readonly<Record<string, string>>,
  storedEnv: StoredEnv,
  source: 'version' | 'directory' = 'version',
  artifact?: string | null,
): Promise<ApprovalProblem[]> {
  const context = await ctx.options.checkContext();
  const pkg = { key, files: versionMap(files, artifact) };
  const checked = await checkApprovalPackageFully(
    pkg,
    source === 'version' ? { ...context, storedEnv } : context,
  );
  let env = storedEnv;
  if (source === 'directory') {
    const file = envFileName(context.envFile);
    if (
      !checked.some(
        (p) =>
          (p.file === file || p.file === 'flow.json') && p.level === 'error',
      )
    )
      env = await ctx.options.definitions.directoryEnv(pkg, storedEnv);
  }
  const flow = parse<Flow>(files['flow.json']);
  const problems =
    flow &&
    Array.isArray(flow.nodes) &&
    !checked.some((p) => p.file === 'flow.json' && p.level === 'error')
      ? withStoredPeople(checked, missingEnv(flow, env, ctx.usesScope))
      : checked;
  if (source === 'version')
    problems.push(
      ...((await ctx.options.uiCode?.().problems(key, files)) ?? []),
    );
  if (flow && Array.isArray(flow.nodes) && env.scopes)
    problems.push(
      ...(await scopeProblems(
        flow,
        env,
        ctx.usesScope,
        (conditions) => resolveApprovalScope(ctx.options.people, conditions),
        context,
        files['model.json'],
      )),
    );
  return problems;
}
