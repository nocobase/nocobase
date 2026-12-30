import { deleteDraftAttachments } from '../../documents/attachments.js';
import { hookDataAccess, hookManifest, versionMap } from '../../code/hooks.js';
import type { Flow } from '../../../shared/definition/types.js';
import { COLLECTIONS, flowLockName } from '../../../shared/names.js';
import { parse } from '../version-labels.js';
import { userRefs } from '../../documents/users.js';
import type {
  ApprovalVersionDetail,
  ApprovalVersionView,
} from '../../../shared/management-views.js';
import {
  testReviewKey,
  type ApprovalTestSummary,
} from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { versionEnv, missingEnv } from '../env.js';
import { listDeliveries } from '../deliveries.js';
import { lockFlow, type VersionRow } from '../service.js';
import {
  type ManagementContext,
  type ManagementActor,
  type StoredVersion,
  VERSION_SUMMARY_FIELDS,
  iso,
  draftChanged,
} from './shared.js';
import {
  envIds,
  envView,
  settingsRow,
  inFlight,
  versionViews,
} from './rows.js';
import { validateExecutable } from './editor.js';

export async function remove(
  ctx: ManagementContext,
  key: string,
): Promise<void> {
  await ctx.options.lock(flowLockName(key), async () => {
    await ctx.db().transaction(async (tx) => {
      await lockFlow(tx, key);
      await ctx.flowRow(tx, key);
      for (const guard of ctx.options.extensions?.beforeDeleteFlow ?? [])
        await guard(tx, key);
      const runs = await tx
        .repository(COLLECTIONS.runs)
        .count({ filter: { approvalKey: key } });
      if (
        runs > 0 ||
        (await tx.repository(COLLECTIONS.documents).exists({
          filter: (f) =>
            f.and([
              f.string('approvalKey').eq(key),
              f.number('versionId').gt(0),
            ]),
        }))
      )
        throw new ApprovalFlowsError(
          'HAS_DOCUMENTS',
          `Approval "${key}" has documents: disable it instead.`,
          { key, documents: runs },
        );
      const documents = tx.repository<{
        id: string;
        approvalKey: string;
        status: string;
      }>(COLLECTIONS.documents);
      const filter = { approvalKey: key, status: 'draft' };
      for (;;) {
        const drafts = await documents.findMany({
          filter,
          select: (s) => s.fields('id'),
          limit: 200,
        });
        if (!drafts.length) break;
        const ids = drafts.map((d) => String(d.id));
        const { deletedCount } = await documents.deleteMany({
          filter: (f) =>
            f.and([f.number('id').in(ids), f.string('status').eq('draft')]),
        });
        if (deletedCount !== ids.length)
          throw new ApprovalFlowsError(
            'HAS_DOCUMENTS',
            'A draft changed during deletion.',
            { key },
          );
        await deleteDraftAttachments(tx, ids, ctx.options);
      }
      await ctx.options.extensions?.definitionHooks?.removing?.(tx, key);
      for (const collection of [
        COLLECTIONS.settings,
        COLLECTIONS.deliveries,
        COLLECTIONS.versions,
        COLLECTIONS.flows,
      ])
        await tx.repository(collection).deleteMany({ filter: { key } });
    });
  });
}

export async function deleteVersion(
  ctx: ManagementContext,
  key: string,
  no: number,
): Promise<void> {
  await ctx.db().transaction(async (tx) => {
    await lockFlow(tx, key);
    const flow = await ctx.flowRow(tx, key);
    const target = await ctx.versionRow(tx, key, no);
    const { id } = target;
    for (const collection of [COLLECTIONS.runs, COLLECTIONS.documents])
      if (await tx.repository(collection).exists({ filter: { versionId: id } }))
        throw new ApprovalFlowsError(
          'HAS_DOCUMENTS',
          'This version is referenced by a document or run.',
          { key, no },
        );
    if (String(flow.currentVersionId) === String(id))
      throw new ApprovalFlowsError(
        'VERSION_IS_CURRENT',
        'Use another version before deleting the current version.',
        { key, no },
      );
    await tx.repository(COLLECTIONS.versions).updateMany({
      filter: { key, parentId: id },
      values: { parentId: null },
    });
    await tx
      .repository(COLLECTIONS.versions)
      .deleteMany({ filter: { key, id } });
    ctx.options.definitions.announce(tx, target, 'deleted');
  });
}

export async function deliveries(
  ctx: ManagementContext,
  key: string,
  page: number,
  pageSize: number,
): ReturnType<typeof listDeliveries> {
  const db = ctx.db();
  await ctx.flowRow(db, key);
  return listDeliveries(db, key, page, pageSize);
}

export async function versions(
  ctx: ManagementContext,
  key: string,
  page: number,
  pageSize: number,
): Promise<{
  data: ApprovalVersionView[];
  meta: { total: number; page: number; pageSize: number; enabled: boolean };
}> {
  const db = ctx.db();
  const flow = await ctx.flowRow(db, key);
  const repository = db.repository<StoredVersion>(COLLECTIONS.versions);
  const total = await repository.count({ filter: { key } });
  const rows = await repository.findMany({
    filter: { key },
    select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
    sort: (s) => s.field('no').desc(),
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return {
    data: await versionViews(ctx, db, flow, rows, await inFlight(db, key)),
    meta: {
      total,
      page,
      pageSize,
      enabled: (await settingsRow(db, key))?.enabled ?? false,
    },
  };
}

export async function version(
  ctx: ManagementContext,
  key: string,
  no: number,
): Promise<ApprovalVersionView> {
  const db = ctx.db();
  const flow = await ctx.flowRow(db, key);
  const row = await ctx.versionRow(db, key, no);
  const [view] = await versionViews(
    ctx,
    db,
    flow,
    [row],
    await inFlight(db, key),
  );
  return view;
}

export async function versionDetail(
  ctx: ManagementContext,
  key: string,
  no: number,
  paths?: readonly string[],
): Promise<ApprovalVersionDetail> {
  const db = ctx.db();
  const view = await ctx.version(key, no);
  const version = (await ctx.options.definitions.version(
    view.id,
    db,
  )) as VersionRow;
  const env = versionEnv(version, ctx.usesScope);
  const refs = await userRefs(db, envIds(env));
  const flow = parse<Flow>(version.files['flow.json']);
  const sources = versionMap(version.files, version.compiledHooks);
  return {
    ...view,
    latestTest: (await ctx.options.extensions?.definitionHooks?.review?.(
      db,
      version,
    )) ?? {
      runId: null,
      status: 'notRun',
      revision: version.revision,
      passed: 0,
      failed: 0,
      incomplete: false,
    },
    revision: version.revision,
    hash: version.hash,
    firstUsedAt: iso(version.firstUsedAt),
    frozen: Boolean(version.firstUsedAt),
    filePaths: Object.keys(version.files).sort(),
    files: paths
      ? Object.fromEntries(
          paths.map((path) => {
            if (!Object.hasOwn(version.files, path))
              throw new ApprovalFlowsError(
                'INVALID_ARGUMENT',
                'File does not exist.',
                { field: 'paths', path },
              );
            return [path, version.files[path]];
          }),
        )
      : version.files,
    dataAccess: await hookDataAccess(sources, db),
    hookManifest: await hookManifest(sources),
    env: envView(env, refs),
    missing: flow
      ? missingEnv(flow, version.env, ctx.usesScope).map((item) => ({
          nodeKey: item.node,
          field: item.field,
        }))
      : [],
  };
}

export async function activate(
  ctx: ManagementContext,
  actor: ManagementActor,
  key: string,
  no: number,
  expectedRevision: number,
  enableFlow = true,
  reviewedTest?: string,
): Promise<ApprovalVersionView> {
  const view = await ctx.options.lock(flowLockName(key), async () => {
    const db = ctx.db();
    await ctx.flowRow(db, key);
    const row = await ctx.versionRow(db, key, no);
    const version = (await ctx.options.definitions.version(
      row.id,
      db,
    )) as VersionRow;
    if (version.revision !== expectedRevision)
      throw draftChanged(key, version.revision);
    await validateExecutable(
      ctx,
      key,
      version.files,
      version.env,
      version.compiledHooks,
    );
    const test: ApprovalTestSummary =
      (await ctx.options.extensions?.definitionHooks?.review?.(
        db,
        version,
      )) ?? {
        runId: null,
        status: 'notRun',
        revision: version.revision,
        passed: 0,
        failed: 0,
        incomplete: false,
      };
    if (reviewedTest !== undefined && reviewedTest !== testReviewKey(test))
      throw draftChanged(key, version.revision);
    await ctx.options.definitions.activateLocked(
      key,
      version,
      actor.id,
      enableFlow,
      test,
    );
    ctx.options.extensions?.definitionHooks?.activated?.(
      key,
      version.files,
      version.id,
    );
    return ctx.version(key, no);
  });
  return view;
}
