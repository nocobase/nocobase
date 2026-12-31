import type { CollectionDefinition } from '@nocobase/db';

import type { DocumentField } from '../../shared/definition/field-model.js';
import { toMany } from '../../shared/definition/field-model.js';
import { relationTarget } from './relations.js';

export function primaryKey(
  definition: CollectionDefinition,
): string | undefined {
  const columns =
    definition.constraints?.find((constraint) => constraint.type === 'primary')
      ?.fields ??
    definition.fields
      ?.filter((field) => field.primaryKey || field.type === 'increments')
      .map(({ name }) => name);
  return columns?.length === 1 ? columns[0] : undefined;
}

export type RelationBinding =
  | {
      readonly kind: 'inverse';
      readonly target: string;
      readonly sourceKey: string;
      readonly foreignKey: string;
      readonly single: boolean;
    }
  | {
      readonly kind: 'join';
      readonly target: string;
      readonly sourceKey: string;
      readonly through: string;
      readonly foreignKey: string;
      readonly targetKey: string;
      readonly otherKey: string;
    };

export function relationBinding(
  field: DocumentField,
  owner: CollectionDefinition,
  name: string,
  invalid: (message: string) => never,
): RelationBinding | undefined {
  if (field.target === 'files') return;
  const column = owner.fields?.find(({ name: column }) => column === name);
  const inverse = column?.type === 'hasOne' || column?.type === 'hasMany';
  const join = column?.type === 'belongsToMany';
  if (!inverse && !join) return;
  const table = column.target && relationTarget(column.target);
  if (!table)
    return invalid('The business relation must use a main collection.');
  if (field.target && relationTarget(field.target) !== table)
    return invalid(
      'The selected and destination records must use the same table.',
    );
  if ((column.type !== 'hasOne') !== toMany(field.type))
    return invalid(
      'The business relation and the form field must have the same cardinality.',
    );
  const sourceKey = column.sourceKey ?? primaryKey(owner);
  if (!sourceKey) return invalid('The parent table needs a single source key.');
  const foreignKey = column.foreignKey;
  if (!foreignKey) return invalid('The business relation needs a foreign key.');
  if (join) {
    const through = column.through && relationTarget(column.through);
    if (!through || !column.otherKey || !column.targetKey)
      return invalid(
        'The many-to-many relation needs a join table and both keys.',
      );
    return {
      kind: 'join',
      target: table,
      sourceKey,
      through,
      foreignKey,
      otherKey: column.otherKey,
      targetKey: column.targetKey,
    };
  }
  return {
    kind: 'inverse',
    target: table,
    sourceKey,
    foreignKey,
    single: !toMany(field.type),
  };
}
