/**
 * The skill library: skills in the open Agent Skills format, every save a new version, the latest one always the one
 * runs get. An older version can be compared and restored (as a new version). Skills are team defaults, and
 * defaults to a working directory or a scope the application registers. Who may change skills is the route's concern;
 * the service checks only the values.
 *
 * A skill is named and described by its `SKILL.md` front matter alone, checked against the Agent Skills specification
 * on every create, save, restore and import (`parseSkillMarkdown`), with each problem's field and reason in the error.
 * Its `name` is the skill's slug: a save that changes it renames the skill, refused when another skill has that name.
 * Runs claimed afterwards get it under the new name; a run already given the skill reads its version by hash.
 *
 * A version keeps its `SKILL.md` body in its row and lists its files in a manifest (`ManifestEntry`): each file's bytes
 * are a blob stored once per content (`blobs.ts`). A save resolves its files to blobs before its transaction; a runner's
 * bundle and an online run's snapshot are assembled from blobs and kept in memory by the version's hash. A skill moves
 * as a zip in the Agent Skills layout (`importArchive`, `exportArchive`).
 *
 * An application ships skills with its code by declaring them at start (`declareShipped`, `shipped.ts`): new ones are
 * added, unchanged ones follow the application's release, and what an administrator changed, renamed or deleted stays.
 */
import {
  compareVersions,
  RUNNER_ROUTES,
  routePath,
  type RunSkill,
  type SkillBundle,
} from '@nocobase/agent-protocol';
import {
  isUniqueConstraintViolation,
  type DatabaseConnection,
} from '@nocobase/db';
import { z } from 'zod';

import {
  GLOBAL_SKILL_TARGET,
  SKILL_CONTENT_MAX_BYTES,
  SKILL_FILE_MAX_BYTES,
  SKILL_MAX_BYTES,
  SKILL_MAX_FILES,
  SKILL_UPLOAD_MAX_BYTES,
  formatBytes,
  isSkillScript,
  parseSkillMarkdown,
  skillFilePathProblem,
  type Skill,
  type SkillAttachment,
  type SkillDetail,
  type SkillFileEntry,
  type SkillFileInput,
  type SkillFrontMatterProblem,
  type SkillImport,
  type SkillInput,
  type SkillSave,
  type SkillScope,
  type SkillShippedUpdate,
  type SkillUpload,
  type SkillVersion,
  type SkillVersionDetail,
} from '../../../shared/skills.js';
import type { Clock } from '../../kernel/clock.js';
import {
  invalid,
  notFound,
  precondition,
  ProtocolError,
} from '../../kernel/errors.js';
import type { IdSource } from '../../kernel/ids.js';
import type { People } from '../../kernel/people.js';
import type { TxRunner } from '../../kernel/tx.js';
import { SizedCache, sha256, type SkillBlobs } from './blobs.js';
import {
  bundleFiles,
  deliveredMarkdown,
  toBundle,
  versionHash,
  type ManifestEntry,
} from './bundle.js';
import {
  attachedSkillIds,
  attachmentsRepo,
  currentSkillRows,
  replaceAttachments,
  runSkillRows,
  type RunSkillRow,
  skillsRepo,
  versionsRepo,
  type SkillRecord,
  type SkillVersionRecord,
} from './skill.store.js';
import {
  checkDeclaration,
  inCommand,
  readSkillFolders,
  shippedRepo,
  shippedStates,
  shippedView,
  type ShippedSkillOutcome,
  type ShippedSkillRecord,
  type ShippedSkillResult,
  type ShippedSkillsDeclaration,
  type ShippedSkillState,
  type SkillFolder,
} from './shipped.js';
import {
  readZip,
  writeZip,
  ZipError,
  ZipTooLargeError,
  type ZipEntry,
} from './zip.js';

const HASH = /^[0-9a-f]{64}$/u;

const FileSchema = z
  .strictObject({
    path: z.string().max(255),
    content: z.string().optional(),
    hash: z.string().regex(HASH).optional(),
    executable: z.boolean().optional(),
  })
  .refine(
    (file) => (file.content === undefined) !== (file.hash === undefined),
    'Give a file its content or the hash of stored content, not both.',
  );

const contentField = z.string().meta({
  description:
    "SKILL.md: YAML front matter with `name` (the skill's directory: 1–64 lower-case letters, digits and single hyphens) and `description` (1–1024 characters), optionally `license`, `compatibility`, `metadata` and `allowed-tools`, then the Markdown body.",
});

export const SkillInputSchema: z.ZodType<SkillInput> = z.strictObject({
  content: contentField,
  files: z
    .array(FileSchema)
    .optional()
    .describe('The files to include, with their relative paths and content.'),
});

function revisionConflict(current: number): Error {
  return new ProtocolError(
    'REVISION_CONFLICT',
    'The skill was changed by someone else since you opened it. Reload it to see what changed, then make your change again.',
    { revision: current },
  );
}

export const SkillSaveSchema: z.ZodType<SkillSave> = z.strictObject({
  content: contentField,
  files: z
    .array(FileSchema)
    .describe('The files to include, with their relative paths and content.'),
  note: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .describe('A note explaining this change.'),
  expectedRevision: z
    .number()
    .int()
    .min(1)
    .describe('The revision last read; reject if the record has changed.'),
});

export const SkillImportSchema: z.ZodType<SkillImport> = z.strictObject({
  archive: z.string().regex(HASH),
  skillId: z
    .string()
    .min(1)
    .max(64)
    .optional()
    .describe('The skill identifier.'),
  expectedRevision: z
    .number()
    .int()
    .min(1)
    .optional()
    .describe('The revision last read; reject if the record has changed.'),
  note: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .describe('A note explaining this change.'),
});

export const SkillIdsSchema: z.ZodType<{ readonly skillIds: string[] }> =
  z.strictObject({
    skillIds: z
      .array(z.string().min(1).max(64))
      .max(100)
      .describe('Skill identifiers to attach.'),
  });

export const SkillApplyUpdateSchema: z.ZodType<{
  readonly hash: string;
  readonly expectedRevision: number;
}> = z.strictObject({
  hash: z
    .string()
    .regex(HASH)
    .describe('The `shipped.update.hash` that was reviewed.'),
  expectedRevision: z
    .number()
    .int()
    .min(1)
    .describe('The revision last read; reject if the record has changed.'),
});

export const SkillDismissUpdateSchema: z.ZodType<{ readonly hash: string }> =
  z.strictObject({
    hash: z
      .string()
      .regex(HASH)
      .describe('The `shipped.update.hash` to stop offering.'),
  });

/** A scope and its id: where skills are attached. */
export interface SkillTarget {
  readonly scope: SkillScope;
  readonly scopeId: string;
}

export interface SkillService {
  /** Every skill, or only those with these ids (unknown ids are left out): three queries whatever their number. */
  list(ids?: readonly string[]): Promise<Skill[]>;
  get(id: string): Promise<SkillDetail>;
  create(userId: string | null, input: SkillInput): Promise<SkillDetail>;
  /**
   * A new version with everything given, when the skill is still at `save.expectedRevision` (its revision is its
   * current version): 409 `REVISION_CONFLICT` with the current `metadata.revision` otherwise.
   */
  save(
    id: string,
    userId: string | null,
    save: SkillSave,
  ): Promise<SkillDetail>;
  remove(id: string): Promise<void>;
  versions(id: string): Promise<SkillVersion[]>;
  version(id: string, version: number): Promise<SkillVersionDetail>;
  /** `version` becomes current again, as a new version, when the skill is still at `expectedRevision`. */
  restore(
    id: string,
    version: number,
    userId: string | null,
    expectedRevision: number,
  ): Promise<SkillDetail>;
  validateIds(
    conn: DatabaseConnection,
    skillIds: readonly string[],
  ): Promise<string[]>;
  attached(target: SkillTarget): Promise<string[]>;
  /** Makes `skillIds` the skills attached to the target; unknown ids are refused. */
  attach(
    target: SkillTarget,
    skillIds: readonly string[],
    conn?: DatabaseConnection,
  ): Promise<string[]>;
  /**
   * For a claim: the latest version of every skill attached to `targets`, each once. Where two skills share a slug,
   * the later target wins.
   */
  forRun(
    conn: DatabaseConnection,
    targets: readonly SkillTarget[],
    runId: string,
  ): Promise<RunSkill[]>;
  /** Read-only delivery metadata for a batch of admission checks; no bundle bodies are loaded. */
  admissionMetadata(
    conn: DatabaseConnection,
    targets: readonly SkillTarget[],
  ): Promise<RunSkillRow[]>;
  /** One of a run's skills, as the runner fetches it: assembled from its blobs, cached by its version's hash. */
  bundle(conn: DatabaseConnection, slug: string): Promise<SkillBundle>;
  /** Stores a file or a zip to import, before the save or import that names it (`SkillUpload.id`). */
  upload(bytes: Uint8Array): Promise<SkillUpload>;
  /** A file of a version, as it is stored. */
  file(
    id: string,
    version: number,
    path: string,
  ): Promise<{ readonly path: string; readonly bytes: Uint8Array }>;
  /** A version (the current one by default) as a zip in the Agent Skills layout: `<slug>/SKILL.md` and its files. */
  exportArchive(
    id: string,
    version?: number,
  ): Promise<{ readonly filename: string; readonly bytes: Uint8Array }>;
  /** A zip in the Agent Skills layout as a new skill, or as a new version of `input.skillId`. */
  importArchive(
    userId: string | null,
    input: SkillImport,
  ): Promise<SkillDetail>;
  /**
   * A version of one of a run's skills, as an online run reads it: `SKILL.md` and its files, text read, by the
   * version's hash (`RunSkill.hash`); kept in memory, least recently used out first.
   */
  snapshot(slug: string, hash: string): Promise<SkillSnapshot>;
  /**
   * Declares the skills an application ships, on every start: adds the new ones, brings the unchanged ones to the
   * shipped content, and leaves what an administrator changed, renamed or deleted. Writes nothing when neither the
   * release nor its skills changed, when a newer release declared them before, or in the process of a `nocobase`
   * command. Throws when the declaration, the directory or a skill in it is not usable, before anything is written.
   */
  declareShipped(
    declaration: ShippedSkillsDeclaration,
  ): Promise<ShippedSkillResult[]>;
  /** The newer content the application ships for a skill that was changed, to compare; 404 when none is offered. */
  shippedUpdate(id: string): Promise<SkillShippedUpdate>;
  /** Takes the offered content (`hash`) as a new version, its name included. */
  applyShippedUpdate(
    id: string,
    userId: string | null,
    input: { readonly hash: string; readonly expectedRevision: number },
  ): Promise<SkillDetail>;
  /** Keeps the skill as it is: this content (`hash`) is not offered again, a later release's is. */
  dismissShippedUpdate(id: string, hash: string): Promise<SkillDetail>;
  /** Deletes stored contents no version names, last used more than `graceMs` ago; the number deleted. */
  collectGarbage(graceMs: number): Promise<number>;
}

/** A skill version as an online run's sandbox mounts it. */
export interface SkillSnapshot {
  readonly slug: string;
  readonly hash: string;
  /** `SKILL.md` as delivered, with its front matter. */
  readonly markdown: string;
  readonly files: readonly {
    readonly path: string;
    readonly size: number;
    readonly executable: boolean;
    /** The text; null for a binary file. */
    readonly text: string | null;
  }[];
}

export interface SkillServiceDeps {
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
  readonly people: People;
  readonly blobs: SkillBlobs;
}

const ManifestSchema = z.array(
  z.object({
    path: z.string(),
    blobHash: z.string(),
    size: z.number(),
    executable: z.boolean(),
    text: z.boolean(),
  }),
);

function manifestOf(value: unknown): ManifestEntry[] {
  const parsed = ManifestSchema.safeParse(
    typeof value === 'string' ? (JSON.parse(value) as unknown) : value,
  );
  return parsed.success ? parsed.data : [];
}

/** A `SKILL.md` refused: the first problem in the message, each with its field and reason in `problems`. */
function frontMatterInvalid(
  problems: readonly SkillFrontMatterProblem[],
): ProtocolError {
  const [first] = problems;
  return invalid(`SKILL.md: ${first?.message ?? 'invalid front matter.'}`, {
    field: first?.field,
    reason: first?.reason,
    problems: problems.map((item) => ({ ...item })),
  });
}

const nameMismatch = (name: string, folder: string): ProtocolError =>
  frontMatterInvalid([
    {
      field: 'name',
      reason: 'mismatch',
      message: `The front matter's name ${name} is not the name of the folder holding it, ${folder}.`,
    },
  ]);

const appOf = (
  row: Pick<SkillVersionRecord, 'appName' | 'appVersion'>,
): SkillVersion['app'] =>
  row.appName && row.appVersion
    ? { name: row.appName, version: row.appVersion }
    : null;

/** A `SKILL.md` that may be saved, with what its front matter says. */
interface CheckedSkill {
  readonly content: string;
  readonly name: string;
  readonly description: string;
}

function checkedSkill(content: string): CheckedSkill {
  if (Buffer.byteLength(content, 'utf8') > SKILL_CONTENT_MAX_BYTES)
    throw invalid(
      `SKILL.md is larger than ${formatBytes(SKILL_CONTENT_MAX_BYTES)}.`,
      { field: 'content', reason: 'tooLarge' },
    );
  const parsed = parseSkillMarkdown(content);
  const { name, description } = parsed.frontMatter;
  if (parsed.problems.length > 0 || !name || !description)
    throw frontMatterInvalid(parsed.problems);
  return { content, name, description };
}

const tooLarge = (path: string): ProtocolError =>
  invalid(`${path} is larger than ${formatBytes(SKILL_FILE_MAX_BYTES)}.`, {
    path,
    reason: 'tooLarge',
  });

const tooManyFiles = (): ProtocolError =>
  invalid(`A skill holds at most ${SKILL_MAX_FILES} files.`, {
    reason: 'SKILL_TOO_MANY_FILES',
  });

/** Refuses files over the limits or at paths a skill cannot hold; their paths as they are stored. */
function checkFiles(
  files: readonly { readonly path: string; readonly size: number }[],
  content: string,
): string[] {
  if (files.length > SKILL_MAX_FILES) throw tooManyFiles();
  const paths: string[] = [];
  let total = Buffer.byteLength(content, 'utf8');
  for (const file of files) {
    const path = file.path.trim();
    const problem = skillFilePathProblem(path, paths);
    if (problem)
      throw invalid(`The file path ${path || '(empty)'} is ${problem}.`, {
        path,
        reason: problem,
      });
    if (file.size > SKILL_FILE_MAX_BYTES) throw tooLarge(path);
    paths.push(path);
    total += file.size;
  }
  if (total > SKILL_MAX_BYTES)
    throw invalid(
      `A skill holds at most ${formatBytes(SKILL_MAX_BYTES)} in all.`,
      { reason: 'SKILL_TOO_LARGE' },
    );
  return paths;
}

/** The zip's skill: its `SKILL.md` and files, from its root or its single top folder. */
function skillOfArchive(entries: readonly ZipEntry[]): {
  readonly folder: string | null;
  readonly markdown: string;
  readonly files: readonly ZipEntry[];
} {
  const kept = entries.filter(
    (entry) =>
      !entry.name.startsWith('__MACOSX/') &&
      !entry.name.split('/').some((part) => part === '.DS_Store'),
  );
  const root = kept.find((entry) => entry.name === 'SKILL.md');
  let folder: string | null = null;
  let prefix = '';
  if (!root) {
    const tops = new Set(kept.map((entry) => entry.name.split('/')[0]));
    const [top] = [...tops];
    if (
      tops.size !== 1 ||
      !top ||
      !kept.some((entry) => entry.name === `${top}/SKILL.md`)
    )
      throw invalid(
        'The archive has no SKILL.md at its root or in its single top folder.',
        { reason: 'SKILL_FILE_MISSING' },
      );
    folder = top;
    prefix = `${top}/`;
  }
  const markdown = kept.find((entry) => entry.name === `${prefix}SKILL.md`)!;
  return {
    folder,
    markdown: Buffer.from(markdown.bytes).toString('utf8'),
    files: kept
      .filter((entry) => entry !== markdown)
      .map((entry) => ({ ...entry, name: entry.name.slice(prefix.length) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function createSkillService(deps: SkillServiceDeps): SkillService {
  const { tx, ids, clock, people, blobs } = deps;
  // Bundles and snapshots of versions, by version hash.
  const bundles = new SizedCache<SkillBundle>(64 * 1024 * 1024);
  const snapshots = new SizedCache<SkillSnapshot>(32 * 1024 * 1024);

  /**
   * The manifest of `inputs`: text stored as blobs, hashes checked against what is stored, within the limits. Blobs
   * are stored outside the save's transaction (`blobs.store`); a save that fails leaves them to the collector.
   */
  const manifestFor = async (
    inputs: readonly SkillFileInput[],
    content: string,
  ): Promise<ManifestEntry[]> => {
    if (inputs.length > SKILL_MAX_FILES) throw tooManyFiles();
    const stored = await blobs.info(
      tx.read(),
      inputs.flatMap((file) => (file.hash ? [file.hash] : [])),
    );
    const planned = inputs.map((file) => {
      if (file.hash === undefined) {
        const bytes = Buffer.from(file.content ?? '', 'utf8');
        return { ...file, size: bytes.length, blob: null, bytes };
      }
      const blob = stored.get(file.hash);
      if (!blob)
        throw invalid(
          `The content of ${file.path} is not stored; upload it first.`,
          { path: file.path, reason: 'unknownContent' },
        );
      return { ...file, size: blob.size, blob, bytes: null };
    });
    const paths = checkFiles(planned, content);
    const manifest: ManifestEntry[] = [];
    for (const [index, file] of planned.entries()) {
      const blob = file.blob ?? (await blobs.store(file.bytes));
      manifest.push({
        path: paths[index],
        blobHash: blob.hash,
        size: blob.size,
        executable: file.executable ?? false,
        text: blob.text,
      });
    }
    return manifest;
  };

  /** The files of a manifest as people read them: text files with their text. */
  const entriesOf = async (
    manifest: readonly ManifestEntry[],
  ): Promise<SkillFileEntry[]> => {
    const entries: SkillFileEntry[] = [];
    for (const entry of manifest)
      entries.push({
        path: entry.path,
        hash: entry.blobHash,
        size: entry.size,
        executable: entry.executable,
        content: entry.text
          ? Buffer.from(await blobs.read(entry.blobHash)).toString('utf8')
          : null,
      });
    return entries;
  };

  const sizeOf = (content: string, manifest: readonly ManifestEntry[]) =>
    manifest.reduce(
      (sum, entry) => sum + entry.size,
      Buffer.byteLength(content, 'utf8'),
    );

  const requireSkill = async (
    conn: DatabaseConnection,
    id: string,
  ): Promise<SkillRecord> => {
    const skill = await skillsRepo(conn).findOne({ filter: { id } });
    if (!skill) throw notFound('Skill');
    return skill;
  };

  const versionOf = async (
    conn: DatabaseConnection,
    skillId: string,
    version: number,
  ): Promise<SkillVersionRecord> => {
    const record = await versionsRepo(conn).findOne({
      filter: { skillId, version },
    });
    if (!record) throw notFound('Skill version');
    return record;
  };

  const summary = (
    skill: SkillRecord,
    current:
      | Pick<
          SkillVersionRecord,
          'content' | 'manifest' | 'createdById' | 'contentHash'
        >
      | undefined,
    shipped: ShippedSkillState | undefined,
  ): Skill => {
    const manifest = manifestOf(current?.manifest);
    const scripts = manifest
      .filter((entry) => isSkillScript(entry))
      .map((entry) => entry.path)
      .sort((a, b) => a.localeCompare(b));
    const frontMatter = current
      ? parseSkillMarkdown(current.content).frontMatter
      : {};
    return {
      id: skill.id,
      slug: skill.slug,
      name: skill.name,
      description: skill.description,
      compatibility: frontMatter.compatibility ?? null,
      metadata: frontMatter.metadata ?? {},
      version: Number(skill.currentVersion),
      fileCount: manifest.length,
      size: current ? sizeOf(current.content, manifest) : 0,
      scriptCount: scripts.length,
      scripts,
      createdById: skill.createdById,
      updatedById: current?.createdById ?? null,
      createdAt: skill.createdAt,
      updatedAt: skill.updatedAt,
      shipped: shippedView(shipped, current?.contentHash),
    };
  };

  const detail = async (
    conn: DatabaseConnection,
    id: string,
  ): Promise<SkillDetail> => {
    const skill = await requireSkill(conn, id);
    const current = await versionOf(conn, id, Number(skill.currentVersion));
    const rows = await attachmentsRepo(conn).findMany({
      filter: (f) =>
        f.and([f.string('skillId').eq(id), f.string('scope').ne('agent')]),
      sort: (sort) => [
        sort.field('scope').asc(),
        sort.field('createdAt').asc(),
      ],
    });
    const attachments: SkillAttachment[] = [];
    for (const row of rows) {
      attachments.push({ scope: row.scope, scopeId: row.scopeId, name: null });
    }
    return {
      ...summary(skill, current, (await shippedStates(conn, [id])).get(id)),
      content: deliveredMarkdown(
        skill.slug,
        current.description,
        current.content,
      ),
      files: await entriesOf(manifestOf(current.manifest)),
      attachments,
    };
  };

  /**
   * Writes version `version` of the skill and makes it current, under its front matter's name (the slug, which a save
   * may change); refused as a revision conflict when another save made a version since the skill was read
   * (`version - 1` is no longer current), and when another skill has the name.
   */
  const writeVersion = async (
    conn: DatabaseConnection,
    skillId: string,
    version: number,
    values: CheckedSkill & {
      readonly manifest: readonly ManifestEntry[];
      readonly note: string | null;
      /** The application release the content came with. */
      readonly app?: { readonly name: string; readonly version: string };
    },
    userId: string | null,
    now: string,
  ): Promise<void> => {
    await requireFreeName(conn, values.name, skillId);
    await versionsRepo(conn).createOne({
      values: {
        id: ids.next(),
        skillId,
        version,
        name: values.name,
        description: values.description,
        content: values.content,
        manifest: values.manifest.map((entry) => ({ ...entry })),
        note: values.note,
        appName: values.app?.name ?? null,
        appVersion: values.app?.version ?? null,
        contentHash: versionHash(
          deliveredMarkdown(values.name, values.description, values.content),
          values.manifest,
        ),
        createdById: userId,
        createdAt: now,
      },
    });
    await blobs.touch(
      conn,
      values.manifest.map((entry) => entry.blobHash),
    );
    const { updatedCount } = await skillsRepo(conn).updateMany({
      filter: { id: skillId, currentVersion: version - 1 },
      values: {
        slug: values.name,
        name: values.name,
        description: values.description,
        currentVersion: version,
        updatedAt: now,
      },
    });
    if (updatedCount === 0 && version > 1)
      throw revisionConflict(
        Number((await requireSkill(conn, skillId)).currentVersion),
      );
  };

  /** Refuses a change made against a revision the skill has left. */
  const requireRevision = (skill: SkillRecord, expected: number): void => {
    const current = Number(skill.currentVersion);
    if (expected !== current) throw revisionConflict(current);
  };

  /** Refuses a name another skill has (`taken`, on the field `name`). */
  async function requireFreeName(
    conn: DatabaseConnection,
    name: string,
    skillId: string | null,
  ): Promise<void> {
    const other = await skillsRepo(conn).findOne({ filter: { slug: name } });
    if (other && other.id !== skillId)
      throw frontMatterInvalid([
        {
          field: 'name',
          reason: 'taken',
          message: `Another skill is named ${name}; choose another \`name\`.`,
        },
      ]);
  }

  const validateIds = async (
    conn: DatabaseConnection,
    skillIds: readonly string[],
  ): Promise<string[]> => {
    const unique = [...new Set(skillIds)];
    if (unique.length > 0) {
      const found = await skillsRepo(conn).findMany({
        filter: (f) => f.or(unique.map((id) => f.string('id').eq(id))),
      });
      if (found.length !== unique.length)
        throw invalid('Some of the skills do not exist.', {
          skillIds: unique.filter((id) => !found.some((s) => s.id === id)),
        });
    }
    return unique;
  };

  const attachIn = async (
    conn: DatabaseConnection,
    target: SkillTarget,
    skillIds: readonly string[],
  ): Promise<string[]> => {
    checkSkillTarget(target);
    const unique = await validateIds(conn, skillIds);
    return replaceAttachments(
      conn,
      target.scope,
      target.scopeId,
      unique,
      () => ids.next(),
      clock.now().toISOString(),
    );
  };

  /** A new skill at version 1; its id. */
  const insertSkill = async (
    conn: DatabaseConnection,
    values: Parameters<typeof writeVersion>[3],
    userId: string | null,
  ): Promise<string> => {
    const now = clock.now().toISOString();
    const id = ids.next();
    await requireFreeName(conn, values.name, null);
    await skillsRepo(conn).createOne({
      values: {
        id,
        slug: values.name,
        name: values.name,
        description: values.description,
        currentVersion: 1,
        createdById: userId,
        createdAt: now,
        updatedAt: now,
      },
    });
    await writeVersion(conn, id, 1, values, userId, now);
    return id;
  };

  const removeSkill = async (
    conn: DatabaseConnection,
    id: string,
  ): Promise<void> => {
    await attachmentsRepo(conn).deleteMany({ filter: { skillId: id } });
    await versionsRepo(conn).deleteMany({ filter: { skillId: id } });
    await skillsRepo(conn).deleteMany({ filter: { id } });
    // An application's record outlives its skill, but what it would be updated to is no longer kept.
    await shippedRepo(conn).updateMany({
      filter: { skillId: id },
      values: { latestContent: null, latestManifest: null },
    });
  };

  const createWith = async (
    userId: string | null,
    input: SkillInput,
    note: string | null = null,
  ): Promise<SkillDetail> => {
    const checked = checkedSkill(input.content);
    await requireFreeName(tx.read(), checked.name, null);
    const manifest = await manifestFor(input.files ?? [], checked.content);
    return tx.run(async ({ conn }) =>
      detail(
        conn,
        await insertSkill(conn, { ...checked, manifest, note }, userId),
      ),
    );
  };

  const saveWith = async (
    id: string,
    userId: string | null,
    save: SkillSave,
  ): Promise<SkillDetail> => {
    const checked = checkedSkill(save.content);
    requireRevision(await requireSkill(tx.read(), id), save.expectedRevision);
    await requireFreeName(tx.read(), checked.name, id);
    const manifest = await manifestFor(save.files, checked.content);
    return tx.run(async ({ conn }) => {
      const skill = await requireSkill(conn, id);
      requireRevision(skill, save.expectedRevision);
      await writeVersion(
        conn,
        id,
        Number(skill.currentVersion) + 1,
        { ...checked, manifest, note: save.note ?? null },
        userId,
        clock.now().toISOString(),
      );
      return detail(conn, id);
    });
  };

  type ShippedClaim = Pick<ShippedSkillRecord, 'appliedHash'> & {
    readonly skillId: string;
  };

  /**
   * The library's skill a declared name stands for before it is on record: only the one the application recorded itself
   * (`previousId`), whose last content no person saved is what it took. Any other skill of the name is someone else's.
   */
  const claimShipped = async (
    conn: DatabaseConnection,
    appId: string,
    name: string,
    previousId: string | undefined,
  ): Promise<ShippedClaim | 'nameTaken' | null> => {
    if (previousId === undefined) {
      const other = await skillsRepo(conn).findOne({ filter: { slug: name } });
      if (!other) return null;
      // Another instance starting beside this one may have added it since the record was looked for.
      if (
        await shippedRepo(conn).findOne({
          filter: { appId, name, skillId: other.id },
        })
      )
        throw revisionConflict(Number(other.currentVersion));
      return 'nameTaken';
    }
    const skill = await skillsRepo(conn).findOne({
      filter: { id: previousId },
    });
    if (!skill) return { skillId: previousId, appliedHash: null };
    if (await shippedRepo(conn).findOne({ filter: { skillId: skill.id } }))
      return 'nameTaken';
    const [own] = await versionsRepo(conn).findMany({
      filter: (f) =>
        f.and([
          f.string('skillId').eq(skill.id),
          f.string('createdById').empty(),
        ]),
      select: (s) => s.fields('contentHash'),
      sort: (s) => s.field('version').desc(),
      limit: 1,
    });
    return own
      ? { skillId: skill.id, appliedHash: own.contentHash }
      : 'nameTaken';
  };

  const currentOf = async (conn: DatabaseConnection, skillId: string) => {
    const skill = await skillsRepo(conn).findOne({ filter: { id: skillId } });
    if (!skill) return null;
    const { contentHash } = await versionOf(
      conn,
      skillId,
      Number(skill.currentVersion),
    );
    return { version: Number(skill.currentVersion), hash: contentHash };
  };

  /**
   * Writes the record of a declared name, new when there was no `row`. A release that declared it since `row` was read
   * makes it a conflict, so that an older one never undoes it.
   */
  const recordShipped = async (
    conn: DatabaseConnection,
    { app, version }: ShippedSkillsDeclaration,
    name: string,
    row: ShippedSkillRecord | undefined,
    values: Partial<Omit<ShippedSkillRecord, 'latestManifest'>> & {
      readonly latestManifest: ManifestEntry[] | null;
    },
  ): Promise<void> => {
    const now = clock.now().toISOString();
    const written = {
      ...values,
      appName: app.name,
      latestVersion: version,
      updatedAt: now,
    };
    if (!row) {
      await shippedRepo(conn).createOne({
        values: {
          id: ids.next(),
          appId: app.id,
          name,
          createdAt: now,
          ...written,
        },
      });
      return;
    }
    const { updatedCount } = await shippedRepo(conn).updateMany({
      filter: { id: row.id, latestVersion: row.latestVersion },
      values: written,
    });
    if (updatedCount === 0) throw revisionConflict(0);
  };

  /** The answer for a skill a newer release declared while this one was starting. */
  const skippedIn = async (
    conn: DatabaseConnection,
    { name, skillId }: ShippedSkillRecord,
  ): Promise<ShippedSkillResult> => ({
    name,
    outcome: 'skipped',
    skillId: skillId && (await currentOf(conn, skillId)) ? skillId : null,
  });

  const shipOne = async (
    declaration: ShippedSkillsDeclaration,
    folder: SkillFolder & { readonly checked: CheckedSkill },
  ): Promise<ShippedSkillResult> => {
    const { app, version } = declaration;
    const { name, checked } = folder;
    const planned = folder.files.map((file) => ({
      path: file.path,
      blobHash: sha256(file.bytes),
      executable: file.executable,
    }));
    const hash = versionHash(checked.content, planned);
    const recordOf = (conn: DatabaseConnection) =>
      shippedRepo(conn).findOne({ filter: { appId: app.id, name } });
    // A skill retired before is declared anew, by its name alone.
    const claimOf = (
      conn: DatabaseConnection,
      row: ShippedSkillRecord | undefined,
    ): Promise<ShippedClaim | 'nameTaken' | null> =>
      row?.skillId
        ? Promise.resolve({
            skillId: row.skillId,
            appliedHash: row.appliedHash,
          })
        : claimShipped(
            conn,
            app.id,
            name,
            row ? undefined : declaration.previousIds?.[name],
          );

    const known = await recordOf(tx.read());
    const found = await claimOf(tx.read(), known);
    if (found === 'nameTaken') return { name, outcome: found, skillId: null };
    if (
      known &&
      found &&
      known.latestHash === hash &&
      known.appName === app.name &&
      compareVersions(version, known.latestVersion) === 0
    ) {
      const current = await currentOf(tx.read(), found.skillId);
      if (!current) {
        if (known.latestContent === null)
          return { name, outcome: 'deleted', skillId: null };
      } else if (current.hash === hash) {
        if (found.appliedHash === hash)
          return { name, outcome: 'unchanged', skillId: found.skillId };
      } else if (current.hash !== found.appliedHash)
        return { name, outcome: 'kept', skillId: found.skillId };
    }
    // Something may be written: the files first, outside the transaction, as every save does.
    for (const file of folder.files) await blobs.store(file.bytes);
    const manifest = await manifestFor(
      planned.map((file) => ({
        path: file.path,
        hash: file.blobHash,
        executable: file.executable,
      })),
      checked.content,
    );
    return tx.run(async ({ conn }) => {
      const row = await recordOf(conn);
      if (row && compareVersions(version, row.latestVersion) < 0)
        return skippedIn(conn, row);
      const claim = await claimOf(conn, row);
      if (claim === 'nameTaken') return { name, outcome: claim, skillId: null };
      const content = {
        ...checked,
        manifest,
        note: null,
        app: { name: app.name, version },
      };
      let skillId = claim?.skillId ?? '';
      let outcome: ShippedSkillOutcome;
      if (!claim) {
        outcome = 'installed';
        skillId = await insertSkill(conn, content, null);
      } else {
        const current = await currentOf(conn, skillId);
        if (!current) outcome = 'deleted';
        else if (current.hash === hash) outcome = 'unchanged';
        else if (current.hash === claim.appliedHash) {
          outcome = 'updated';
          await writeVersion(
            conn,
            skillId,
            current.version + 1,
            content,
            null,
            clock.now().toISOString(),
          );
        } else outcome = 'kept';
      }
      const holds = outcome !== 'deleted' && outcome !== 'kept';
      const gone = outcome === 'deleted';
      await recordShipped(conn, declaration, name, row, {
        skillId,
        // The release that brought the content, not every later one that ships the same.
        ...(holds && !(row?.appliedHash === hash && row.appliedVersion)
          ? { appliedHash: hash, appliedVersion: version }
          : row
            ? {}
            : { appliedHash: claim?.appliedHash ?? null }),
        latestHash: hash,
        latestContent: gone ? null : checked.content,
        latestManifest: gone ? null : manifest.map((entry) => ({ ...entry })),
      });
      return { name, outcome, skillId: gone ? null : skillId };
    });
  };

  /**
   * A skill no longer shipped: gone when nobody changed it, else no longer the application's. Its record stays, without
   * a skill, so that an older release does not add it again.
   */
  const retireOne = (
    declaration: ShippedSkillsDeclaration,
    name: string,
  ): Promise<ShippedSkillResult> =>
    tx.run(async ({ conn }) => {
      const { app, version, previousIds } = declaration;
      const row = await shippedRepo(conn).findOne({
        filter: { appId: app.id, name },
      });
      if (row && compareVersions(version, row.latestVersion) < 0)
        return skippedIn(conn, row);
      // Without a record, only the id the application kept says that a skill of this name is its own.
      const previousId = previousIds?.[name];
      const claim = row
        ? row.skillId && {
            skillId: row.skillId,
            appliedHash: row.appliedHash,
          }
        : previousId !== undefined &&
          (await claimShipped(conn, app.id, name, previousId));
      if (!claim || claim === 'nameTaken')
        return { name, outcome: 'retired', skillId: null };
      const current = await currentOf(conn, claim.skillId);
      const outcome = !current
        ? 'deleted'
        : current.hash === claim.appliedHash
          ? 'retired'
          : 'kept';
      if (outcome === 'retired') await removeSkill(conn, claim.skillId);
      await recordShipped(conn, declaration, name, row, {
        skillId: null,
        appliedHash: null,
        appliedVersion: null,
        latestHash: null,
        latestContent: null,
        latestManifest: null,
        dismissedHash: null,
      });
      return {
        name,
        outcome,
        skillId: outcome === 'kept' ? claim.skillId : null,
      };
    });

  /** What a declaration that must not change anything answers: the application's skills that are in the library. */
  const skipShipped = async (
    names: readonly string[],
    rows: readonly Pick<ShippedSkillRecord, 'name' | 'skillId'>[],
  ): Promise<ShippedSkillResult[]> => {
    const linked = new Map(rows.map((row) => [row.name, row.skillId]));
    const there = new Set(
      (
        await currentSkillRows(
          tx.read(),
          [...linked.values()].filter((id) => id !== null),
        )
      ).map((skill) => skill.id),
    );
    return names.map((name) => {
      const id = linked.get(name);
      return {
        name,
        outcome: 'skipped',
        skillId: id && there.has(id) ? id : null,
      };
    });
  };

  /** Runs `fn` again when another instance starting beside this one, or a person saving, got there first. */
  const onceMore = async <T>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (error) {
      if (
        isUniqueConstraintViolation(error) ||
        (error instanceof ProtocolError &&
          (error.code === 'REVISION_CONFLICT' ||
            error.details?.problems !== undefined))
      )
        return fn();
      throw error;
    }
  };

  /** The record of a skill whose offered content is still `hash`; a conflict once it is not. */
  const offeredUpdate = async (
    conn: DatabaseConnection,
    skill: SkillRecord,
    hash?: string,
  ): Promise<ShippedSkillRecord & { readonly latestContent: string }> => {
    const row = await shippedRepo(conn).findOne({
      filter: { skillId: skill.id },
    });
    const update = shippedView(
      row ?? undefined,
      (await currentOf(conn, skill.id))?.hash,
    )?.update;
    if (!row || row.latestContent === null || !update) {
      if (hash === undefined) throw notFound('Skill version');
      throw revisionConflict(Number(skill.currentVersion));
    }
    if (hash !== undefined && update.hash !== hash)
      throw revisionConflict(Number(skill.currentVersion));
    return { ...row, latestContent: row.latestContent };
  };

  return {
    async list(ids) {
      const rows = await currentSkillRows(
        tx.read(),
        ids ? [...new Set(ids)] : undefined,
      );
      const shipped = await shippedStates(
        tx.read(),
        ids && rows.map((row) => row.id),
      );
      return rows.map((row) =>
        summary(
          row,
          row.content === null
            ? undefined
            : {
                content: row.content,
                manifest: row.manifest,
                createdById: row.versionCreatedById,
                contentHash: row.versionHash ?? '',
              },
          shipped.get(row.id),
        ),
      );
    },

    get: (id) => detail(tx.read(), id),

    create: (userId, input) => createWith(userId, input),

    save: (id, userId, save) => saveWith(id, userId, save),

    remove: (id) =>
      tx.run(async ({ conn }) => {
        await requireSkill(conn, id);
        await removeSkill(conn, id);
      }),

    async versions(id) {
      const conn = tx.read();
      await requireSkill(conn, id);
      // Clients expect the complete history. Page through summaries without
      // reading the skill bodies and manifests or resolving all authors at once.
      const result: SkillVersion[] = [];
      const batchSize = 100;
      let before: number | undefined;
      for (;;) {
        const upper = before;
        const rows = await versionsRepo(conn).findMany({
          filter: (f) =>
            f.and([
              f.string('skillId').eq(id),
              ...(upper === undefined ? [] : [f.number('version').lt(upper)]),
            ]),
          select: (s) =>
            s.fields(
              'version',
              'name',
              'description',
              'note',
              'appName',
              'appVersion',
              'createdById',
              'createdAt',
            ),
          sort: (s) => s.field('version').desc(),
          limit: batchSize,
        });
        if (!rows.length) break;
        const names = await people.names(
          conn,
          rows.map((row) => row.createdById),
        );
        for (const row of rows) {
          result.push({
            version: Number(row.version),
            name: row.name,
            description: row.description,
            note: row.note,
            app: appOf(row),
            createdById: row.createdById,
            createdByName: row.createdById
              ? (names.get(row.createdById) ?? null)
              : null,
            createdAt: row.createdAt,
          });
        }
        if (rows.length < batchSize) break;
        before = result[result.length - 1].version;
      }
      return result;
    },

    async version(id, version) {
      const conn = tx.read();
      const skill = await requireSkill(conn, id);
      const row = await versionOf(conn, id, version);
      const names = await people.names(conn, [row.createdById]);
      return {
        version: Number(row.version),
        name: row.name,
        description: row.description,
        note: row.note,
        app: appOf(row),
        createdById: row.createdById,
        createdByName: row.createdById
          ? (names.get(row.createdById) ?? null)
          : null,
        createdAt: row.createdAt,
        content: deliveredMarkdown(skill.slug, row.description, row.content),
        files: await entriesOf(manifestOf(row.manifest)),
      };
    },

    restore: (id, version, userId, expectedRevision) =>
      tx.run(async ({ conn }) => {
        const skill = await requireSkill(conn, id);
        requireRevision(skill, expectedRevision);
        if (version === Number(skill.currentVersion))
          throw precondition(
            'SKILL_VERSION_CURRENT',
            'That version is already the current one.',
          );
        const old = await versionOf(conn, id, version);
        // A version saved before front matter named skills gets it, under the skill's current name.
        const content = parseSkillMarkdown(old.content).problems.length
          ? deliveredMarkdown(skill.slug, old.description, old.content)
          : old.content;
        await writeVersion(
          conn,
          id,
          Number(skill.currentVersion) + 1,
          {
            ...checkedSkill(content),
            manifest: manifestOf(old.manifest),
            note: `Restored version ${version}`,
          },
          userId,
          clock.now().toISOString(),
        );
        return detail(conn, id);
      }),

    validateIds,
    async attached(target) {
      checkSkillTarget(target);
      return attachedSkillIds(tx.read(), target.scope, target.scopeId);
    },

    attach: (target, skillIds, conn) =>
      conn
        ? attachIn(conn, target, skillIds)
        : tx.run(({ conn: inner }) => attachIn(inner, target, skillIds)),

    async forRun(conn, targets, runId) {
      return mergeRunSkills(
        await runSkillRows(
          conn,
          targets.filter((target) => target.scope !== 'agent'),
        ),
        runId,
      );
    },

    admissionMetadata: (conn, targets) =>
      runSkillRows(
        conn,
        targets.filter((target) => target.scope !== 'agent'),
      ),

    async bundle(conn, slug) {
      const skill = await skillsRepo(conn).findOne({ filter: { slug } });
      if (!skill) throw notFound('Skill');
      const current = await versionOf(
        conn,
        skill.id,
        Number(skill.currentVersion),
      );
      const cached = bundles.get(current.contentHash);
      if (cached) return cached;
      const manifest = manifestOf(current.manifest);
      const files = await bundleFiles(
        deliveredMarkdown(skill.slug, current.description, current.content),
        manifest,
        (hash) => blobs.read(hash),
      );
      const bundle = toBundle(
        skill.slug,
        Number(skill.currentVersion),
        current.contentHash,
        files,
      );
      bundles.set(
        current.contentHash,
        bundle,
        files.reduce((sum, file) => sum + file.content.length, 0),
      );
      return bundle;
    },

    async upload(bytes) {
      if (bytes.length > SKILL_UPLOAD_MAX_BYTES)
        throw invalid(
          `An upload is at most ${formatBytes(SKILL_UPLOAD_MAX_BYTES)}.`,
        );
      const blob = await blobs.store(bytes);
      return { id: blob.hash, size: blob.size, text: blob.text };
    },

    async file(id, version, path) {
      const conn = tx.read();
      await requireSkill(conn, id);
      const row = await versionOf(conn, id, version);
      const entry = manifestOf(row.manifest).find((item) => item.path === path);
      if (!entry) throw notFound('Skill file');
      return { path: entry.path, bytes: await blobs.read(entry.blobHash) };
    },

    async exportArchive(id, version) {
      const conn = tx.read();
      const skill = await requireSkill(conn, id);
      const row = await versionOf(
        conn,
        id,
        version ?? Number(skill.currentVersion),
      );
      const entries: ZipEntry[] = [
        {
          name: `${skill.slug}/SKILL.md`,
          bytes: Buffer.from(
            deliveredMarkdown(skill.slug, row.description, row.content),
            'utf8',
          ),
          executable: false,
        },
      ];
      for (const entry of manifestOf(row.manifest).sort((a, b) =>
        a.path.localeCompare(b.path),
      ))
        entries.push({
          name: `${skill.slug}/${entry.path}`,
          bytes: await blobs.read(entry.blobHash),
          executable: entry.executable,
        });
      return {
        filename: `${skill.slug}-v${Number(row.version)}.zip`,
        bytes: writeZip(entries),
      };
    },

    async importArchive(userId, input) {
      const conn = tx.read();
      if (!(await blobs.info(conn, [input.archive])).has(input.archive))
        throw invalid('The archive is not uploaded; upload it first.');
      let entries: ZipEntry[];
      try {
        entries = readZip(
          await blobs.read(input.archive),
          SKILL_MAX_BYTES + SKILL_CONTENT_MAX_BYTES,
        );
      } catch (error) {
        if (error instanceof ZipError)
          throw invalid(error.message, {
            reason:
              error instanceof ZipTooLargeError
                ? 'SKILL_TOO_LARGE'
                : 'SKILL_ARCHIVE_INVALID',
          });
        throw error;
      }
      const archive = skillOfArchive(entries);
      const parsed = parseSkillMarkdown(archive.markdown);
      const name = parsed.frontMatter.name;
      if (
        parsed.problems.length === 0 &&
        archive.folder &&
        name !== archive.folder
      )
        throw nameMismatch(name ?? '', archive.folder);
      const content = checkedSkill(archive.markdown).content;
      const files: SkillFileInput[] = [];
      for (const entry of archive.files) {
        if (entry.bytes.length > SKILL_FILE_MAX_BYTES)
          throw tooLarge(entry.name);
        files.push({
          path: entry.name,
          hash: (await blobs.store(entry.bytes)).hash,
          executable: entry.executable,
        });
      }
      if (!input.skillId)
        return createWith(userId, { content, files }, input.note ?? null);
      const skill = await requireSkill(conn, input.skillId);
      return saveWith(input.skillId, userId, {
        content,
        files,
        note: input.note ?? 'Imported from an archive',
        expectedRevision:
          input.expectedRevision ?? Number(skill.currentVersion),
      });
    },

    async snapshot(slug, hash) {
      const cached = snapshots.get(hash);
      if (cached) return cached;
      // By hash alone: the skill may have been renamed since the run was given it.
      const row = await versionsRepo(tx.read()).findOne({
        filter: { contentHash: hash },
      });
      if (!row) throw notFound('Skill version');
      const files: SkillSnapshot['files'][number][] = [];
      let size = 0;
      for (const entry of manifestOf(row.manifest)) {
        const text = entry.text
          ? Buffer.from(await blobs.read(entry.blobHash)).toString('utf8')
          : null;
        size += text === null ? 0 : entry.size;
        files.push({
          path: entry.path,
          size: entry.size,
          executable: entry.executable,
          text,
        });
      }
      const snapshot: SkillSnapshot = {
        slug,
        hash,
        markdown: deliveredMarkdown(slug, row.description, row.content),
        files: files.sort((a, b) => a.path.localeCompare(b.path)),
      };
      snapshots.set(hash, snapshot, size + snapshot.markdown.length);
      return snapshot;
    },

    async declareShipped(declaration) {
      const folders = (
        await readSkillFolders(declaration.directory, declaration.names)
      ).map((folder) => {
        const checked = checkedSkill(folder.markdown);
        if (checked.name !== folder.name)
          throw nameMismatch(checked.name, folder.name);
        const paths = checkFiles(
          folder.files.map((file) => ({
            path: file.path,
            size: file.bytes.length,
          })),
          checked.content,
        );
        const files = folder.files.map((file, index) => ({
          ...file,
          path: paths[index],
        }));
        return { ...folder, files, checked };
      });
      const retired = [...new Set(declaration.retired)];
      const names = folders.map((folder) => folder.name);
      checkDeclaration(declaration, names);
      const { app, version } = declaration;
      const rows = await shippedRepo(tx.read()).findMany({
        filter: { appId: app.id },
        select: (s) => s.fields('name', 'skillId', 'latestVersion'),
      });
      if (
        inCommand() ||
        rows.some((row) => compareVersions(version, row.latestVersion) < 0)
      )
        return skipShipped([...retired, ...names], rows);
      const results: ShippedSkillResult[] = [];
      for (const name of retired)
        results.push(await onceMore(() => retireOne(declaration, name)));
      for (const folder of folders)
        results.push(await onceMore(() => shipOne(declaration, folder)));
      return results;
    },

    async shippedUpdate(id) {
      const conn = tx.read();
      const row = await offeredUpdate(conn, await requireSkill(conn, id));
      const { name, description } = checkedSkill(row.latestContent);
      return {
        app: { id: row.appId, name: row.appName },
        version: row.latestVersion,
        hash: row.latestHash ?? '',
        name,
        description,
        content: row.latestContent,
        files: await entriesOf(manifestOf(row.latestManifest)),
      };
    },

    applyShippedUpdate: (id, userId, input) =>
      tx.run(async ({ conn }) => {
        const skill = await requireSkill(conn, id);
        requireRevision(skill, input.expectedRevision);
        const row = await offeredUpdate(conn, skill, input.hash);
        const now = clock.now().toISOString();
        await writeVersion(
          conn,
          id,
          Number(skill.currentVersion) + 1,
          {
            ...checkedSkill(row.latestContent),
            manifest: manifestOf(row.latestManifest),
            note: null,
            app: { name: row.appName, version: row.latestVersion },
          },
          userId,
          now,
        );
        await shippedRepo(conn).updateMany({
          filter: { id: row.id },
          values: {
            appliedHash: row.latestHash,
            appliedVersion: row.latestVersion,
            updatedAt: now,
          },
        });
        return detail(conn, id);
      }),

    dismissShippedUpdate: (id, hash) =>
      tx.run(async ({ conn }) => {
        const row = await offeredUpdate(
          conn,
          await requireSkill(conn, id),
          hash,
        );
        await shippedRepo(conn).updateMany({
          filter: { id: row.id },
          values: { dismissedHash: hash, updatedAt: clock.now().toISOString() },
        });
        return detail(conn, id);
      }),

    collectGarbage: (graceMs) =>
      blobs.collect(async (conn) => {
        const named = new Set<string>();
        for (const row of await versionsRepo(conn).findMany({}))
          for (const entry of manifestOf(row.manifest))
            named.add(entry.blobHash);
        for (const row of await shippedRepo(conn).findMany({}))
          for (const entry of manifestOf(row.latestManifest))
            named.add(entry.blobHash);
        return named;
      }, graceMs),
  };
}

function checkSkillTarget(target: SkillTarget): void {
  if (
    target.scope === 'agent' ||
    (target.scope === GLOBAL_SKILL_TARGET.scope &&
      target.scopeId !== GLOBAL_SKILL_TARGET.scopeId)
  )
    throw notFound('Scope');
}

/** Rows are ordered by target priority; replacement preserves deterministic slug order. */
export function mergeRunSkills(
  rows: readonly RunSkillRow[],
  runId: string,
): RunSkill[] {
  const skills = new Map<string, RunSkill>();
  for (const row of rows) {
    if (row.hash === null) throw notFound('Skill version');
    skills.set(row.slug, {
      slug: row.slug,
      name: row.name,
      version: String(row.version),
      hash: row.hash,
      description: row.description,
      bundleUrl: routePath(RUNNER_ROUTES.skill, { runId, slug: row.slug }),
    });
  }
  return [...skills.values()];
}
