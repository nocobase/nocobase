/**
 * The skill collections: `agSkills`, their versions (`agSkillVersions`) and where they are attached
 * (`agSkillAttachments`). Only the skills domain reads or writes them.
 */
import type { DatabaseConnection, Repository } from '@nocobase/db';

import type { SkillScope } from '../../../shared/skills.js';

export interface SkillRecord {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly currentVersion: number;
  readonly createdById: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SkillVersionRecord {
  readonly id: string;
  readonly skillId: string;
  readonly version: number;
  readonly name: string;
  readonly description: string;
  readonly content: string;
  /** `ManifestEntry[]`, as stored. */
  readonly manifest: unknown;
  readonly note: string | null;
  /** The application release the content came with; null for a version saved by people or other code. */
  readonly appName: string | null;
  readonly appVersion: string | null;
  readonly contentHash: string;
  readonly createdById: string | null;
  readonly createdAt: string;
}

export interface AttachmentRecord {
  readonly id: string;
  readonly skillId: string;
  readonly scope: SkillScope;
  readonly scopeId: string;
  readonly createdAt: string;
}

export function skillsRepo(conn: DatabaseConnection): Repository<SkillRecord> {
  return conn.repository<SkillRecord>('agSkills');
}

export function versionsRepo(
  conn: DatabaseConnection,
): Repository<SkillVersionRecord> {
  return conn.repository<SkillVersionRecord>('agSkillVersions');
}

export function attachmentsRepo(
  conn: DatabaseConnection,
): Repository<AttachmentRecord> {
  return conn.repository<AttachmentRecord>('agSkillAttachments');
}

/** The skills attached to a scope, in the order they were attached. */
export async function attachedSkillIds(
  conn: DatabaseConnection,
  scope: SkillScope,
  scopeId: string,
): Promise<string[]> {
  const rows = await attachmentsRepo(conn).findMany({
    filter: { scope, scopeId },
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
  return rows.map((row) => row.skillId);
}

/** Per scope id, the skills attached, for many scopes of one kind at once. */
export async function attachedSkillIdsOf(
  conn: DatabaseConnection,
  scope: SkillScope,
  scopeIds: readonly string[],
): Promise<Map<string, string[]>> {
  const result = new Map<string, string[]>();
  if (scopeIds.length === 0) return result;
  const rows = await attachmentsRepo(conn).findMany({
    filter: (f) =>
      f.and([
        f.string('scope').eq(scope),
        f.or(scopeIds.map((id) => f.string('scopeId').eq(id))),
      ]),
    sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
  });
  for (const row of rows) {
    const list = result.get(row.scopeId) ?? [];
    list.push(row.skillId);
    result.set(row.scopeId, list);
  }
  return result;
}

/**
 * Makes `skillIds` the skills attached to the scope, keeping the order given; unknown skills are refused by the
 * caller. Returns the ids now attached.
 */
export async function replaceAttachments(
  conn: DatabaseConnection,
  scope: SkillScope,
  scopeId: string,
  skillIds: readonly string[],
  ids: () => string,
  now: string,
): Promise<string[]> {
  await attachmentsRepo(conn).deleteMany({ filter: { scope, scopeId } });
  const unique = [...new Set(skillIds)];
  // Distinct, increasing times keep the order given.
  const base = Date.parse(now);
  for (const [index, skillId] of unique.entries())
    await attachmentsRepo(conn).createOne({
      values: {
        id: ids(),
        skillId,
        scope,
        scopeId,
        createdAt: new Date(base + index).toISOString(),
      },
    });
  return unique;
}

export interface RunSkillRow {
  readonly scope: string;
  readonly scopeId: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly version: number;
  readonly hash: string | null;
}

/** Current delivery metadata in one portable query; a missing version remains visible. */
export async function runSkillRows(
  conn: DatabaseConnection,
  targets: readonly { scope: string; scopeId: string }[],
): Promise<RunSkillRow[]> {
  if (targets.length === 0) return [];
  const rows = await conn.query
    .selectFrom('agSkillAttachments as a')
    .innerJoin('agSkills as s', 's.id', 'a.skillId')
    .leftJoin('agSkillVersions as v', (join) =>
      join
        .onRef('v.skillId', '=', 's.id')
        .onRef('v.version', '=', 's.currentVersion'),
    )
    .select([
      'a.scope',
      'a.scopeId',
      'a.createdAt',
      'a.id',
      's.slug',
      's.name',
      's.description',
      's.currentVersion as version',
      'v.contentHash as hash',
    ])
    .where((eb) =>
      eb.or(
        targets.map((target) =>
          eb.and([
            eb('a.scope', '=', target.scope),
            eb('a.scopeId', '=', target.scopeId),
          ]),
        ),
      ),
    )
    .orderBy('a.createdAt')
    .orderBy('a.id')
    .execute<RunSkillRow>();
  return targets.flatMap((target) =>
    rows.filter(
      (row) => row.scope === target.scope && row.scopeId === target.scopeId,
    ),
  );
}

/** A skill with the parts of its current version a summary reads. */
export interface CurrentSkillRow extends SkillRecord {
  readonly content: string | null;
  readonly manifest: unknown;
  readonly versionCreatedById: string | null;
  readonly versionHash: string | null;
}

/**
 * Every skill, or the given ones, joined to its current version in one query: no condition per skill, so a large
 * library stays within the database's expression limits.
 */
export async function currentSkillRows(
  conn: DatabaseConnection,
  ids?: readonly string[],
): Promise<CurrentSkillRow[]> {
  if (ids?.length === 0) return [];
  let query = conn.query
    .selectFrom('agSkills as s')
    .leftJoin('agSkillVersions as v', (join) =>
      join
        .onRef('v.skillId', '=', 's.id')
        .onRef('v.version', '=', 's.currentVersion'),
    )
    .select([
      's.id',
      's.slug',
      's.name',
      's.description',
      's.currentVersion',
      's.createdById',
      's.createdAt',
      's.updatedAt',
      'v.content',
      'v.manifest',
      'v.createdById as versionCreatedById',
      'v.contentHash as versionHash',
    ]);
  if (ids) query = query.where('s.id', 'in', [...ids]);
  return query.orderBy('s.name').orderBy('s.id').execute<CurrentSkillRow>();
}
