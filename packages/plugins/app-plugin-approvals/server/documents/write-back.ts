import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type {
  CollectionDefinition,
  DatabaseConnection,
  FilterAst,
  FilterNode,
} from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';

import {
  REMOVED_ROW,
  ROW_STATE,
  hasBusinessRows,
  valueAtPath,
  toMany,
  type DocumentField,
} from '../../shared/definition/field-model.js';
import type { DataOperation } from '../../shared/definition/access.js';
import { COLLECTIONS } from '../../shared/names.js';
import type { FlowModel } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';
import { type repositoryPolicy } from '../code/hook-data.js';
import type { AttachmentRow } from './attachments.js';
import {
  compareDecimals,
  decimalText,
} from '../definitions/model-validation.js';
import { relationTarget } from './relations.js';
import {
  primaryKey,
  relationBinding,
  type RelationBinding,
} from './relation-binding.js';

import type { WriteBackOptions, WriteBackResult } from '../../shared/hooks.js';
import {
  parentLink,
  sourceTableLink,
  writeColumn,
  writeColumns,
} from './write-back-options.js';

type Key = string | number;
type Value = JsonObject[string];
type Row = readonly [Key, JsonObject];
type Policy = ReturnType<typeof repositoryPolicy>;
type Authorize = (
  collection: string,
  operation: DataOperation,
  path: string,
) => Promise<Policy>;

function object(value: Value | undefined): JsonObject | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : undefined;
}

function keyOf(value: unknown): Key | undefined {
  return typeof value === 'number' || typeof value === 'string'
    ? value
    : typeof value === 'bigint'
      ? String(value)
      : undefined;
}

function originalValue(value: Value | undefined, path: string): Value {
  if (value !== undefined) return value;
  return reject(path, 'Snapshot the mapped business column before editing it.');
}

function exactFilter(
  meta: CollectionDefinition,
  values: JsonObject,
): FilterAst {
  const items = Object.entries(values).map(([column, value]): FilterNode => {
    const type = meta.fields?.find(({ name }) => name === column)?.type;
    const path = [column];
    if (type === 'json')
      return value === null
        ? { kind: 'condition', path, operator: '$jsonAnyNull' }
        : { kind: 'condition', path, operator: '$jsonEq', value };
    if (type === 'boolean')
      return {
        kind: 'condition',
        path,
        operator: value === null ? '$empty' : value ? '$isTruly' : '$isFalsy',
      };
    return { kind: 'condition', path, operator: '$eq', value };
  });
  return {
    kind: 'filter',
    version: 1,
    root: { kind: 'group', logic: 'and', items },
  };
}

function same(before: unknown, after: unknown, decimal = false): boolean {
  if (typeof before === 'bigint' || typeof after === 'bigint')
    return String(before) === String(after);
  if (before instanceof Date) return before.toISOString() === after;
  if (after instanceof Date) return after.toISOString() === before;
  if (decimal) {
    const asDecimal = (value: unknown) => {
      if (typeof value === 'number') return decimalText(value);
      if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value))
        return value;
    };
    const original = asDecimal(before);
    const next = asDecimal(after);
    if (original !== undefined && next !== undefined)
      return compareDecimals(original, next) === 0;
  }
  return isDeepStrictEqual(before, after);
}

function reject(path: string, description: string, conflict = false): never {
  throw new ApprovalFlowsError(
    conflict ? 'DOCUMENT_CHANGED' : 'INVALID_ARGUMENT',
    description,
    {
      fieldViolations: [{ field: path, description }],
    },
  );
}

const conflict = (path: string): never =>
  reject(
    path,
    'The mapped business value changed. Review the document before retrying.',
    true,
  );

function tableName(name: string, path: string): string {
  return (
    relationTarget(name) ??
    reject(path, 'Write-back requires a main collection.')
  );
}

function relationKey(
  field: DocumentField,
  value: Value | undefined,
): Value | undefined {
  if (!field.target || field.target === 'files') return value;
  if (toMany(field.type)) return value;
  return value === null ? null : object(value)?.[field.targetKey ?? 'id'];
}

/** The server derives the row operation from the frozen snapshot and mapped edits. */
function rowState(field: DocumentField, row: JsonObject) {
  if (row[REMOVED_ROW] === true) return 'removed';
  if (keyOf(row[field.targetKey!]) === undefined) return 'added';
  for (const child of field.fields ?? []) {
    const column = writeColumn(child, relationTarget(field.target!)!, true);
    if (
      column &&
      Object.hasOwn(row, child.name) &&
      !same(
        row[column],
        relationKey(child, row[child.name]),
        child.type === 'decimal',
      )
    )
      return 'modified';
  }
}

export function markWriteBackRows(model: FlowModel, values: JsonObject): void {
  for (const { source } of Object.values(model.documentModel.properties))
    if (source) visit(source, values[source.name]);

  function visit(field: DocumentField, value: Value) {
    for (const item of Array.isArray(value) ? value : [value]) {
      const row = object(item);
      if (!row) continue;
      if (hasBusinessRows(field)) {
        const state = rowState(field, row);
        if (state) row[ROW_STATE] = state;
        else delete row[ROW_STATE];
      }
      for (const child of field.fields ?? []) visit(child, row[child.name]);
    }
  }
}

/** Explicit write-back runs on the hook's existing main transaction. */
export async function writeBackDocument(input: {
  db: DatabaseConnection;
  model: FlowModel;
  documentId: string;
  values: JsonObject;
  authorize: Authorize;
  fieldName: string | null;
  options: WriteBackOptions;
  signal: AbortSignal;
}): Promise<WriteBackResult[]> {
  const { db, values, authorize, signal, options } = input;
  const fields = Object.values(input.model.documentModel.properties).flatMap(
    ({ source }) => (source ? [source] : []),
  );
  const results: WriteBackResult[] = [];
  const writtenFiles = new Map<string, Key>();
  const definitions = new Map<
    string,
    ReturnType<DatabaseConnection['collections']['get']>
  >();

  async function definition(collection: string, path: string) {
    signal.throwIfAborted();
    let loading = definitions.get(collection);
    if (!loading) {
      loading = db.collections.get(collection);
      definitions.set(collection, loading);
    }
    const meta = await loading;
    if (!meta || (meta.kind && meta.kind !== 'table'))
      return reject(path, 'The mapped business table is unavailable.');
    return meta;
  }

  async function repository(
    collection: string,
    operation: DataOperation,
    path: string,
    returning?: readonly string[],
  ) {
    const policy = await authorize(collection, operation, path);
    if (!policy[operation])
      reject(path, 'The write-back operation is not permitted.');
    return db.repository(collection).withPolicy({
      ...policy,
      ...(returning
        ? { read: { scope: true, fields: returning, relations: false } }
        : {}),
    });
  }

  async function create(
    collection: string,
    values: JsonObject,
    path: string,
    key?: string,
    sourceKeys: readonly string[] = [],
  ): Promise<Row> {
    const meta = await definition(collection, path);
    const column = key ?? primaryKey(meta);
    if (!column)
      return reject(path, 'The mapped table needs a single record key.');
    const returning = [...new Set([column, ...sourceKeys])];
    const repo = await repository(collection, 'create', path, returning);
    const { record } = await repo.createOne({
      values,
      select: (select) => select.fields(...returning),
    });
    const id = keyOf(record[column]);
    if (id === undefined) return reject(path, 'The created record has no key.');
    results.push({ path, collection, key: id });
    return [
      id,
      Object.fromEntries(
        returning.map((name) => [
          name,
          keyOf(record[name]) ??
            reject(path, `The created record has no "${name}" key.`),
        ]),
      ),
    ];
  }

  async function mutate(
    collection: string,
    filter: JsonObject,
    values: JsonObject | undefined,
    path: string,
  ) {
    const repo = await repository(
      collection,
      values ? 'update' : 'delete',
      path,
    );
    const match = exactFilter(await definition(collection, path), filter);
    const count = values
      ? (await repo.updateMany({ filter: match, values })).updatedCount
      : (await repo.deleteMany({ filter: match })).deletedCount;
    if (count !== 1) conflict(path);
  }

  async function attachmentId(
    collection: string,
    value: Value,
    path: string,
    createFile: boolean,
  ): Promise<Key | null> {
    if (value === null) return null;
    const fileId = object(value)?.['fileId'];
    if (typeof fileId !== 'string')
      return reject(path, 'The file is unavailable.');
    const file = await db
      .repository<AttachmentRow>(COLLECTIONS.attachments)
      .findOne({ filter: { id: fileId, documentId: input.documentId } });
    if (!file) return reject(path, 'The file is unavailable.');
    if (file.sourceCollection === collection && file.sourceId)
      return file.sourceId;
    if (!createFile)
      return reject(
        path,
        'The file snapshot does not identify an original file in this table.',
      );
    const resource = JSON.stringify([collection, fileId]);
    const saved = writtenFiles.get(resource);
    if (saved !== undefined) return saved;
    const repo = await repository(collection, 'create', path, ['id']);
    const now = new Date();
    const { record } = await repo.createOne({
      values: {
        id: randomUUID(),
        disk: file.disk,
        key: file.key,
        filename: file.filename,
        ext: file.ext,
        mimeType: file.mimeType,
        size: file.size,
        createdAt: now,
        updatedAt: now,
      },
      select: (select) => select.fields('id'),
    });
    const id = keyOf(record['id']);
    if (id === undefined) return reject(path, 'The created file has no key.');
    writtenFiles.set(resource, id);
    return id;
  }

  async function fileColumn(
    collection: string,
    column: string,
    next: Value,
    before: Value | undefined,
    path: string,
  ): Promise<{
    column?: string;
    value?: Value;
    original?: Value;
    sourceKey?: string;
    link?: (parent: Key) => Promise<void>;
  }> {
    const meta = await definition(collection, path);
    const relation = meta.fields?.find(({ name }) => name === column);
    const target =
      relation &&
      'target' in relation &&
      typeof relation.target === 'string' &&
      relationTarget(relation.target);
    if (!target)
      return reject(
        path,
        'The mapped attachment column must point to a file table.',
      );
    if (relation.type === 'belongsTo') {
      return {
        column: relation.foreignKey,
        value: await attachmentId(target, next, path, true),
        ...(before !== undefined
          ? { original: await attachmentId(target, before, path, false) }
          : {}),
      };
    }
    if (relation.type !== 'belongsToMany')
      return reject(
        path,
        'Map multiple attachments to a many-to-many file relation.',
      );
    if (
      !Array.isArray(next) ||
      (before !== undefined && !Array.isArray(before))
    )
      return reject(path, 'Expected a list of files.');
    const { through, foreignKey, otherKey } = relation;
    const sourceKey = relation.sourceKey ?? primaryKey(meta);
    if (!through || !foreignKey || !otherKey || !sourceKey)
      return reject(
        path,
        'The mapped file relation needs explicit join metadata.',
      );
    return {
      sourceKey,
      link: async (parent) => {
        const original = await Promise.all(
          (before ?? []).map((value) =>
            attachmentId(target, value, path, false),
          ),
        );
        const repo = await repository(through, 'read', path);
        const linkedIds = async () =>
          new Set(
            (
              await repo.findMany({
                filter: { [foreignKey]: parent },
                select: (select) => select.fields(otherKey),
              })
            ).map((row) =>
              String(
                keyOf(row[otherKey]) ??
                  reject(path, 'A mapped link has no file key.'),
              ),
            ),
          );
        const linked = await linkedIds();
        if (
          linked.size !== original.length ||
          original.some((id) => !linked.has(String(id)))
        )
          conflict(path);
        const nextIds = new Set<string>();
        for (const value of next)
          nextIds.add(String(await attachmentId(target, value, path, true)));
        for (const id of linked)
          if (!nextIds.has(id))
            await mutate(
              through,
              { [foreignKey]: parent, [otherKey]: id },
              undefined,
              path,
            );
        for (const id of nextIds) {
          if (linked.has(id)) continue;
          const writer = await repository(through, 'create', path);
          await writer.createOne({
            values: { [foreignKey]: parent, [otherKey]: id },
          });
        }
        const written = await linkedIds();
        if (
          written.size !== nextIds.size ||
          [...nextIds].some((id) => !written.has(id))
        )
          conflict(path);
      },
    };
  }

  async function writeRow(
    collection: string,
    columns: readonly DocumentField[],
    row: JsonObject,
    path: string,
    existing?: {
      key: string;
      id: Key;
      parent?: JsonObject;
      original?: JsonObject;
    },
    injected: JsonObject = {},
    key?: string,
    mappings?: WriteBackOptions['columns'],
  ): Promise<Row> {
    const updates: JsonObject = { ...injected };
    const guard: JsonObject = { ...existing?.parent };
    const checks: Array<{
      column: string;
      path: string;
      before: Value;
      decimal?: boolean;
    }> = [];
    const follow: Array<(row: Row) => Promise<void>> = [];
    const sourceKeys = new Set<string>();
    for (const field of columns) {
      const fieldPath = path + '.' + field.name;
      if (field.readOnly || !Object.hasOwn(row, field.name)) continue;
      const value = row[field.name];
      const name = writeColumn(field, collection, Boolean(existing), mappings);
      if (!name || Object.hasOwn(injected, name)) continue;
      if (existing && name === existing.key) continue;
      const owner = await definition(collection, fieldPath);
      const member = owner.fields?.find(
        ({ name: candidate }) => candidate === name,
      );
      if (!member)
        reject(fieldPath, `Business column "${name}" does not exist.`);
      const link = relationBinding(field, owner, name, (message) =>
        reject(fieldPath, message),
      );
      if (link) {
        sourceKeys.add(link.sourceKey);
        follow.push((parent) =>
          writeRelation(field, link, value, fieldPath, parent[1], !existing),
        );
        continue;
      }
      const relation =
        field.target !== 'files' && member.type === 'belongsTo'
          ? member
          : undefined;
      const column = relation?.foreignKey ?? name;
      if (Object.hasOwn(injected, column)) continue;
      let next = relationKey(field, value);
      if (field.fields && !field.target && relation) {
        if (!relation.target)
          reject(fieldPath, 'The business relation needs a destination table.');
        const nested = object(value);
        if (value !== null && !nested)
          reject(fieldPath, 'Expected a related record.');
        const created =
          nested &&
          (await writeRow(
            tableName(relation.target, fieldPath),
            field.fields,
            nested,
            fieldPath,
            undefined,
            {},
            relation.targetKey,
          ));
        next = created?.[0] ?? null;
      }
      const baseline = existing?.original ?? row;
      const original = Object.hasOwn(baseline, name)
        ? baseline[name]
        : Object.hasOwn(baseline, column)
          ? baseline[column]
          : undefined;
      if (
        next === undefined ||
        (existing &&
          same(
            field.from ? baseline[field.from] : original,
            next,
            field.type === 'decimal',
          ))
      )
        continue;
      if (field.target === 'files') {
        if (existing && original === undefined)
          reject(
            fieldPath,
            'Snapshot the attachment column before editing it.',
          );
        const files = await fileColumn(
          collection,
          name,
          next,
          existing ? original : undefined,
          fieldPath,
        );
        if (files.link && files.sourceKey) {
          const { link, sourceKey } = files;
          sourceKeys.add(sourceKey);
          follow.push(([, parent]) => {
            const id = keyOf(parent[sourceKey]);
            return link(
              id ??
                reject(
                  fieldPath,
                  'Snapshot the attachment relation source key.',
                ),
            );
          });
        }
        if (files.column && files.value !== undefined) {
          updates[files.column] = files.value;
          if (existing)
            checks.push({
              column: files.column,
              path: fieldPath,
              before: files.original ?? null,
            });
        }
        continue;
      }
      if (existing) {
        // A write to a different mapped column needs that column's own original.
        checks.push({
          column,
          path: fieldPath,
          decimal: field.type === 'decimal',
          before: originalValue(original, fieldPath),
        });
      }
      updates[column] = next;
    }
    const written = existing
      ? ([
          existing.id,
          { ...(existing.original ?? row), [existing.key]: existing.id },
        ] as const)
      : await create(collection, updates, path, key, [...sourceKeys]);
    if (existing && (Object.keys(updates).length || follow.length)) {
      const filter = { [existing.key]: existing.id, ...guard };
      for (const check of checks) {
        filter[check.column] = check.before;
      }
      // Give a precise path before the guarded update. The update repeats all
      // original predicates to cover commits between this read and mutation.
      if (checks.length || follow.length) {
        const policy = await authorize(collection, 'update', path);
        const update = policy.update;
        if (!update || update === true)
          return reject(path, 'The update is not permitted.');
        for (const check of checks)
          if (!update.fields || !update.fields.includes(check.column))
            reject(check.path, 'The business column is not writable.');
        const current = await db
          .repository(collection)
          .withPolicy({
            read: {
              scope: update.scope,
              fields: [
                existing.key,
                ...Object.keys(guard),
                ...checks.map(({ column }) => column),
              ],
              relations: false,
            },
            create: false,
            update: false,
            delete: false,
          })
          .findOne({
            filter: exactFilter(await definition(collection, path), {
              [existing.key]: existing.id,
              ...guard,
            }),
            select: (select) =>
              select.fields(
                existing.key,
                ...checks.map(({ column }) => column),
              ),
          });
        if (!current) return conflict(path);
        for (const check of checks)
          if (!same(current[check.column], check.before, check.decimal))
            conflict(check.path);
      }
      if (Object.keys(updates).length)
        await mutate(collection, filter, updates, checks[0]?.path ?? path);
    }
    for (const link of follow) await link(written);
    return written;
  }

  async function writeRelation(
    field: DocumentField,
    link: RelationBinding,
    value: Value,
    path: string,
    parentRow: JsonObject,
    parentCreated: boolean,
    mappings?: WriteBackOptions['columns'],
    recordKey?: string,
  ): Promise<void> {
    if (value === null) return;
    const parent = keyOf(parentRow[link.sourceKey]);
    if (parent === undefined)
      reject(path, 'The parent record has no mapped source key.');
    if (toMany(field.type) && !Array.isArray(value))
      reject(path, 'Expected a list of mapped related records.');
    const rows = Array.isArray(value) ? value : [value];

    const key = field.target
      ? field.targetKey
      : link.kind === 'join'
        ? link.targetKey
        : recordKey;

    // Read link membership once for an existing parent. A parent just created
    // in this transaction starts with no links.
    const linked =
      link.kind === 'join' && !parentCreated
        ? new Set(
            (
              await (
                await repository(link.through, 'read', path)
              ).findMany({
                filter: { [link.foreignKey]: parent },
                select: (select) => select.fields(link.otherKey),
              })
            ).map((edge) => String(keyOf(edge[link.otherKey]))),
          )
        : new Set<string>();

    for (const [index, item] of rows.entries()) {
      const itemPath = Array.isArray(value) ? path + '.' + index : path;
      const row =
        object(item) ?? reject(itemPath, 'Expected a mapped related record.');
      const id = field.target && key ? keyOf(row[key]) : undefined;
      const removed = row[REMOVED_ROW] === true;
      if (removed && parentCreated) continue;
      if (field.target && id === undefined && !hasBusinessRows(field))
        reject(itemPath, 'A selected related record must have a key.');
      const children = writeColumns(field, [], id !== undefined);
      if (link.kind === 'join') {
        const child =
          id === undefined
            ? (
                await writeRow(
                  link.target,
                  children,
                  row,
                  itemPath,
                  undefined,
                  {},
                  link.targetKey,
                  mappings,
                )
              )[0]
            : (keyOf(row[link.targetKey]) ??
              reject(
                itemPath,
                'Snapshot the join target key before writing back.',
              ));
        if (removed) {
          await mutate(
            link.through,
            { [link.foreignKey]: parent, [link.otherKey]: child },
            undefined,
            itemPath,
          );
          linked.delete(String(child));
          continue;
        }
        if (id !== undefined && children.length)
          await writeRow(
            link.target,
            children,
            row,
            itemPath,
            {
              key: key!,
              id,
            },
            {},
            undefined,
            mappings,
          );
        if (!linked.has(String(child))) {
          const edges = await repository(link.through, 'create', itemPath, [
            link.otherKey,
          ]);
          await edges.createOne({
            values: { [link.foreignKey]: parent, [link.otherKey]: child },
            select: (select) => select.fields(link.otherKey),
          });
          linked.add(String(child));
        }
        continue;
      }

      const { target, foreignKey } = link;
      const oldParent = id === undefined ? undefined : row[foreignKey];
      if (
        link.single &&
        (id === undefined ||
          (oldParent !== undefined && !same(oldParent, parent)))
      ) {
        await authorize(
          target,
          id === undefined ? 'create' : 'update',
          itemPath,
        );
        if (
          await db
            .repository(target)
            .exists({ filter: { [foreignKey]: parent } })
        )
          conflict(itemPath);
      }
      if (id === undefined) {
        await writeRow(
          target,
          children,
          row,
          itemPath,
          undefined,
          { [foreignKey]: parent },
          key,
          mappings,
        );
      } else if (removed) {
        if (oldParent !== undefined && !same(oldParent, parent)) continue;
        const original = Object.fromEntries(
          children.flatMap((column) => {
            const name = writeColumn(column, target, true, mappings);
            return name && column.target !== 'files' && Object.hasOwn(row, name)
              ? [[name, originalValue(row[name], itemPath + '.' + column.name)]]
              : [];
          }),
        );
        await mutate(
          target,
          { ...original, [key!]: id, [foreignKey]: parent },
          field.remove === 'delete' ? undefined : { [foreignKey]: null },
          itemPath,
        );
      } else {
        const original = originalValue(oldParent, itemPath + '.' + foreignKey);
        await writeRow(
          target,
          children,
          row,
          itemPath,
          {
            key: key!,
            id,
            parent: { [foreignKey]: original },
          },
          same(original, parent) ? {} : { [foreignKey]: parent },
          undefined,
          mappings,
        );
      }
    }
  }

  const field = fields.find(({ name }) => name === input.fieldName);
  const path = field ? 'values.' + field.name : 'values';
  if (!field && input.fieldName !== null) reject(path, 'Unknown form field.');
  const value = field ? values[field.name] : values;
  if (value == null) return results;
  const collection = tableName(options.to, path);
  const target = field?.target && relationTarget(field.target);
  if (field?.target && (!target || target !== collection))
    reject(path, 'The destination must match the selected record table.');

  const meta = await definition(collection, path);
  if (field && toMany(field.type) && Array.isArray(value)) {
    const link = parentLink(field, options, meta);
    const imported =
      !link && options.parent !== undefined
        ? await sourceTableLink(
            field,
            collection,
            (name) => definition(name, path),
            (message) => reject(path, message),
          )
        : undefined;
    if (link || imported) {
      const parent =
        options.parent ??
        (link?.dependency
          ? keyOf(valueAtPath(values, link.dependency))
          : undefined);
      if (parent === undefined)
        reject(path, 'The related rows need a parent record key.');
      const relation: RelationBinding = imported || {
        kind: 'inverse',
        target: collection,
        foreignKey: link!.column,
        sourceKey: 'parent',
        single: false,
      };
      await writeRelation(
        field,
        relation,
        value,
        path,
        { [relation.sourceKey]: parent },
        false,
        options.columns,
        options.key,
      );
      return results;
    }
    if (options.parent !== undefined)
      reject(path, 'Specify the parent foreign key.');
  }

  const selected =
    options.existing && fields.find(({ name }) => name === options.existing);
  const baseline = selected && object(values[selected.name]);
  if (
    options.existing &&
    (!selected ||
      !baseline ||
      !selected.target ||
      relationTarget(selected.target) !== collection ||
      !selected.targetKey)
  )
    reject(
      path,
      'Select an existing record in the destination table to update.',
    );

  for (const [index, item] of (Array.isArray(value)
    ? value
    : [value]
  ).entries()) {
    const rowPath = Array.isArray(value) ? path + '.' + index : path;
    const row = object(item) ?? reject(rowPath, 'Expected document data.');
    if (row[REMOVED_ROW] === true) continue;
    const key =
      (selected && selected.targetKey) || field?.targetKey || options.key;
    const id = key && keyOf((baseline || row)[key]);
    const existing =
      key && id !== undefined && id !== '' && (field?.target || selected)
        ? { key, id, ...(baseline ? { original: baseline } : {}) }
        : undefined;
    if (!existing && (selected || (field?.target && !hasBusinessRows(field))))
      reject(rowPath, 'A selected record must have a key.');
    const result = await writeRow(
      collection,
      writeColumns(field, fields, Boolean(existing)),
      row,
      rowPath,
      existing || undefined,
      {},
      options.key ?? (key || undefined),
      options.columns,
    );
    if (!field && !existing) {
      // Use a form field path so the recorded key follows field visibility.
      const first = fields.find(
        (column) =>
          Object.hasOwn(row, column.name) &&
          writeColumn(column, collection, false, options.columns),
      );
      const entry = results.findIndex(
        ({ path, key }) => path === 'values' && key === result[0],
      );
      if (first && entry >= 0)
        results[entry] = { ...results[entry], path: 'values.' + first.name };
    }
  }
  return results;
}
