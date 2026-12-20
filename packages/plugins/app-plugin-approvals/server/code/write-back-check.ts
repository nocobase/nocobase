import type { CollectionDefinition, DatabaseConnection } from '@nocobase/db';
import { writableFields } from '@nocobase/db';
import { FILE_COLUMNS } from '@nocobase/app-plugin-file/server';

import type {
  HookAccess,
  DataOperation,
} from '../../shared/definition/access.js';
import {
  hasBusinessRows,
  toMany,
  type DocumentField,
} from '../../shared/definition/field-model.js';
import type { ApprovalModel } from '../../shared/definition/model.js';
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import { relationTarget, TARGET_KEY_TYPES } from '../documents/relations.js';
import { primaryKey, relationBinding } from '../documents/relation-binding.js';
import {
  parentLink,
  sourceTableLink,
  writeBackOptionsSchema,
  writeColumn,
  writeColumns,
} from '../documents/write-back-options.js';
import { hookRestriction } from './hook-data.js';
import type { HookSource } from './hook-source.js';

export async function checkWriteBackCalls(
  sources: ReadonlyMap<string, HookSource>,
  model: ApprovalModel,
  access: HookAccess[],
  db: DatabaseConnection | undefined,
  reserved?: ReadonlySet<string>,
): Promise<ApprovalProblem[]> {
  const fields = Object.values(model.properties).flatMap(({ source }) =>
    source ? [source] : [],
  );

  const definitions = new Map<
    string,
    Promise<CollectionDefinition | undefined>
  >();
  const problems: ApprovalProblem[] = [];

  for (const { writeBacks } of sources.values()) {
    for (const { node, field: name, options: raw } of writeBacks) {
      const file = node.getSourceFile();
      const { line, character } = file.getLineAndCharacterOfPosition(
        node.getStart(file),
      );
      const report = (message: string): void => {
        problems.push({
          level: 'error',
          code: 'HOOKS_DATA_NOT_ALLOWED',
          file: file.fileName,
          line: line + 1,
          column: character + 1,
          message,
        });
      };
      try {
        const parsed = writeBackOptionsSchema.safeParse(raw);
        if (!parsed.success)
          fail(
            'Use a statically declared writeBack destination and column names.',
          );
        const options = parsed.data;
        const field = fields.find((candidate) => candidate.name === name);
        if (name !== null && (!field || (!field.fields && !field.target)))
          fail(
            'Pass ctx.values or a top-level relation or group to writeBack.',
          );
        const to = relationTarget(options.to)!;
        if (field?.target && relationTarget(field.target) !== to)
          fail(
            'The writeBack destination must match the selected record table.',
          );
        const existing =
          options.existing &&
          fields.find(({ name }) => name === options.existing);
        if (
          options.existing &&
          (!existing ||
            !existing.target ||
            !existing.targetKey ||
            relationTarget(existing.target) !== to ||
            toMany(existing.type) ||
            field?.target)
        )
          fail(
            'The writeBack existing option must name a to-one selection in the destination table.',
          );

        const table = await definition(to);
        const mode = field?.target || existing ? 'update' : 'create';
        const link =
          table && field && toMany(field.type)
            ? parentLink(field, options, table)
            : undefined;
        if (
          (options.parentKey || options.parent !== undefined) &&
          (!field || !toMany(field.type))
        )
          fail('A writeBack parent requires a subtable.');
        const imported =
          field && !link && options.parent !== undefined
            ? await sourceTableLink(field, to, definition, fail)
            : undefined;
        if (options.parent !== undefined && !link && !imported && table)
          fail('Specify the parent foreign key for writeBack.');
        const foreignKey =
          link?.column ??
          (imported?.kind === 'inverse' ? imported.foreignKey : undefined);
        if (foreignKey && table) {
          column(table, foreignKey, true);
          if (options.parent === undefined && !link?.dependency)
            fail('Specify a parent key value or use a dependent filter.');
          recordAccess(to, 'create');
          if (field?.target) {
            if (
              field.targetKey !== foreignKey &&
              !field.snapshot?.some(({ name }) => name === foreignKey)
            )
              fail(`Include "${foreignKey}" in the related record snapshot.`);
            if (field.remove === 'delete') recordAccess(to, 'delete');
            else recordAccess(to, 'update');
          }
        }
        if (imported?.kind === 'join') {
          const edge = (await definition(imported.through))!;
          recordAccess(imported.through, 'read');
          for (const name of [imported.foreignKey, imported.otherKey]) {
            column(edge, name, true);
            recordAccess(imported.through, 'create');
          }
          if (
            field?.target &&
            field.targetKey !== imported.targetKey &&
            !field.snapshot?.some(({ name }) => name === imported.targetKey)
          )
            fail(
              `Include "${imported.targetKey}" in the related record snapshot.`,
            );
        }
        recordAccess(to, mode);
        if (
          table &&
          (options.key || field?.targetKey || (existing && existing.targetKey))
        )
          key(
            table,
            options.key ?? field?.targetKey ?? (existing && existing.targetKey),
          );
        else if (table && mode === 'create') key(table, primaryKey(table));
        const mapped = writeColumns(field, fields, mode === 'update');
        const newFields =
          field && hasBusinessRows(field)
            ? writeColumns(field, fields, false)
            : [];
        if (newFields.length) recordAccess(to, 'create');
        for (const name of Object.keys(options.columns ?? {}))
          if (![...mapped, ...newFields].some((child) => child.name === name))
            fail(`Unknown writeBack field "${name}".`);
        if (table) {
          await checkColumns(
            table,
            to,
            mapped,
            mode,
            options.columns,
            (existing || field)?.snapshot,
            foreignKey,
            (existing || field)?.targetKey,
          );
          if (newFields.length)
            await checkColumns(
              table,
              to,
              newFields,
              'create',
              options.columns,
              undefined,
              foreignKey,
            );
        }
      } catch (error) {
        if (!(error instanceof InvalidWriteBack)) throw error;
        report(error.message);
      }
    }
  }
  return problems;

  function recordAccess(table: string, operation: DataOperation) {
    const reason = hookRestriction(table, reserved);
    if (reason) fail(reason);
    access.push({
      connection: 'main',
      collection: table,
      operations: [operation],
    });
  }

  async function definition(
    name: string,
  ): Promise<CollectionDefinition | undefined> {
    if (!db) return;
    let request = definitions.get(name);
    if (!request) {
      request = db.collections.get(name);
      definitions.set(name, request);
    }
    const table = await request;
    if (!table || (table.kind && table.kind !== 'table'))
      fail(`WriteBack collection "${name}" is unavailable on main.`);
    return table;
  }

  function column(table: CollectionDefinition, name: string, writable = false) {
    const result = table.fields?.find((field) => field.name === name);
    if (!result)
      fail(`Business column "${table.name}.${name}" does not exist.`);
    if (writable && !writableFields(table).includes(name))
      fail(`Business column "${table.name}.${name}" is not writable.`);
    return result;
  }

  function key(table: CollectionDefinition, name: string | undefined) {
    if (!name || !TARGET_KEY_TYPES.has(column(table, name).type))
      fail(`WriteBack collection "${table.name}" needs a single scalar key.`);
  }

  async function checkColumns(
    table: CollectionDefinition,
    to: string,
    fields: readonly DocumentField[],
    operation: 'create' | 'update',
    mappings?: Readonly<Record<string, string | false>>,
    snapshot?: DocumentField['snapshot'],
    parentKey?: string,
    recordKey?: string,
  ): Promise<void> {
    for (const field of fields) {
      const name = writeColumn(field, to, operation === 'update', mappings);
      if (!name || name === parentKey || name === recordKey) continue;
      const member = column(table, name);
      const link = relationBinding(field, table, name, fail);
      if (link) {
        key(table, link.sourceKey);
        const target = (await definition(link.target))!;
        if (link.kind === 'inverse') {
          column(target, link.foreignKey, true);
          recordAccess(link.target, field.target ? 'update' : 'create');
          if (
            field.target &&
            field.targetKey !== link.foreignKey &&
            !field.snapshot?.some(({ name }) => name === link.foreignKey)
          )
            fail(
              `Include "${link.foreignKey}" in the related record snapshot.`,
            );
          if (field.target && field.remove === 'delete')
            recordAccess(link.target, 'delete');
        } else {
          const edge = (await definition(link.through))!;
          column(edge, link.foreignKey, true);
          column(edge, link.otherKey, true);
          recordAccess(link.through, 'create');
          if (operation === 'update') {
            recordAccess(link.through, 'read');
            recordAccess(link.through, 'delete');
          }
          if (
            field.target &&
            field.targetKey !== link.targetKey &&
            !field.snapshot?.some(({ name }) => name === link.targetKey)
          )
            fail(`Include "${link.targetKey}" in the related record snapshot.`);
        }
        if (!field.target) {
          recordAccess(link.target, 'create');
          key(
            target,
            link.kind === 'join' ? link.targetKey : primaryKey(target),
          );
        }
        await checkColumns(
          target,
          link.target,
          field.fields ?? [],
          field.target ? 'update' : 'create',
          undefined,
          field.snapshot,
          link.kind === 'inverse' ? link.foreignKey : undefined,
          field.targetKey,
        );
        continue;
      }
      if (
        operation === 'update' &&
        !snapshot?.some(
          (item) =>
            item.name === name ||
            (member.type === 'belongsTo' && item.name === member.foreignKey),
        )
      )
        fail(`Include "${name}" in the snapshot before writing it back.`);
      if (field.target === 'files') {
        if (
          (member.type !== 'belongsTo' && member.type !== 'belongsToMany') ||
          toMany(field.type) !== toMany(member.type)
        )
          fail(
            `Map "${name}" to an attachment relation with the same cardinality.`,
          );
        const files = member.target && relationTarget(member.target);
        if (!files) fail(`File relation "${name}" needs a main collection.`);
        const metadata = (await definition(files))!;
        for (const columnName of FILE_COLUMNS)
          column(metadata, columnName, true);
        key(metadata, 'id');
        recordAccess(files, 'create');
        if (member.type === 'belongsToMany') {
          const sourceKey = member.sourceKey ?? primaryKey(table);
          key(table, sourceKey);
          if (
            operation === 'update' &&
            sourceKey !== recordKey &&
            !snapshot?.some(({ name }) => name === sourceKey)
          )
            fail(`Include "${sourceKey}" in the attachment relation snapshot.`);
          const edge = member.through && relationTarget(member.through);
          if (!edge || !member.foreignKey || !member.otherKey)
            fail(`File relation "${name}" needs join metadata.`);
          const metadata = (await definition(edge))!;
          recordAccess(edge, 'read');
          recordAccess(edge, 'delete');
          for (const joinKey of [member.foreignKey, member.otherKey]) {
            column(metadata, joinKey, true);
            recordAccess(edge, 'create');
          }
          continue;
        }
      }
      if (member.type === 'belongsTo') {
        if (!member.foreignKey)
          fail(`Business relation "${name}" needs a foreign key.`);
        column(table, member.foreignKey, true);
        recordAccess(to, operation);
        if (field.fields && !field.target) {
          const target = member.target && relationTarget(member.target);
          if (!target)
            fail(`Business relation "${name}" needs a main collection.`);
          const metadata = (await definition(target))!;
          key(metadata, member.targetKey ?? primaryKey(metadata));
          recordAccess(target, 'create');
          await checkColumns(metadata, target, field.fields, 'create');
        }
        continue;
      }
      column(table, name, true);
      recordAccess(to, operation);
    }
  }
}

class InvalidWriteBack extends Error {}

function fail(message: string): never {
  throw new InvalidWriteBack(message);
}
