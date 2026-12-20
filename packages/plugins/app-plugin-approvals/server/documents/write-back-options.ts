import { relationFilterParent } from '../../shared/definition/relation-filter.js';
import type { CollectionDefinition } from '@nocobase/db';
import { z } from 'zod';

import { dataName } from '../../shared/definition/access.js';
import {
  newRowColumns,
  type DocumentField,
} from '../../shared/definition/field-model.js';
import type { WriteBackOptions } from '../../shared/hooks.js';
import { relationBinding, type RelationBinding } from './relation-binding.js';
import { relationTarget } from './relations.js';

const columnName = z.string().min(1).max(255);
export const writeBackOptionsSchema: z.ZodType<WriteBackOptions> =
  z.strictObject({
    to: z.string().regex(/^(?:main\.)?[A-Za-z_][\w]*$/),
    columns: z
      .record(dataName, z.union([columnName, z.literal(false)]))
      .optional(),
    key: columnName.optional(),
    parentKey: columnName.optional(),
    parent: z.union([z.string(), z.number()]).optional(),
    existing: dataName.optional(),
  });

export function writeColumn(
  field: DocumentField,
  collection: string,
  existing: boolean,
  columns?: WriteBackOptions['columns'],
): string | undefined {
  if (field.readOnly) return;
  const explicit =
    columns && Object.hasOwn(columns, field.name)
      ? columns[field.name]
      : undefined;
  if (explicit === false) return;
  if (explicit) return explicit;
  const source = field.source;
  if (source && relationTarget(source.collection) === collection)
    return field.from ?? source.column;
  return field.from ?? (existing ? undefined : field.name);
}

export function writeColumns(
  field: DocumentField | undefined,
  fields: readonly DocumentField[],
  existing: boolean,
): readonly DocumentField[] {
  if (!field) return fields;
  const edits = field.fields ?? [];
  return existing ? edits : [...newRowColumns(field), ...edits];
}

export function parentLink(
  field: DocumentField,
  options: WriteBackOptions,
  table: CollectionDefinition,
): { column: string; dependency?: string } | undefined {
  function dependency(column: string) {
    return relationFilterParent(field.filter, column);
  }
  if (options.parentKey) {
    const path = dependency(options.parentKey);
    return { column: options.parentKey, ...(path ? { dependency: path } : {}) };
  }
  const matches = (table.fields ?? []).flatMap((column) => {
    if (column.type !== 'belongsTo' || !column.foreignKey) return [];
    const path = dependency(column.foreignKey);
    return path ? [{ column: column.foreignKey, dependency: path }] : [];
  });
  return matches.length === 1 ? matches[0] : undefined;
}

/** An imported subtable can recover the linking relation even after it is renamed. */
export async function sourceTableLink(
  field: DocumentField,
  to: string,
  load: (name: string) => Promise<CollectionDefinition | undefined>,
  invalid: (message: string) => never,
): Promise<RelationBinding | undefined> {
  const source = field.source;
  const ownerName = source && relationTarget(source.collection);
  if (!ownerName || !source.target || relationTarget(source.target) !== to)
    return;
  const owner = await load(ownerName);
  if (owner) return relationBinding(field, owner, source.column, invalid);
}
