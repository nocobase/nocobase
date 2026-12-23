/**
 * The skills an application ships with its code, as it declares them at start (`SkillService.declareShipped`): read
 * from a directory holding one folder per skill, and what a declared skill's record says of the skill in the library.
 *
 * A skill counts as unchanged while its current content is the shipped content the library last took
 * (`appliedHash`), whoever restored it. Anything else, a new name included, is an administrator's and is never
 * overwritten; newer shipped content is then offered, until they take it or dismiss it.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import type { DatabaseConnection, Repository } from '@nocobase/db';

import type { ShippedSkill } from '../../../shared/skills.js';

/** What an application ships, declared on every start. */
export interface ShippedSkillsDeclaration {
  /** The application: `id` never changes, `name` is what people read. */
  readonly app: { readonly id: string; readonly name: string };
  /** The application's version, shown beside the skill and in its history. */
  readonly version: string;
  /** A directory with one folder per skill, each named as its skill and holding `SKILL.md` and its files. */
  readonly directory: string;
  /** The skills of `directory` to ship; every folder with a `SKILL.md` when left out. */
  readonly names?: readonly string[];
  /**
   * For an application that put its skills into the library itself before: the ids it recorded, by declared name. Read
   * only the first time a skill is declared, so that one renamed or deleted since stays that way.
   */
  readonly previousIds?: Readonly<Record<string, string>>;
  /**
   * Names shipped before and no longer: a skill nobody changed is deleted with its attachments; a changed one stays as
   * the administrator's own.
   */
  readonly retired?: readonly string[];
}

/**
 * - `installed`, `updated`, `unchanged`: the library holds the shipped content.
 * - `kept`: an administrator changed or renamed it; `deleted`: they deleted it. Both are left alone.
 * - `nameTaken`: a skill that is not the application's has the name.
 * - `retired`: deleted because the application no longer ships it.
 */
export type ShippedSkillOutcome =
  | 'installed'
  | 'updated'
  | 'unchanged'
  | 'kept'
  | 'deleted'
  | 'nameTaken'
  | 'retired';

export interface ShippedSkillResult {
  readonly name: string;
  readonly outcome: ShippedSkillOutcome;
  /** The application's skill in the library, such as to attach it; null when there is none. */
  readonly skillId: string | null;
}

/** A row of `agShippedSkills`. */
export interface ShippedSkillRecord {
  readonly id: string;
  readonly appId: string;
  readonly appName: string;
  readonly name: string;
  readonly skillId: string;
  readonly appliedHash: string | null;
  readonly appliedVersion: string | null;
  readonly latestHash: string | null;
  readonly latestVersion: string | null;
  readonly latestContent: string | null;
  /** `ManifestEntry[]`, as stored. */
  readonly latestManifest: unknown;
  readonly dismissedHash: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export function shippedRepo(
  conn: DatabaseConnection,
): Repository<ShippedSkillRecord> {
  return conn.repository<ShippedSkillRecord>('agShippedSkills');
}

/** What summaries read of the records: everything but the shipped content. */
export type ShippedSkillState = Omit<
  ShippedSkillRecord,
  'latestContent' | 'latestManifest' | 'createdAt' | 'updatedAt'
>;

/** The records of the skills in the library, by skill id; every one when `skillId` is left out. */
export async function shippedStates(
  conn: DatabaseConnection,
  skillId?: string,
): Promise<Map<string, ShippedSkillState>> {
  const rows = await shippedRepo(conn).findMany({
    ...(skillId === undefined ? {} : { filter: { skillId } }),
    select: (s) =>
      s.fields(
        'id',
        'appId',
        'appName',
        'name',
        'skillId',
        'appliedHash',
        'appliedVersion',
        'latestHash',
        'latestVersion',
        'dismissedHash',
      ),
  });
  return new Map(rows.map((row) => [row.skillId, row]));
}

/** What people see of a shipped skill whose current version has `currentHash`. */
export function shippedView(
  row: ShippedSkillState | undefined,
  currentHash: string | undefined,
): ShippedSkill | null {
  if (!row) return null;
  const { latestHash, latestVersion } = row;
  const offered =
    latestHash !== null &&
    latestVersion !== null &&
    latestHash !== row.appliedHash &&
    latestHash !== row.dismissedHash &&
    latestHash !== currentHash;
  return {
    app: { id: row.appId, name: row.appName },
    version: row.appliedVersion,
    modified: currentHash !== row.appliedHash,
    update: offered ? { version: latestVersion, hash: latestHash } : null,
  };
}

export interface SkillFolder {
  readonly name: string;
  readonly markdown: string;
  readonly files: readonly {
    readonly path: string;
    readonly bytes: Uint8Array;
    readonly executable: boolean;
  }[];
}

/** The skills of a declaration's directory, by name. A named folder without a `SKILL.md` is an error. */
export async function readSkillFolders(
  directory: string,
  names?: readonly string[],
): Promise<SkillFolder[]> {
  const wanted = names
    ? [...new Set(names)]
    : (await readdir(directory, { withFileTypes: true }))
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name);
  const folders: SkillFolder[] = [];
  for (const name of wanted.sort()) {
    const root = path.join(directory, name);
    const entries = await readdir(root, {
      recursive: true,
      withFileTypes: true,
    });
    if (
      !names &&
      !entries.some(
        (entry) => entry.parentPath === root && entry.name === 'SKILL.md',
      )
    )
      continue;
    const files: SkillFolder['files'][number][] = [];
    for (const entry of entries) {
      if (!entry.isFile() || entry.name === '.DS_Store') continue;
      const file = path.join(entry.parentPath, entry.name);
      const relative = path.relative(root, file).split(path.sep).join('/');
      if (relative === 'SKILL.md') continue;
      files.push({
        path: relative,
        bytes: await readFile(file),
        executable: ((await stat(file)).mode & 0o111) !== 0,
      });
    }
    folders.push({
      name,
      markdown: await readFile(path.join(root, 'SKILL.md'), 'utf8'),
      files: files.sort((a, b) => a.path.localeCompare(b.path)),
    });
  }
  return folders;
}
