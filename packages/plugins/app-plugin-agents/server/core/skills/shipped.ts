/**
 * The skills an application ships with its code, as it declares them at start (`SkillService.declareShipped`): read
 * from a directory holding one folder per skill, and what a declared skill's record says of the skill in the library.
 *
 * A skill counts as unchanged while its current content is the shipped content the library last took
 * (`appliedHash`), whoever restored it. Anything else, a new name included, is an administrator's and is never
 * overwritten; newer shipped content is then offered, until they take it or dismiss it.
 *
 * Only the newest release that declared an application's skills changes them. Instances of an older one, still running
 * or started again during a rolling upgrade, and the processes of `nocobase` commands change nothing.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import type { DatabaseConnection, Repository } from '@nocobase/db';

import type { ShippedSkill } from '../../../shared/skills.js';
import { invalid } from '../../kernel/errors.js';

/** What an application ships, declared on every start. */
export interface ShippedSkillsDeclaration {
  /** The application: `id` never changes, `name` is what people read. */
  readonly app: { readonly id: string; readonly name: string };
  /** The application's semantic version, shown beside the skill and in its history; releases are ordered by it. */
  readonly version: string;
  /** A directory with one folder per skill, each named as its skill and holding `SKILL.md` and its files. */
  readonly directory: string;
  /** The skills of `directory` to ship; every folder with a `SKILL.md` when left out. */
  readonly names?: readonly string[];
  /**
   * For an application that put its skills into the library itself before: the ids it recorded, by declared name. The
   * only way to take over a skill already there, and read only the first time a skill is declared, so that one renamed
   * or deleted since stays that way.
   */
  readonly previousIds?: Readonly<Record<string, string>>;
  /**
   * Names shipped before and no longer: a skill nobody changed is deleted with its attachments; a changed one stays as
   * the administrator's own. None of them may be declared too.
   */
  readonly retired?: readonly string[];
}

/**
 * - `installed`, `updated`, `unchanged`: the library holds the shipped content.
 * - `kept`: an administrator changed or renamed it; `deleted`: they deleted it. Both are left alone.
 * - `nameTaken`: a skill that is not the application's has the name.
 * - `retired`: the application no longer ships it, and it is gone from the library.
 * - `skipped`: nothing was looked at, because a newer release declared the application's skills before, or this process
 *   runs a `nocobase` command rather than the server.
 */
export type ShippedSkillOutcome =
  | 'installed'
  | 'updated'
  | 'unchanged'
  | 'kept'
  | 'deleted'
  | 'nameTaken'
  | 'retired'
  | 'skipped';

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
  /** Null once the application stopped shipping it. */
  readonly skillId: string | null;
  readonly appliedHash: string | null;
  readonly appliedVersion: string | null;
  readonly latestVersion: string;
  readonly latestHash: string | null;
  /** Null, as the manifest, once the skill is gone. */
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

/** The records of these skills, by skill id; every one when `skillIds` is left out. */
export async function shippedStates(
  conn: DatabaseConnection,
  skillIds?: readonly string[],
): Promise<Map<string, ShippedSkillState>> {
  if (skillIds?.length === 0) return new Map();
  const rows = await shippedRepo(conn).findMany({
    filter: (f) =>
      skillIds
        ? f.string('skillId').in([...skillIds])
        : f.string('skillId').notEmpty(),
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
  return new Map(rows.map((row) => [row.skillId ?? '', row]));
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

/**
 * Set by the `nocobase` CLI (`@nocobase/app-cli`, `runtime/command-store.ts`) in the process a command runs in, where
 * `app.start()` runs every provider as a server does. The server that `dev` and `start` run is a process of its own.
 */
const CLI_APPLICATION = Symbol.for('@nocobase/app-cli.application');

/** Whether this process runs a `nocobase` command rather than the application's server. */
export function inCommand(): boolean {
  return (globalThis as Record<symbol, unknown>)[CLI_APPLICATION] !== undefined;
}

const SEMANTIC_VERSION =
  /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/u;

/** Refuses a declaration whose values cannot be recorded, or that ships and retires the same skill. */
export function checkDeclaration(
  {
    app,
    version,
    previousIds = {},
    retired = [],
  }: Omit<ShippedSkillsDeclaration, 'directory' | 'names'>,
  declared: readonly string[],
): void {
  const limits: readonly (readonly [string, string, number])[] = [
    ['app.id', app.id, 64],
    ['app.name', app.name, 200],
    ['version', version, 64],
    ...retired.map((name) => ['retired', name, 64] as const),
    ...Object.entries(previousIds).map(
      ([name, id]) => [`previousIds.${name}`, id, 64] as const,
    ),
  ];
  for (const [field, value, max] of limits)
    if (!value.trim() || value.length > max)
      throw invalid(
        `Shipped skills: \`${field}\` must be 1 to ${max} characters.`,
        { field },
      );
  if (!SEMANTIC_VERSION.test(version))
    throw invalid(
      `Shipped skills: \`version\` must be a semantic version such as 1.2.0, not ${version}.`,
      { field: 'version' },
    );
  const both = retired.filter((name) => declared.includes(name));
  if (both.length > 0)
    throw invalid(
      `Shipped skills: ${both.join(', ')} cannot be both shipped and retired.`,
      { field: 'retired' },
    );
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
