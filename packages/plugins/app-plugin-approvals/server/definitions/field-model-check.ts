import { hookRestriction } from '../code/hook-data.js';
import {
  filterConditions,
  filterOperands,
  relationFilterOperators,
  relationFilterPath,
  RELATION_FILTER_OPERATORS,
  type RelationFilterGroup,
  type RelationFilterNode,
} from '../../shared/definition/relation-filter.js';
import { FILE_COLUMNS } from '@nocobase/app-plugin-file/server';
import type { DatabaseConnection } from '@nocobase/db';
import { relationTarget, TARGET_KEY_TYPES } from '../documents/relations.js';
import {
  FIELD_NAME,
  MODEL_FILE,
  type ApprovalModel,
} from '../../shared/definition/model.js';
import type { FieldPermissions } from '../../shared/definition/types.js';
import type { ApprovalProblem } from '../../shared/definition/problems.js';
import { z } from 'zod';

import {
  FIELD_INTERFACES,
  hasBusinessRows,
  RELATION_TYPES,
  SCALAR_TYPES,
  compileField,
  fieldValidationKeys,
  toMany,
  temporalDefault,
  type DocumentField,
  type DocumentFieldModel,
  type FieldValidationKey,
  type SnapshotColumn,
} from '../../shared/definition/field-model.js';
import { FIELD_WIDGETS } from '../../shared/field-display.js';
import { decimalBoundConflict, valueValidator } from './model-validation.js';

const identifier = z.string().regex(FIELD_NAME);
const targetIdentifier = z
  .string()
  .regex(/^[a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*)?$/);
const limit = z.number().int().min(0);
const validationSchema = z.strictObject({
  minimum: z.number().optional(),
  maximum: z.number().optional(),
  minLength: limit.optional(),
  maxLength: limit.optional(),
  minItems: limit.optional(),
  maxItems: limit.optional(),
  pattern: z.string().optional(),
});
const precision = limit.min(1).max(38);
const scale = limit.max(15);
export const snapshotColumnSchema: z.ZodType<SnapshotColumn> = z.strictObject({
  name: identifier,
  type: z.enum([...SCALAR_TYPES, ...RELATION_TYPES]),
  target: z.literal('files').optional(),
  snapshot: z
    .array(z.strictObject({ name: identifier, type: z.enum(SCALAR_TYPES) }))
    .min(1)
    .optional(),
  nullable: z.boolean().optional(),
  length: limit.min(1).optional(),
  precision: precision.optional(),
  scale: scale.optional(),
  values: z.array(z.string()).min(1).optional(),
  validation: validationSchema.optional(),
});

const filterScalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const filterConditionSchema = z
  .record(
    identifier,
    z.partialRecord(
      z.enum(RELATION_FILTER_OPERATORS),
      z.union([filterScalar, z.array(filterScalar).min(1).max(100)]),
    ),
  )
  .superRefine((node, ctx) => {
    const fields = Object.values(node);
    const entries = Object.entries(fields[0] ?? {});
    if (fields.length !== 1 || entries.length !== 1) {
      ctx.addIssue({
        code: 'custom',
        message: 'Use one column and operator per filter condition.',
      });
      return;
    }
    const [operator, value] = entries[0];
    if (
      ['$in', '$hasAny', '$hasAll'].includes(operator)
        ? !Array.isArray(value)
        : operator === '$empty'
          ? value !== true
          : Array.isArray(value) ||
            (operator !== '$eq' &&
              operator !== '$ne' &&
              typeof value !== 'string' &&
              typeof value !== 'number') ||
            (operator === '$includes' && typeof value !== 'string')
    )
      ctx.addIssue({ code: 'custom', message: 'Invalid filter operand.' });
  });

function filterGroupSchema(depth: number): z.ZodType<RelationFilterGroup> {
  const condition: z.ZodType<RelationFilterNode> = depth
    ? z.union([filterGroupSchema(depth - 1), filterConditionSchema])
    : filterConditionSchema;
  const items = z.array(condition).min(1).max(20);
  return z.union([
    z.strictObject({ $and: items }),
    z.strictObject({ $or: items }),
  ]);
}

const fieldSchema: z.ZodType<DocumentField> = z.lazy(() =>
  z.strictObject({
    name: identifier,
    type: z.enum([...SCALAR_TYPES, ...RELATION_TYPES]),
    nullable: z.boolean().optional(),
    defaultValue: z.unknown().optional(),
    length: limit.min(1).optional(),
    precision: precision.optional(),
    scale: scale.optional(),
    values: z.array(z.string()).min(1).optional(),
    target: targetIdentifier.optional(),
    targetKey: identifier.optional(),
    interface: z
      .enum(
        Object.keys(FIELD_INTERFACES) as [
          keyof typeof FIELD_INTERFACES,
          ...(keyof typeof FIELD_INTERFACES)[],
        ],
      )
      .optional(),
    validation: validationSchema.optional(),
    ui: z
      .strictObject({
        title: z.string().optional(),
        help: z.string().optional(),
        widget: z.enum(FIELD_WIDGETS).optional(),
        labelField: identifier.optional(),
        readComponent: z.enum(['text', 'badges']).optional(),
        optionColors: z
          .record(z.string(), z.string().regex(/^#[0-9a-fA-F]{6}$/))
          .optional(),
        currency: z
          .string()
          .regex(/^[A-Z]{3}$/)
          .optional(),
        decimals: limit.max(10).optional(),
        grouping: z.boolean().optional(),
      })
      .optional(),
    snapshot: z.array(snapshotColumnSchema).optional(),
    filter: filterGroupSchema(2).optional(),
    sort: z
      .array(z.string().regex(/^-?[a-zA-Z][a-zA-Z0-9_]{0,62}$/))
      .optional(),
    readOnly: z.boolean().optional(),
    fields: z.array(fieldSchema).optional(),
    from: identifier.optional(),
    source: z
      .strictObject({
        collection: targetIdentifier,
        column: z.string().min(1).max(255),
        target: targetIdentifier.optional(),
      })
      .optional(),
    remove: z.enum(['detach', 'delete']).optional(),
  }),
);

export const fieldModelSchema: z.ZodType<DocumentFieldModel> = z.strictObject({
  fields: z.array(fieldSchema),
});

function checkConstraints(
  field: DocumentField,
  add: (path: string, message: string) => void,
): void {
  const validation = field.validation;
  if (!validation) return;
  const keys = fieldValidationKeys(field);
  for (const key of Object.keys(validation) as FieldValidationKey[]) {
    if (!keys.includes(key))
      add(key, `"${key}" is not supported by this field type.`);
  }

  const {
    minimum,
    maximum,
    minLength,
    maxLength,
    minItems,
    maxItems,
    pattern,
  } = validation;
  if (keys.includes('minimum')) {
    if (minimum !== undefined && maximum !== undefined && minimum > maximum) {
      add('maximum', 'Maximum must be greater than or equal to minimum.');
      return;
    }
    const percent = field.interface === 'percent';
    if (percent && minimum !== undefined && minimum > 1) {
      add('minimum', 'The minimum leaves no percentage in the range 0–1.');
      return;
    }
    if (percent && maximum !== undefined && maximum < 0) {
      add('maximum', 'The maximum leaves no percentage in the range 0–1.');
      return;
    }
    const { precision, scale } = field;
    if (
      field.type === 'decimal' &&
      (precision === undefined || (scale ?? 0) <= precision)
    ) {
      const conflict = decimalBoundConflict(
        field,
        percent ? Math.max(minimum ?? 0, 0) : minimum,
        percent ? Math.min(maximum ?? 1, 1) : maximum,
      );
      if (conflict)
        add(
          conflict,
          'No value within the limits fits the decimal precision and scale.',
        );
    }
  }
  if (keys.includes('minLength')) {
    if (
      minLength !== undefined &&
      maxLength !== undefined &&
      minLength > maxLength
    )
      add('maxLength', 'Maximum length must be at least the minimum length.');
    if (field.length !== undefined) {
      if (minLength !== undefined && minLength > field.length)
        add('minLength', 'Minimum length must not exceed the storage length.');
      if (maxLength !== undefined && maxLength > field.length)
        add('maxLength', 'Maximum length must not exceed the storage length.');
    }
    if (pattern !== undefined) {
      try {
        new RegExp(pattern, 'u');
      } catch {
        add(
          'pattern',
          'The validation pattern is not a valid regular expression.',
        );
      }
    }
  }
  if (
    keys.includes('minItems') &&
    minItems !== undefined &&
    maxItems !== undefined &&
    minItems > maxItems
  )
    add('maxItems', 'Maximum items must be at least the minimum items.');
}

export function checkFieldModel(
  value: unknown,
  problem: (path: string, message: string) => void,
  permissions?: FieldPermissions,
  hookReserved?: ReadonlySet<string>,
): readonly DocumentField[] | undefined {
  const result = fieldModelSchema.safeParse(value);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const path = issue.path.length ? '/' + issue.path.join('/') : '';
      if (issue.code === 'unrecognized_keys') {
        for (const key of issue.keys)
          problem(
            path + '/' + key.replaceAll('~', '~0').replaceAll('/', '~1'),
            `Unsupported model property "${key}".`,
          );
      } else problem(path, issue.message);
    }
    return undefined;
  }

  function checkFields(
    fields: readonly DocumentField[],
    path: string,
    insideMany: boolean,
    reserved: ReadonlySet<string>,
    snapshot?: DocumentField['snapshot'],
    root = '',
  ): void {
    const names = new Set<string>();
    for (const [index, field] of fields.entries()) {
      const base = `${path}/${index}`;
      const add = (name: string, message: string): void =>
        problem(`${base}/${name}`, message);
      if (
        names.has(field.name) ||
        reserved.has(field.name) ||
        field.name === 'constructor' ||
        field.name === 'prototype'
      )
        add('name', `Field name "${field.name}" is duplicated or reserved.`);
      names.add(field.name);
      const relation = (RELATION_TYPES as readonly string[]).includes(
        field.type,
      );
      const many = toMany(field.type);
      if (
        path === '/fields' &&
        permissions &&
        field.nullable === false &&
        !field.readOnly &&
        field.defaultValue === undefined
      ) {
        const start = permissions.fields[field.name]?.start;
        if (start !== 'edit' && start !== 'req')
          add(
            'nullable',
            `"${field.name}" must have a default or let the applicant edit it at start.`,
          );
      }
      const business =
        field.target && field.target !== 'users' && field.target !== 'files';
      if (relation && !field.target && !field.fields)
        add('type', 'A relation requires a target or form fields.');
      if (field.target && !business && field.fields)
        add(
          'fields',
          'People and attachment fields cannot have editable columns.',
        );
      if (
        field.from &&
        (!snapshot?.some(
          (column) =>
            column.name === field.from &&
            (field.target === 'files'
              ? column.target === 'files' && toMany(column.type) === many
              : !relation && !column.target),
        ) ||
          field.readOnly)
      )
        add(
          'from',
          'An editable column can use from to reference a compatible snapshot column.',
        );
      if (field.type === 'belongsTo' && !field.target)
        add('type', 'A belongsTo field must select an existing record.');
      if (business && field.type === 'hasOne')
        add(
          'type',
          'A hasOne field must hold new data. Use belongsTo to select an existing record.',
        );
      if (field.remove && !hasBusinessRows(field))
        add('remove', 'A removal policy requires a business subtable.');
      for (const [index, column] of (field.snapshot ?? []).entries()) {
        checkConstraints(column, (key, message) =>
          add(`snapshot/${index}/validation/${key}`, message),
        );
        if (column.snapshot) {
          if (
            many ||
            column.target ||
            !['belongsTo', 'hasOne'].includes(column.type) ||
            new Set(column.snapshot.map(({ name }) => name)).size !==
              column.snapshot.length
          )
            add(
              'snapshot/' + index,
              'Use distinct scalar columns on a to-one snapshot.',
            );
        } else if (
          (RELATION_TYPES as readonly string[]).includes(column.type) !==
          (column.target === 'files')
        )
          add(
            'snapshot',
            'Only file relations are supported as relation snapshots.',
          );
      }
      for (const filter of filterConditions(field.filter).flatMap(
        ({ operand }) => filterOperands(operand),
      )) {
        if (typeof filter !== 'string' || !filter.startsWith('{{values.'))
          continue;
        const path = relationFilterPath(filter);
        if (!path || !validDependency(path, root || field.name))
          add(
            'filter',
            'Reference a scalar value, target key, or scalar snapshot in another form field.',
          );
      }
      if (!relation && (field.target || field.fields))
        add('type', 'Only a relation can use target or fields.');
      if (
        field.interface &&
        !(FIELD_INTERFACES[field.interface] as readonly string[]).includes(
          field.type,
        )
      )
        add('interface', 'This interface does not support the storage type.');
      if (
        (field.interface === 'user' && field.target !== 'users') ||
        (field.interface === 'file' && field.target !== 'files') ||
        (field.interface === 'record' &&
          !business &&
          !(field.fields && !field.target))
      )
        add('interface', 'This interface requires its corresponding target.');
      if (
        field.ui?.labelField &&
        (!business ||
          (field.ui.labelField !== field.targetKey &&
            !field.snapshot?.some(
              ({ name, target }) => name === field.ui?.labelField && !target,
            )))
      )
        add(
          'ui/labelField',
          'Choose the target key or a scalar snapshot column for display.',
        );
      if (field.ui?.readComponent === 'badges' && !field.values?.length)
        add('ui/readComponent', 'Only choices can be shown as badges.');
      if (
        field.ui?.optionColors &&
        Object.keys(field.ui.optionColors).some(
          (value) => !field.values?.includes(value),
        )
      )
        add('ui/optionColors', 'Colors must refer to existing option values.');
      if (
        field.target === 'users' &&
        filterConditions(field.filter).some(
          ({ column }) => !['id', 'username', 'name'].includes(column),
        )
      )
        add('filter', 'Use id, username or name to filter people.');
      if (business && field.target) {
        const target = relationTarget(field.target);
        const reason = target && hookRestriction(target, hookReserved);
        if (reason) add('target', reason);
      }
      if (business && !field.targetKey)
        add('targetKey', 'A business relation requires one target key.');
      if (
        !business &&
        (field.targetKey ||
          field.snapshot ||
          (field.filter && field.target !== 'users') ||
          field.sort)
      )
        add(
          'target',
          'Only a business relation accepts targetKey, snapshot, filter and sort.',
        );
      if (field.target?.includes('.') && !field.target.startsWith('main.'))
        add(
          'target',
          'Business relations currently require the main data source.',
        );
      if (
        field.snapshot &&
        new Set(field.snapshot.map(({ name }) => name)).size !==
          field.snapshot.length
      )
        add('snapshot', 'Snapshot column names must be unique.');
      if (field.readOnly && field.nullable === false)
        add(
          'nullable',
          'An automatically generated field must allow empty values.',
        );
      if (
        (field.type === 'enum' || field.interface === 'multiSelect') !==
        Boolean(field.values)
      )
        add('values', 'Only enum and multi-select fields require values.');
      if (field.values && new Set(field.values).size !== field.values.length)
        add('values', 'Option values must be unique.');
      if (
        (field.precision !== undefined || field.scale !== undefined) &&
        field.type !== 'decimal'
      )
        add('precision', 'Precision and scale require decimal storage.');
      if (field.precision !== undefined && (field.scale ?? 0) > field.precision)
        add('scale', 'Scale must not exceed precision.');
      if (field.fields) {
        if (insideMany && many && !business)
          add(
            'fields',
            'Document-owned to-many relations cannot be nested inside detail rows.',
          );
        checkFields(
          field.fields,
          base + '/fields',
          insideMany || many,
          new Set(
            business
              ? [
                  field.targetKey ?? '',
                  ...(field.snapshot ?? []).map(({ name }) => name),
                ]
              : many
                ? ['id']
                : [],
          ),
          business ? field.snapshot : undefined,
          root || field.name,
        );
      }
      let validConstraints = true;
      checkConstraints(field, (key, message) => {
        validConstraints = false;
        add(`validation/${key}`, message);
      });
      if (!validConstraints || field.defaultValue === undefined) continue;
      try {
        const validate = valueValidator(compileField(field));
        if (field.defaultValue === '{{actor.id}}') {
          if (field.target !== 'users')
            add(
              'defaultValue',
              'The actor default is only available for people fields.',
            );
          else {
            const actor = { id: 'actor', nickname: 'Actor' };
            if (!validate(many ? [actor] : actor))
              add(
                'defaultValue',
                'The actor default does not match the field.',
              );
          }
        } else if (
          (field.target && field.target !== 'users') ||
          !validate(temporalDefault(field, new Date(0)) ?? field.defaultValue)
        ) {
          add('defaultValue', 'The default value does not match the field.');
        }
      } catch {
        add('validation', 'The field has invalid validation constraints.');
      }
    }
  }

  function validDependency(path: string, root: string): boolean {
    const parts = path.split('.');
    if (parts[0] === root) return false;
    let fields = result.data!.fields;
    for (const [index, name] of parts.entries()) {
      const field = fields.find((candidate) => candidate.name === name);
      if (!field || toMany(field.type)) return false;
      if (
        field.target &&
        index === parts.length - 2 &&
        (parts[index + 1] ===
          (field.target === 'users' ? 'id' : field.targetKey) ||
          field.snapshot?.some(
            ({ name, type }) => name === parts[index + 1] && type !== 'json',
          ))
      )
        return true;
      if (index === parts.length - 1)
        return !field.target && !field.fields && field.type !== 'json';
      fields = field.fields ?? [];
    }
    return false;
  }

  checkFields(result.data.fields, '/fields', false, new Set());
  return result.data.fields;
}

/** Online checks can validate the declared projection against live metadata. */
export async function checkRelationTargets(
  model: ApprovalModel,
  db: DatabaseConnection,
  reserved?: ReadonlySet<string>,
): Promise<ApprovalProblem[]> {
  const problems: ApprovalProblem[] = [];
  const definitions = new Map<
    string,
    ReturnType<DatabaseConnection['collections']['get']>
  >();
  const add = (path: string, message: string): void => {
    problems.push({
      level: 'error',
      code: 'MODEL_INVALID',
      file: MODEL_FILE,
      path,
      message,
    });
  };

  function get(name: string) {
    let load = definitions.get(name);
    if (!load) {
      load = db.collections.get(name);
      definitions.set(name, load);
    }
    return load;
  }

  await visit(
    Object.values(model.properties).flatMap(({ source }) =>
      source ? [source] : [],
    ),
    '/fields',
  );
  return problems;

  async function visit(
    fields: readonly DocumentField[],
    path: string,
  ): Promise<void> {
    for (const [index, field] of fields.entries()) {
      const base = `${path}/${index}`;
      if (field.fields) await visit(field.fields, base + '/fields');
      if (!field.target || ['users', 'files'].includes(field.target)) continue;
      const name = relationTarget(field.target);
      // checkFieldModel already reports unsupported connections and reserved targets.
      if (!name || hookRestriction(name, reserved)) continue;
      const definition = await get(name);
      if (!definition) {
        add(base + '/target', `Collection "${name}" is unavailable on main.`);
        continue;
      }
      const columns = new Map(
        definition.fields?.map((column) => [column.name, column]),
      );
      const byName = new Map(
        definition.fields?.map((column) => [column.name, column.type]),
      );
      if (
        field.targetKey &&
        !TARGET_KEY_TYPES.has(byName.get(field.targetKey) ?? '')
      )
        add(
          base + '/targetKey',
          'The target key must be a scalar identifier column.',
        );
      for (const [columnIndex, snapshot] of (field.snapshot ?? []).entries()) {
        const actual = byName.get(snapshot.name);
        if (!actual)
          add(
            `${base}/snapshot/${columnIndex}/name`,
            `Snapshot column "${snapshot.name}" does not exist.`,
          );
        else if (
          actual !== snapshot.type &&
          !(actual === 'increments' && snapshot.type === 'integer')
        )
          add(
            `${base}/snapshot/${columnIndex}/type`,
            `Snapshot column "${snapshot.name}" has storage type "${actual}".`,
          );
        else if (snapshot.snapshot || snapshot.target === 'files') {
          const relation = columns.get(snapshot.name);
          const target =
            relation &&
            'target' in relation &&
            typeof relation.target === 'string' &&
            relationTarget(relation.target);
          const reason = target && hookRestriction(target, reserved);
          if (reason) {
            add(`${base}/snapshot/${columnIndex}/name`, reason);
            continue;
          }
          const related = target ? await get(target) : undefined;
          if (snapshot.snapshot) {
            for (const [i, child] of snapshot.snapshot.entries()) {
              const type = related?.fields?.find(
                (field) => field.name === child.name,
              )?.type;
              if (
                type !== child.type &&
                !(type === 'increments' && child.type === 'integer')
              )
                add(
                  base + '/snapshot/' + columnIndex + '/snapshot/' + i,
                  'Invalid related snapshot column.',
                );
            }
          } else if (
            !related ||
            !FILE_COLUMNS.every((name) =>
              related.fields?.some((field) => field.name === name),
            )
          )
            add(
              `${base}/snapshot/${columnIndex}/target`,
              'The snapshot must point to a file collection.',
            );
        }
      }
      for (const { column, operator } of filterConditions(field.filter)) {
        const type = byName.get(column);
        if (!type || !relationFilterOperators(type).includes(operator))
          add(
            base + '/filter',
            `Filter column "${column}" does not exist or does not support ${operator}.`,
          );
      }
    }
  }
}
