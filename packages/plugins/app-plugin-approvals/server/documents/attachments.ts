import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';

import type { ModelField } from '../../shared/definition/model.js';
import { COLLECTIONS } from '../../shared/names.js';
import type { FlowModel } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';

import type { ApprovalAttachmentRef } from '../../shared/views.js';

export type { ApprovalAttachmentRef } from '../../shared/views.js';

export interface AttachmentRow {
  readonly id: string;
  readonly documentId: string | number | null;
  readonly uploadedById: string;
  readonly disk: string;
  readonly key: string;
  readonly filename: string;
  readonly ext: string;
  readonly mimeType: string;
  readonly sourceCollection?: string | null;
  readonly sourceId?: string | null;
  readonly size: string | number;
  readonly createdAt: Date | string;
  readonly updatedAt: Date | string;
}

/** How long an uploaded file may stay unbound before it expires: it no longer counts toward the upload limit and the sweep removes it. */
export const ORPHAN_ATTACHMENT_TTL_MS: number = 24 * 60 * 60 * 1000;

/** The oldest creation time an unbound upload may have and still count toward its uploader's limit. */
export function orphanAttachmentCutoff(now: Date = new Date()): string {
  return new Date(now.getTime() - ORPHAN_ATTACHMENT_TTL_MS).toISOString();
}

/**
 * A failed storage deletion rolls back the claim and is reported through `onFailure`, so the record stays and the
 * next sweep retries it. Expired records no longer count toward the upload limit meanwhile.
 */
export async function cleanOrphanAttachments(
  db: DatabaseConnection,
  remove: (file: AttachmentRow) => Promise<void>,
  now: Date = new Date(),
  onFailure?: (file: AttachmentRow, error: unknown) => void,
): Promise<void> {
  const cutoff = orphanAttachmentCutoff(now);
  const failures: unknown[] = [];
  for (;;) {
    const batch: AttachmentRow[] = await db
      .repository<AttachmentRow>(COLLECTIONS.attachments)
      .findMany({
        filter: (f) =>
          f.and([
            f.number('documentId').empty(),
            f.date('createdAt').before(cutoff),
          ]),
        sort: (s) => s.field('id').asc(),
        offset: failures.length,
        limit: 100,
      });
    for (const file of batch) {
      try {
        await db.transaction(async (tx) => {
          // Compete atomically with bindAttachments and any other instance.
          const { deletedCount } = await tx
            .repository(COLLECTIONS.attachments)
            .deleteMany({
              filter: { id: file.id, documentId: null },
            });
          if (deletedCount === 1) await remove(file);
        });
      } catch (error) {
        failures.push(error);
        onFailure?.(file, error);
      }
    }
    if (batch.length < 100) break;
  }
  if (failures.length)
    throw new AggregateError(
      failures,
      'Could not remove expired approval attachments.',
    );
}

export function attachmentRef(
  file: Pick<AttachmentRow, 'id' | 'filename' | 'mimeType' | 'size'>,
): ApprovalAttachmentRef {
  return {
    fileId: file.id,
    filename: file.filename,
    mimeType: file.mimeType,
    size: Number(file.size),
  };
}

export const SNAPSHOT_FILE_FIELDS = [
  'id',
  'disk',
  'key',
  'filename',
  'ext',
  'mimeType',
  'size',
] as const;

type SourceFile = Pick<
  AttachmentRow,
  'disk' | 'key' | 'filename' | 'ext' | 'mimeType' | 'size'
> & {
  readonly sourceCollection: string;
  readonly sourceId: string;
};

const snapshotFiles = new WeakMap<object, SourceFile>();

/** Picker refs identify candidates. Storage metadata stays on trusted in-process objects. */
export function snapshotFile(
  collection: string,
  row: Record<string, unknown>,
): JsonObject {
  const file = {
    sourceCollection: collection,
    sourceId: String(row['id']),
    disk: String(row['disk']),
    key: String(row['key']),
    filename: String(row['filename']),
    ext: String(row['ext']),
    mimeType: String(row['mimeType']),
    size: Number(row['size']),
  };
  const id =
    'source:' +
    createHash('sha256')
      .update(JSON.stringify([collection, file.sourceId]))
      .digest('hex');
  const ref = { ...attachmentRef({ ...file, id }) };
  snapshotFiles.set(ref, file);
  return ref;
}

/** Resolve submitted picker tokens exclusively against the server's snapshot for this column. */
export function snapshotFileEdits(
  edits: JsonObject[string],
  snapshot: JsonObject[string],
): JsonObject[string] {
  const candidates = Array.isArray(snapshot) ? snapshot : [snapshot];
  const resolve = (value: JsonObject[string]) => {
    if (!value || typeof value !== 'object' || Array.isArray(value))
      return value;
    return (
      candidates.find(
        (item) =>
          item &&
          typeof item === 'object' &&
          !Array.isArray(item) &&
          item['fileId'] === value['fileId'],
      ) ?? value
    );
  };
  return Array.isArray(edits) ? edits.map(resolve) : resolve(edits);
}

function hasFile(field: ModelField | undefined): boolean {
  if (!field || field.readOnly) return false;
  return (
    field['x-widget'] === 'file' ||
    field['x-widget'] === 'files' ||
    hasFile(field.items) ||
    Object.values(field.properties ?? {}).some(hasFile) ||
    (typeof field.additionalProperties === 'object' &&
      hasFile(field.additionalProperties))
  );
}

export function canUpload(
  model: FlowModel,
  access: ReadonlyMap<string, string>,
): boolean {
  for (const [key, mode] of access)
    if (
      (mode === 'edit' || mode === 'req') &&
      hasFile(model.documentModel.properties[key])
    )
      return true;
  return false;
}

/** Only schema-declared file controls grant access. Arbitrary JSON may also contain fileId keys. */
export function collectAttachments(
  ids: Set<string>,
  model: FlowModel,
  access: ReadonlyMap<string, string>,
  values: Record<string, unknown>,
  changes = false,
): void {
  function add(value: unknown) {
    if (
      value &&
      typeof value === 'object' &&
      'fileId' in value &&
      typeof value.fileId === 'string'
    )
      ids.add(value.fileId);
  }
  function visit(field: ModelField | undefined, value: unknown) {
    if (!field || !value || typeof value !== 'object') return;
    if (field['x-widget'] === 'file') return add(value);
    if (Array.isArray(value)) {
      for (const item of value) {
        if (field['x-widget'] === 'files') add(item);
        else visit(field.items, item);
      }
      return;
    }
    for (const [name, entry] of Object.entries(value))
      visit(childField(field, name), entry);
  }
  for (const name of access.keys()) {
    const field = model.documentModel.properties[name];
    const value = values[name];
    if (!changes) visit(field, value);
    else if (value && typeof value === 'object') {
      if ('from' in value) visit(field, value.from);
      if ('to' in value) visit(field, value.to);
    }
  }
}

function childField(field: ModelField, name: string): ModelField | undefined {
  return field.properties && Object.hasOwn(field.properties, name)
    ? field.properties[name]
    : typeof field.additionalProperties === 'object'
      ? field.additionalProperties
      : undefined;
}

const UUID = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

/** D23: bind new uploads inside the document write and keep only canonical metadata in its JSON. */
export async function bindAttachments(
  db: DatabaseConnection,
  model: FlowModel,
  documentId: string,
  actorId: string,
  values: JsonObject,
  visibleIds: () => Promise<ReadonlySet<string>>,
  trusted = false,
): Promise<JsonObject> {
  const files = db.repository<AttachmentRow>(COLLECTIONS.attachments);
  let visible: ReadonlySet<string> | undefined;
  const refs = new Map<string, ApprovalAttachmentRef>();

  async function bind(
    value: JsonObject[string],
    path: string,
  ): Promise<JsonObject[string]> {
    const id =
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      value['fileId'];
    const invalid = (): never => {
      throw new ApprovalFlowsError(
        'INVALID_ARGUMENT',
        'The attachment is unavailable for this document.',
        { field: path },
      );
    };
    if (typeof id !== 'string') return invalid();
    const source =
      value && typeof value === 'object' && snapshotFiles.get(value);
    if (source) {
      const known = refs.get(id);
      if (known) return { ...known };
      const filter = {
        documentId,
        sourceCollection: source.sourceCollection,
        sourceId: source.sourceId,
      };
      const existing = await files.findOne({ filter });
      const now = new Date();
      const row =
        existing ??
        (
          await files.createOne({
            values: {
              ...source,
              id: randomUUID(),
              documentId,
              uploadedById: actorId,
              createdAt: now,
              updatedAt: now,
            },
          })
        ).record;
      const ref = attachmentRef(row);
      refs.set(id, ref);
      return { ...ref };
    }
    if (!UUID.test(id)) return invalid();
    const known = refs.get(id);
    if (known) return { ...known };
    const row = await files.findOne({ filter: { id } });
    if (!row) return invalid();
    if (String(row.documentId) === documentId) {
      // Server-authored patches may move a file the document's applicant cannot see.
      if (!trusted) {
        visible ??= await visibleIds();
        if (!visible.has(row.id)) return invalid();
      }
    } else {
      if (trusted && row.documentId !== null) {
        const now = new Date();
        const { record } = await files.createOne({
          values: {
            ...row,
            id: randomUUID(),
            documentId,
            uploadedById: actorId,
            sourceCollection: row.sourceCollection ?? COLLECTIONS.attachments,
            sourceId: row.sourceId ?? id,
            createdAt: now,
            updatedAt: now,
          },
        });
        const copy = attachmentRef(record);
        refs.set(id, copy);
        return { ...copy };
      }
      if (row.documentId !== null || row.uploadedById !== actorId)
        return invalid();
      const { updatedCount } = await files.updateMany({
        filter: { id, documentId: null, uploadedById: actorId },
        values: { documentId, updatedAt: new Date() },
      });
      if (updatedCount !== 1) return invalid();
    }
    const ref = attachmentRef(row);
    refs.set(id, ref);
    return { ...ref };
  }

  async function normalize(
    value: JsonObject[string],
    field: ModelField | undefined,
    path: string,
  ): Promise<JsonObject[string]> {
    if (!field || value === null) return value;
    if (field['x-widget'] === 'file') return bind(value, path);
    if (Array.isArray(value)) {
      const items = [];
      for (const [index, item] of value.entries())
        items.push(
          await (field['x-widget'] === 'files'
            ? bind(item, `${path}.${index}`)
            : normalize(item, field.items, `${path}.${index}`)),
        );
      return items;
    }
    if (field['x-widget'] === 'files')
      throw new ApprovalFlowsError(
        'INVALID_ARGUMENT',
        'Expected a list of attachments.',
        { field: path },
      );
    if (typeof value !== 'object') return value;
    const result: [string, JsonObject[string]][] = [];
    for (const [name, entry] of Object.entries(value)) {
      const property = childField(field, name);
      result.push([name, await normalize(entry, property, `${path}.${name}`)]);
    }
    return Object.fromEntries(result);
  }

  return (await normalize(values, model.documentModel, 'values')) as JsonObject;
}

export async function deleteDraftAttachments(
  db: DatabaseConnection,
  ids: string[],
  options: Pick<
    import('../engine/types.js').EngineOptions,
    'deleteAttachment' | 'logger'
  >,
): Promise<void> {
  const attachments = db.repository<AttachmentRow>(COLLECTIONS.attachments);

  const files = await attachments.findMany({
    filter: (f) => f.number('documentId').in(ids),
  });
  if (files.length) {
    await attachments.deleteMany({
      filter: (f) => f.number('documentId').in(ids),
    });
    db.afterCommit(async () => {
      for (const file of files) {
        if (file.sourceCollection) continue;
        try {
          await options.deleteAttachment?.(file);
        } catch (error) {
          options.logger?.error('Could not delete a draft attachment.', {
            fileId: file.id,
            disk: file.disk,
            key: file.key,
            error,
          });
        }
      }
    });
  }
}
