import { scopeValues } from '../../../shared/user-scope.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { StoredEnv } from '../../compiler/model.js';
import { userRefs, type ApprovalUserRef } from '../../documents/users.js';
import type {
  ApprovalEnvView,
  ApprovalVersionView,
} from '../../../shared/management-views.js';
import { type ApprovalTestSummary } from '../../../shared/management-views.js';
import { ApprovalFlowsError } from '../../errors.js';
import { type SettingsRow, type FlowRow, type VersionRow } from '../service.js';
import {
  type ManagementContext,
  type StoredVersion,
  VERSION_SUMMARY_FIELDS,
  IN_FLIGHT,
  iso,
  notFound,
} from './shared.js';

export function envIds(env: StoredEnv): string[] {
  return [
    ...Object.values(env.scopes ?? {}).flatMap((scope) =>
      scopeValues(scope, 'users'),
    ),
    ...Object.values(env.start ?? {}).flat(),
    ...Object.values(env.nodes ?? {}).flatMap((node) =>
      Object.values(node).flat(),
    ),
  ].filter((id): id is string => typeof id === 'string');
}

export function envView(
  env: StoredEnv,
  refs: ReadonlyMap<string, ApprovalUserRef>,
): ApprovalEnvView {
  const people = (ids: readonly string[] | undefined) =>
    (ids ?? []).map((id) => refs.get(id) ?? { id, nickname: id });
  const fields = (owner: Readonly<Record<string, unknown>>) =>
    Object.fromEntries(
      Object.entries(owner).map(([field, ids]) => [
        field,
        people(ids as readonly string[]),
      ]),
    );
  return {
    ...(env.scopes
      ? {
          scopes: env.scopes,
          scopePeople: people([
            ...new Set(
              Object.values(env.scopes).flatMap((scope) =>
                scopeValues(scope, 'users'),
              ),
            ),
          ]),
        }
      : {}),
    ...(env.start ? { start: fields(env.start) } : {}),
    nodes: Object.fromEntries(
      Object.entries(env.nodes ?? {}).map(([key, node]) => [key, fields(node)]),
    ),
  };
}

export async function selectedVersion(
  ctx: ManagementContext,
  db: DatabaseConnection,
  key: string,
  no?: number,
): Promise<VersionRow> {
  const flow = await ctx.flowRow(db, key);
  const selected =
    no === undefined
      ? (flow.currentVersionId ??
        (
          await db.repository<VersionRow>(COLLECTIONS.versions).findMany({
            filter: { key },
            sort: (s) => s.field('no').desc(),
            limit: 1,
            select: (s) => s.fields('id'),
          })
        )[0]?.id)
      : (await ctx.versionRow(db, key, no)).id;
  const version =
    selected == null
      ? undefined
      : await ctx.options.definitions.version(selected, db);
  if (!version || version.key !== key)
    throw new ApprovalFlowsError(
      'VERSION_NOT_FOUND',
      'The approval version no longer exists.',
      { key, no },
    );
  return version;
}

export async function flowRow(
  db: DatabaseConnection,
  key: string,
): Promise<FlowRow> {
  const row = await db
    .repository<FlowRow>(COLLECTIONS.flows)
    .findOne({ filter: { key } });
  if (!row) throw notFound(key);
  return row;
}

export async function settingsRow(
  db: DatabaseConnection,
  key: string,
): Promise<SettingsRow | undefined> {
  return db
    .repository<SettingsRow>(COLLECTIONS.settings)
    .findOne({ filter: { key } });
}

export async function versionRow(
  db: DatabaseConnection,
  key: string,
  no: number,
): Promise<StoredVersion> {
  const row = await db.repository<StoredVersion>(COLLECTIONS.versions).findOne({
    filter: { key, no },
    select: (s) => s.fields(...VERSION_SUMMARY_FIELDS),
  });
  if (!row)
    throw new ApprovalFlowsError(
      'VERSION_NOT_FOUND',
      `Approval "${key}" has no version ${no}.`,
      { key, versionNo: no },
    );
  return row;
}

/** Running and returned documents of `key` by version id. */
export async function inFlight(
  db: DatabaseConnection,
  key?: string,
): Promise<Map<string, number>> {
  // A zero count with a key means there are only historical references.
  const counts = new Map<string, number>();
  const documents = await db
    .repository<{ versionId: string; approvalKey: string }>(
      COLLECTIONS.documents,
    )
    .groupBy({
      by: ['versionId'],
      filter: (f) =>
        key === undefined
          ? f.number('versionId').gt(0)
          : f.and([
              f.string('approvalKey').eq(key),
              f.number('versionId').gt(0),
            ]),
      aggregate: (a) => ({ total: a.count() }),
    });
  for (const doc of documents) counts.set(String(doc.versionId), 0);
  const runs = await db
    .repository<{
      versionId: string;
      approvalKey: string;
      status: string;
      latest: boolean;
    }>(COLLECTIONS.runs)
    .groupBy({
      by: ['versionId', 'latest', 'status'],
      ...(key === undefined ? {} : { filter: { approvalKey: key } }),
      aggregate: (a) => ({ total: a.count() }),
    });
  for (const run of runs) {
    const id = String(run.versionId);
    const active =
      run.latest && IN_FLIGHT.some((status) => status === run.status);
    counts.set(id, (counts.get(id) ?? 0) + (active ? Number(run.total) : 0));
  }
  return counts;
}

export async function versionDetails(
  ctx: ManagementContext,
  db: DatabaseConnection,
  rows: readonly StoredVersion[],
): Promise<{
  refs: Map<string, ApprovalUserRef>;
  metaById:
    | ReadonlyMap<string, import('../../spi.js').VersionExtensionData>
    | undefined;
}> {
  const refs = await userRefs(
    db,
    rows.map((row) => row.authorId),
  );
  const metaById =
    rows.length > 0 && ctx.options.extensions?.versionMeta
      ? await ctx.options.extensions.versionMeta.read(
          db,
          rows.map((row) => String(row.id)),
        )
      : undefined;
  return { refs, metaById };
}

export async function versionViews(
  ctx: ManagementContext,
  db: DatabaseConnection,
  flow: FlowRow,
  rows: readonly StoredVersion[],
  counts: ReadonlyMap<string, number>,
  details?: Awaited<ReturnType<typeof versionDetails>>,
): Promise<ApprovalVersionView[]> {
  const { refs, metaById } = details ?? (await versionDetails(ctx, db, rows));
  return rows.map((row) => {
    const meta = metaById?.get(String(row.id));
    return {
      id: String(row.id),
      no: row.no,
      hash: row.hash,
      revision: row.revision,
      firstUsedAt: iso(row.firstUsedAt),
      frozen: Boolean(row.firstUsedAt),
      source: row.source,
      state: row.state,
      current: String(row.id) === String(flow.currentVersionId),
      author: row.authorId ? (refs.get(row.authorId) ?? null) : null,
      viaAgent: Boolean(meta?.viaAgent ?? row.viaAgent),
      message: row.message ?? null,
      publishTest:
        (meta?.publishTest as ApprovalTestSummary | null | undefined) ??
        row.publishTest ??
        null,
      origin: row.origin ?? null,
      createdAt: iso(row.createdAt) ?? '',
      referenced: counts.has(String(row.id)),
      inFlight: counts.get(String(row.id)) ?? 0,
    };
  });
}
