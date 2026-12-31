import {
  envUsers,
  isPeopleField,
  PEOPLE_FIELDS,
  scopeValues,
  type EnvFields,
} from '../../../shared/user-scope.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { StoredEnv } from '../../compiler/model.js';
import { userRefs, type ApprovalUserRef } from '../../documents/users.js';
import type {
  ApprovalEnvFieldsView,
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

const owners = (env: StoredEnv) => [
  ...(env.start ? [env.start] : []),
  ...Object.values(env.nodes ?? {}),
];

/** The people named by the conditions of an environment. */
const conditionIds = (env: StoredEnv): string[] => [
  ...new Set(
    owners(env).flatMap((fields) =>
      PEOPLE_FIELDS.flatMap((field) =>
        scopeValues(fields[field] ?? [], 'users'),
      ),
    ),
  ),
];

export function envIds(env: StoredEnv): string[] {
  return [
    ...conditionIds(env),
    ...owners(env).flatMap((fields) =>
      Object.keys(fields)
        .filter((name) => !isPeopleField(name))
        .flatMap((name) => envUsers(fields, name)),
    ),
  ];
}

/** The stored values with names; `defaults` are the people flow.json names by id, who need names as well. */
export function envView(
  env: StoredEnv,
  refs: ReadonlyMap<string, ApprovalUserRef>,
  defaults: readonly string[] = [],
): ApprovalEnvView {
  const people = (ids: readonly string[]) =>
    ids.map((id) => refs.get(id) ?? { id, nickname: id });
  const fields = (owner: EnvFields): ApprovalEnvFieldsView =>
    Object.fromEntries(
      Object.keys(owner).map((name) => [
        name,
        isPeopleField(name) ? owner[name] : people(envUsers(owner, name)),
      ]),
    );
  const named = [...new Set([...conditionIds(env), ...defaults])];
  return {
    ...(named.length ? { scopePeople: people(named) } : {}),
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

/** For each copy that still has the definition it was copied with, the number of the version it was copied from. */
async function copiedFrom(
  db: DatabaseConnection,
  rows: readonly StoredVersion[],
): Promise<Map<string, number>> {
  const copies = rows.filter((row) => row.source === 'copy' && row.parentId);
  const known = new Map(rows.map((row) => [String(row.id), row]));
  const parents = new Map<string, Pick<StoredVersion, 'no' | 'hash'>>(known);
  const absent = [...new Set(copies.map((row) => String(row.parentId)))].filter(
    (id) => !known.has(id),
  );
  if (absent.length)
    for (const row of await db
      .repository<StoredVersion>(COLLECTIONS.versions)
      .findMany({
        filter: (f) => f.number('id').in(absent),
        select: (s) => s.fields('id', 'no', 'hash'),
      }))
      parents.set(String(row.id), row);
  return new Map(
    copies.flatMap((row) => {
      const parent = parents.get(String(row.parentId));
      return parent?.hash === row.hash
        ? [[String(row.id), parent.no] as const]
        : [];
    }),
  );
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
  const origins = await copiedFrom(db, rows);
  return rows.map((row) => {
    const sameDefinitionAs = origins.get(String(row.id));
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
      ...(sameDefinitionAs === undefined ? {} : { sameDefinitionAs }),
    };
  });
}
