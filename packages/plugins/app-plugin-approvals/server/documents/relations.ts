import { hookRestriction } from '../code/hook-data.js';
import {
  filterCondition,
  filterConditions,
  filterGroup,
  filterOperands,
  relationFilterOperators,
  relationFilterPath,
  relationFilterPaths,
  type RelationFilterCondition,
  type RelationFilterNode,
} from '../../shared/definition/relation-filter.js';
import { fieldTitleKey } from '../../shared/field-display.js';
import { USER_COLLECTION } from '../../shared/names.js';
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type {
  AuthorizationContext,
  DatabaseAuthorizationConditions,
  DatabaseAuthorizationParams,
} from '@nocobase/app-plugin-authorization';
import type {
  CollectionDefinition,
  DatabaseConnection,
  FilterAst,
  FilterGroupNode,
  FilterNode,
} from '@nocobase/db';
import type { JsonObject } from '@nocobase/lifecycle';

import {
  hasBusinessRows,
  newRowColumns,
  NEW_ROW_ID,
  REMOVED_ROW,
  toMany,
  temporalDefault,
  valueAtPath,
  type DocumentField,
} from '../../shared/definition/field-model.js';
import type { FlowModel } from '../compiler/index.js';
import { ApprovalFlowsError } from '../errors.js';
import { FILE_COLUMNS } from '@nocobase/app-plugin-file/server';
import {
  SNAPSHOT_FILE_FIELDS,
  snapshotFile,
  snapshotFileEdits,
} from './attachments.js';
import { valueValidator } from '../definitions/model-validation.js';
import { checkWritable } from './fields.js';

type Value = JsonObject[string];
type Key = string | number;
type RecordObject = Record<string, Value>;

/**
 * A relation value refused. `reason` names a rule a person can break, which `toApiError` answers in their language
 * (`validation.<reason>`); a value only a client could send keeps its English description.
 */
function invalid(path: string, description: string, reason?: string): never {
  throw new ApprovalFlowsError(
    'INVALID_ARGUMENT',
    'The relation value could not be saved.',
    {
      fieldViolations: [
        { field: path, description, ...(reason ? { reason, params: {} } : {}) },
      ],
    },
  );
}

function object(value: Value | undefined): RecordObject | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : undefined;
}

function readKey(value: Value | undefined): Key | undefined {
  return (typeof value === 'string' && value !== '') ||
    (typeof value === 'number' && Number.isSafeInteger(value))
    ? value
    : undefined;
}

export function relationTarget(target: string): string | undefined {
  const [first, name, extra] = target.split('.');
  if (!name) return first;
  return !extra && first === 'main' ? name : undefined;
}

/** Values that can identify rows without a dialect-dependent string conversion. */
export const TARGET_KEY_TYPES: ReadonlySet<string> = new Set([
  'string',
  'char',
  'uuid',
  'enum',
  'integer',
  'increments',
  'smallInt',
  'bigInt',
]);

interface Lookup {
  readonly key: Key;
  readonly path: string;
  readonly assign?: ((value: JsonObject) => void) | undefined;
}

interface Batch {
  readonly field: DocumentField;
  readonly lookups: Lookup[];
}

function rowCondition(
  name: string,
  value: string | number | boolean | null,
): FilterNode {
  if (value === null)
    return { kind: 'condition', path: [name], operator: '$empty' };
  if (typeof value === 'boolean')
    return {
      kind: 'condition',
      path: [name],
      operator: value ? '$isTruly' : '$isFalsy',
    };
  return { kind: 'condition', path: [name], operator: '$eq', value };
}

function snapshotValue(value: unknown): Value {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  return (value ?? null) as Value;
}

const unavailableMessage =
  'The related record is unavailable or you cannot read it.';

function group(
  logic: FilterGroupNode['logic'],
  items: FilterNode[],
): FilterGroupNode {
  return { kind: 'group', logic, items };
}

function businessRead(
  definition: CollectionDefinition | undefined,
  field: DocumentField,
  path: string,
  binding: (path: string) => unknown,
  reserved?: ReadonlySet<string>,
) {
  const key = field.targetKey;
  const fields = new Map(
    definition?.fields?.map((column) => [column.name, column]),
  );
  const keyField = key ? fields.get(key) : undefined;
  if (!definition || !key || !keyField || !TARGET_KEY_TYPES.has(keyField.type))
    return invalid(path, unavailableMessage, 'UNAVAILABLE');
  if (
    (definition.kind === undefined || definition.kind === 'table') &&
    !keyField.primaryKey &&
    !keyField.unique &&
    !definition.constraints?.some(
      (constraint) =>
        (constraint.type === 'primary' || constraint.type === 'unique') &&
        constraint.fields.length === 1 &&
        constraint.fields[0] === key,
    )
  )
    return invalid(
      path,
      'The relation target key must identify a single record.',
    );
  const columns = [
    ...new Set([
      key,
      ...(field.snapshot ?? [])
        .filter(({ target, snapshot }) => !target && !snapshot)
        .map(({ name }) => name),
    ]),
  ];
  for (const column of columns) {
    if (!fields.has(column))
      invalid(path, `Snapshot column "${column}" no longer exists.`);
  }
  const includes = (field.snapshot ?? [])
    .filter(({ target, snapshot }) => target === 'files' || snapshot)
    .map((column) => {
      const actual = fields.get(column.name);
      const target =
        actual &&
        'target' in actual &&
        typeof actual.target === 'string' &&
        relationTarget(actual.target);
      if (target && hookRestriction(target, reserved))
        invalid(path + '.' + column.name, unavailableMessage, 'UNAVAILABLE');
      if (!target || actual?.type !== column.type)
        return invalid(
          path + '.' + column.name,
          'The snapshot no longer points to the expected relation.',
        );
      return {
        name: column.name,
        target,
        many: toMany(column.type),
        nested: column.snapshot,
        fields:
          column.snapshot?.map((child) => child.name) ?? SNAPSHOT_FILE_FIELDS,
      };
    });
  const filterNames = filterConditions(field.filter).map(
    ({ column }) => column,
  );
  const filter = field.filter ? resolveFilter(field.filter) : undefined;
  const numeric = ['integer', 'increments', 'smallInt', 'bigInt'].includes(
    keyField.type,
  );
  return {
    path,
    key,
    columns,
    includes,
    filterColumns: [...new Set([key, ...filterNames])],
    filter,
    unresolved: Boolean(field.filter && !filter),
    keyValue: (id: Key): Key => (numeric ? id : String(id)),
  };

  function resolveFilter(node: RelationFilterNode): FilterNode | undefined {
    const nested = filterGroup(node);
    if (nested) {
      const items = nested.items.map(resolveFilter);
      const matches = items.filter((item) => item !== undefined);
      // Missing dependencies make that branch nonmatching. Only an OR can
      // still match through another branch.
      if (
        !matches.length ||
        (nested.logic === '$and' && matches.length !== items.length)
      )
        return;
      return group(nested.logic === '$and' ? 'and' : 'or', matches);
    }
    const condition = filterCondition(node as RelationFilterCondition);
    if (!condition) return invalid(path, unavailableMessage, 'UNAVAILABLE');
    const { column, operator, operand } = condition;
    const type = fields.get(column)?.type;
    if (!type || !relationFilterOperators(type).includes(operator))
      return invalid(
        path,
        `Filter column "${column}" is unavailable for ${operator}.`,
      );
    const operands = filterOperands(operand).map((value) => {
      const reference = relationFilterPath(value);
      return reference ? binding(reference) : value;
    });
    const predicate = (
      op: '$eq' | '$ne' | '$gt' | '$lt' | '$includes',
      value: unknown,
    ): FilterNode | undefined => {
      if (value === null && (op === '$eq' || op === '$ne'))
        return {
          kind: 'condition',
          path: [column],
          operator: op === '$eq' ? '$empty' : '$notEmpty',
        };
      if (type === 'boolean') {
        if (typeof value !== 'boolean' || (op !== '$eq' && op !== '$ne'))
          return;
        return rowCondition(column, op === '$eq' ? value : !value);
      }
      if (typeof value !== 'string' && typeof value !== 'number') return;
      if (op === '$includes' && typeof value !== 'string') return;
      const date = ['date', 'datetime', 'datetimeTz', 'timestamp'].includes(
        type,
      );
      return {
        kind: 'condition',
        path: [column],
        operator:
          date && op === '$gt'
            ? '$dateAfter'
            : date && op === '$lt'
              ? '$dateBefore'
              : op,
        value,
      };
    };
    if (operator === '$hasAny' || operator === '$hasAll')
      return operands.includes(undefined)
        ? undefined
        : {
            kind: 'condition',
            path: [column],
            operator: operator === '$hasAny' ? '$jsonHasSome' : '$jsonHasEvery',
            value: operands as (string | boolean | number | null)[],
          };
    if (operator === '$empty') return rowCondition(column, null);
    if (operator !== '$in') return predicate(operator, operands[0]);
    const alternatives = operands
      .map((value) => predicate('$eq', value))
      .filter((item) => item !== undefined);
    return alternatives.length ? group('or', alternatives) : undefined;
  }
}

type BusinessRead = ReturnType<typeof businessRead>;

async function readScope(
  authz: AuthorizationContext,
  collection: string,
  reads: readonly BusinessRead[],
  sortColumns: readonly string[],
): Promise<{
  scope: true | FilterAst;
  relations: Record<
    string,
    { scope: true | FilterAst; fields: readonly string[]; relations: false }
  >;
}> {
  const path = reads[0].path;
  // Database reads authorize filter and sort columns against the same
  // output grants, so the declarations in a group share one collection policy.
  const decision = await authz.authorize<DatabaseAuthorizationParams>({
    resource: { type: 'database.collection', id: collection },
    action: 'read',
    params: {
      fields: {
        output: [...new Set(reads.flatMap(({ columns }) => columns))],
        filter: [
          ...new Set(reads.flatMap(({ filterColumns }) => filterColumns)),
        ],
        sort: sortColumns,
      },
    },
  });
  if (decision.effect === 'deny') {
    if (decision.reasons.some(({ code }) => code === 'FIELD_NOT_ALLOWED')) {
      // Attribute a denied column to the declaration that needs it.
      if (reads.length > 1) {
        for (const read of reads)
          await readScope(authz, collection, [read], sortColumns);
      }
      invalid(
        path,
        'You cannot read all columns required by this relation.',
        'COLUMNS_UNREADABLE',
      );
    }
    return invalid(path, unavailableMessage, 'UNAVAILABLE');
  }
  if (decision.effect === 'permit')
    return { scope: true, relations: relationPolicy(true) };
  const conditions = decision.conditions as
    DatabaseAuthorizationConditions | undefined;
  if (
    conditions?.type !== 'database' ||
    conditions.action !== 'read' ||
    conditions.collection !== collection
  )
    return invalid(path, unavailableMessage, 'UNAVAILABLE');
  return {
    scope: conditions.scope,
    relations: relationPolicy(
      decision.reasons.some(({ code }) => code === 'UNRESTRICTED_ACCESS'),
      conditions.relations,
    ),
  };

  function relationPolicy(
    unrestricted: boolean,
    grants?: DatabaseAuthorizationConditions['relations'],
  ) {
    return Object.fromEntries(
      reads.flatMap((read) =>
        read.includes.map(({ name }) => {
          const fields = [
            ...new Set(
              reads.flatMap((item) =>
                item.includes
                  .filter((child) => child.name === name)
                  .flatMap((child) => child.fields),
              ),
            ),
          ];
          const grant =
            grants && Object.hasOwn(grants, name) ? grants[name] : undefined;
          if (
            !unrestricted &&
            (!grant ||
              !('scope' in grant) ||
              !('fields' in grant) ||
              !fields.every((field) => grant.fields.includes(field)))
          )
            return invalid(
              read.path + '.' + name,
              'You cannot read all columns required by this relation snapshot.',
              'COLUMNS_UNREADABLE',
            );
          return [
            name,
            {
              scope: grant && 'scope' in grant ? grant.scope : true,
              fields,
              relations: false,
            } as const,
          ];
        }),
      ),
    );
  }
}

async function businessRows(
  db: DatabaseConnection,
  authz: AuthorizationContext,
  collection: string,
  reads: readonly BusinessRead[],
  predicates: readonly FilterNode[],
  limit: number | undefined,
  sort: readonly string[] = [],
): Promise<readonly Record<string, unknown>[]> {
  const columns = [...new Set(reads.flatMap((read) => read.columns))];
  const sortColumns = sort.map((name) => name.replace(/^-/, ''));
  const { scope, relations } = await readScope(
    authz,
    collection,
    reads,
    sortColumns,
  );
  for (const read of reads) {
    for (const include of read.includes) {
      const target = await db.collections.get(include.target);
      if (include.nested) {
        for (const column of include.nested) {
          const type = target?.fields?.find(
            (field) => field.name === column.name,
          )?.type;
          if (
            type !== column.type &&
            !(type === 'increments' && column.type === 'integer')
          )
            invalid(
              read.path + '.' + include.name,
              'Invalid related snapshot column.',
            );
        }
        continue;
      }
      if (
        !FILE_COLUMNS.every((name) =>
          target?.fields?.some((field) => field.name === name),
        )
      )
        invalid(
          read.path + '.' + include.name,
          'The snapshot no longer points to a file collection.',
        );
    }
  }
  return db
    .repository(collection)
    .withPolicy({
      read: {
        scope,
        fields: [
          ...new Set([
            ...columns,
            ...reads.flatMap((read) => read.filterColumns),
            ...sortColumns,
          ]),
        ],
        relations,
      },
      create: false,
      update: false,
      delete: false,
    })
    .findMany({
      ...(predicates.length
        ? {
            filter: {
              kind: 'filter',
              version: 1,
              root: group('and', [...predicates]),
            } as const,
          }
        : {}),
      select: (s) => {
        const selected = s.fields(...columns);
        const [first, ...rest] = Object.keys(relations);
        if (!first) return selected;
        let result = selected.include(first, (file) =>
          file.fields(...relations[first].fields),
        );
        for (const name of rest)
          result = result.include(name, (file) =>
            file.fields(...relations[name].fields),
          );
        return result;
      },
      ...(sort.length
        ? {
            sort: (s) =>
              sort.map((name) =>
                name.startsWith('-')
                  ? s.field(name.slice(1)).desc()
                  : s.field(name).asc(),
              ),
          }
        : {}),
      ...(limit === undefined ? {} : { limit }),
    })
    .catch(() => invalid(reads[0].path, unavailableMessage, 'UNAVAILABLE'));
}

function snapshots(
  read: BusinessRead,
  rows: readonly Record<string, unknown>[],
  keys?: ReadonlySet<string>,
): Map<string, JsonObject> {
  const records = new Map<string, JsonObject>();
  for (const row of rows) {
    const key = row[read.key];
    const id = String(key);
    if (keys && (key == null || !keys.has(id))) continue;
    if (records.has(id))
      invalid(read.path, 'The target key identifies more than one record.');
    records.set(
      id,
      Object.fromEntries<Value>([
        ...read.columns.map((column): [string, Value] => [
          column,
          snapshotValue(row[column]),
        ]),
        ...read.includes.map(
          ({ name, target, many, nested }): [string, Value] => {
            if (nested) {
              const related = object(row[name] as Value);
              return [
                name,
                related
                  ? Object.fromEntries(
                      nested.map((column) => [
                        column.name,
                        snapshotValue(related[column.name]),
                      ]),
                    )
                  : null,
              ];
            }
            const value = row[name] as
              Record<string, unknown> | Record<string, unknown>[] | null;
            return [
              name,
              many
                ? (Array.isArray(value) ? value : []).map((file) =>
                    snapshotFile(target, file),
                  )
                : value && !Array.isArray(value)
                  ? snapshotFile(target, value)
                  : null,
            ];
          },
        ),
      ]),
    );
  }
  return records;
}

async function resolveBusinessBatches(
  db: DatabaseConnection,
  authz: AuthorizationContext | undefined,
  collection: string,
  batches: readonly Batch[],
  reserved: ReadonlySet<string> | undefined,
  binding: (path: string) => unknown,
): Promise<void> {
  if (!authz || hookRestriction(collection, reserved))
    invalid(batches[0].lookups[0].path, unavailableMessage, 'UNAVAILABLE');
  const definition = await db.collections.get(collection);
  const reads = batches.map(({ field, lookups }) => {
    const read = businessRead(
      definition,
      field,
      lookups[0].path,
      binding,
      reserved,
    );
    const keys = new Map(
      lookups.map(({ key }) => [String(key), read.keyValue(key)]),
    );
    return { read, keys, lookups };
  });
  const readsByFilter = new Map<string, typeof reads>();
  const missing = new Set<Lookup>();
  for (const entry of reads) {
    if (entry.read.unresolved) {
      for (const lookup of entry.lookups) missing.add(lookup);
      continue;
    }
    const signature = JSON.stringify(entry.read.filter ?? null);
    const groupReads = readsByFilter.get(signature) ?? [];
    groupReads.push(entry);
    readsByFilter.set(signature, groupReads);
  }
  for (const groupReads of readsByFilter.values()) {
    const keysByColumn = new Map<string, Set<Key>>();
    for (const { read, keys } of groupReads) {
      const columnKeys = keysByColumn.get(read.key) ?? new Set<Key>();
      for (const value of keys.values()) columnKeys.add(value);
      keysByColumn.set(read.key, columnKeys);
    }
    // Repository expresses an IN list as an OR of equalities.
    const candidates = group(
      'or',
      [...keysByColumn].flatMap(([key, values]) =>
        [...values].map((value) => rowCondition(key, value)),
      ),
    );
    const rows = await businessRows(
      db,
      authz,
      collection,
      groupReads.map(({ read }) => read),
      [
        candidates,
        ...(groupReads[0].read.filter ? [groupReads[0].read.filter] : []),
      ],
      [...keysByColumn.values()].reduce((total, keys) => total + keys.size, 1),
    );
    for (const { read, keys, lookups } of groupReads) {
      const records = snapshots(read, rows, new Set(keys.keys()));
      for (const lookup of lookups) {
        const record = records.get(String(lookup.key));
        if (record) lookup.assign?.(record);
        else missing.add(lookup);
      }
    }
  }
  if (missing.size)
    throw new ApprovalFlowsError(
      'INVALID_ARGUMENT',
      'The relation value could not be saved.',
      {
        fieldViolations: reads.flatMap(({ lookups }) =>
          lookups
            .filter((lookup) => missing.has(lookup))
            .map(({ path }) => ({
              field: path,
              description: unavailableMessage,
              reason: 'UNAVAILABLE',
              params: {},
            })),
        ),
      },
    );
}

/** Selection and submit use the same projection, system permission and field filter. */
export async function relationOptions(
  db: DatabaseConnection,
  model: FlowModel,
  reserved: ReadonlySet<string> | undefined,
  authorization: AuthorizationContext | undefined,
  fieldPath: string,
  key?: string,
  bindings: Readonly<Record<string, unknown>> = {},
  all = false,
  q?: string,
): Promise<JsonObject[]> {
  const [first, ...rest] = fieldPath.split('.');
  let field = model.documentModel.properties[first]?.source;
  for (const name of rest)
    field = field?.fields?.find((child) => child.name === name);
  if (field?.target === 'users') {
    const filter = await personFilter(db, field, (path) => bindings[path]);
    if (filter === false) return [];
    return [
      ...(
        await people(db, key === undefined ? undefined : [key], filter, q)
      ).values(),
    ];
  }
  if (!field?.target || field.target === 'files')
    return invalid('values.' + fieldPath, 'Expected a business relation.');
  const path = 'values.' + fieldPath;
  const collection = relationTarget(field.target);
  if (!collection || !authorization || hookRestriction(collection, reserved))
    return invalid(path, unavailableMessage, 'UNAVAILABLE');
  const read = businessRead(
    await db.collections.get(collection),
    field,
    path,
    (name) =>
      Object.hasOwn(bindings, name) ? (bindings[name] ?? undefined) : undefined,
    reserved,
  );
  if (read.unresolved) return [];
  if (all && (!toMany(field.type) || !field.filter))
    return invalid(path, 'Select all requires a filtered to-many relation.');
  const rows = await businessRows(
    db,
    authorization,
    collection,
    [read],
    [
      ...(key === undefined ? [] : [rowCondition(read.key, key)]),
      ...(read.filter ? [read.filter] : []),
    ],
    all ? undefined : 50,
    field.sort ?? [read.key],
  );
  return [...snapshots(read, rows).values()];
}

// A draft follows the current version. Keep the lookup contract with its snapshots until submission.
const DRAFT_RELATIONS = '__approvalDraftRelations';
const DRAFT_TRUSTED = '__approvalDraftTrusted';
const DRAFT_DEFAULTS = '__approvalDraftDefaults';
const DRAFT_LABELS = '__approvalDraftLabels';
const draftContracts = new WeakMap<
  FlowModel,
  Readonly<Record<string, string>>
>();

function relationContract(field: DocumentField): unknown {
  if (field.target && field.target !== 'users' && field.target !== 'files')
    return [
      field.name,
      field.type,
      field.target,
      field.targetKey,
      field.snapshot,
      field.filter,
      field.fields?.map(relationContract),
    ];
  const children = field.fields?.map(relationContract).filter(Boolean);
  return children?.length ? [field.name, field.type, children] : undefined;
}

function contracts(model: FlowModel): Readonly<Record<string, string>> {
  const cached = draftContracts.get(model);
  if (cached) return cached;
  const result = Object.fromEntries(
    Object.values(model.documentModel.properties).flatMap(({ source }) => {
      const contract = source && relationContract(source);
      return source && contract
        ? [
            [
              source.name,
              createHash('sha256')
                .update(JSON.stringify(contract))
                .digest('hex'),
            ],
          ]
        : [];
    }),
  );
  draftContracts.set(model, result);
  return result;
}

export function stampDraftRelations(
  model: FlowModel,
  values: JsonObject,
  snapshots: JsonObject | undefined,
): JsonObject {
  // Once editable, a field loses its server-owned provenance.
  const protectedFields = Object.keys(snapshots ?? {}).filter(
    (name) =>
      Object.hasOwn(values, name) &&
      (model.documentModel.properties[name]?.readOnly ||
        !['edit', 'req'].includes(model.access('start', name) ?? '')),
  );
  const stamps = Object.fromEntries(
    Object.entries(contracts(model)).filter(([name]) =>
      Object.hasOwn(values, name),
    ),
  );
  const defaults = Object.keys(values).filter((name) => {
    const field = model.documentModel.properties[name]?.source;
    return (
      field?.defaultValue !== undefined &&
      !['edit', 'req'].includes(model.access('start', name) ?? '')
    );
  });
  // Drafts have no pinned version. Keep only the labels of applicant inputs for later compatibility notices.
  const labels: RecordObject = {};
  for (const name of Object.keys(values)) {
    if (!['edit', 'req'].includes(model.access('start', name) ?? '')) continue;
    const translations: RecordObject = {};
    const title = model.documentModel.properties[name]?.title;
    if (title) translations[''] = title;
    for (const [locale, messages] of model.locales) {
      const label = messages[fieldTitleKey(name)];
      if (label) translations[locale] = label;
    }
    if (Object.keys(translations).length) labels[name] = translations;
  }
  return {
    ...values,
    ...(Object.keys(stamps).length ? { [DRAFT_RELATIONS]: stamps } : {}),
    ...(Object.keys(labels).length ? { [DRAFT_LABELS]: labels } : {}),
    ...(protectedFields.length ? { [DRAFT_TRUSTED]: protectedFields } : {}),
    ...(defaults.length ? { [DRAFT_DEFAULTS]: defaults } : {}),
  };
}

export function draftFieldLabel(
  model: FlowModel,
  stored: JsonObject,
  name: string,
  locale: string | undefined,
): string {
  const labels = object(object(stored[DRAFT_LABELS])?.[name]);
  const saved =
    labels?.[locale ?? ''] ?? labels?.[''] ?? Object.values(labels ?? {})[0];
  if (typeof saved === 'string' && saved) return saved;
  // Drafts saved before labels were recorded may still have a translation in the current package.
  return (
    (locale && model.locales.get(locale)?.[fieldTitleKey(name)]) ||
    model.documentModel.properties[name]?.title ||
    name
  );
}

/** An unlocked draft follows the current start column. Never use a stale snapshot as lookup input. */
export function compatibleDraft(
  model: FlowModel,
  stored: JsonObject,
): {
  values: JsonObject;
  dropped: string[];
  snapshots: JsonObject;
} {
  const snapshots: RecordObject = {};
  const stamps = object(stored[DRAFT_RELATIONS]) ?? {};
  const expected = contracts(model);
  const protectedFields = stored[DRAFT_TRUSTED];
  const defaults = stored[DRAFT_DEFAULTS];
  const values: RecordObject = {};
  const dropped: string[] = [];
  for (const [name, value] of Object.entries(stored)) {
    if (
      name === DRAFT_RELATIONS ||
      name === DRAFT_TRUSTED ||
      name === DRAFT_DEFAULTS ||
      name === DRAFT_LABELS
    )
      continue;
    const field = model.documentModel.properties[name];
    const access = model.access('start', name);
    const protectedField =
      Array.isArray(protectedFields) && protectedFields.includes(name);
    const serverDefault =
      field?.source?.defaultValue !== undefined &&
      (access === 'read' || field.source.nullable === false) &&
      ((Array.isArray(defaults) && defaults.includes(name)) ||
        // Older versions only wrote inaccessible defaults for non-nullable fields.
        (defaults === undefined &&
          field.source.nullable === false &&
          access === 'read'));
    if (
      value === null &&
      field?.source?.nullable === false &&
      !field.readOnly &&
      (access === 'edit' || access === 'req')
    ) {
      // The applicant emptied this field. Keeping it present stops its default from coming back.
      values[name] = null;
    } else if (
      field &&
      (protectedField ||
        (!field.readOnly &&
          (access === 'edit' || access === 'req' || serverDefault))) &&
      stamps[name] === expected[name] &&
      valueValidator(field)(value)
    ) {
      values[name] = value;
      if (
        protectedField &&
        (field.readOnly || (access !== 'edit' && access !== 'req'))
      )
        snapshots[name] = value;
    } else if (
      value !== null &&
      value !== '' &&
      !(Array.isArray(defaults) && defaults.includes(name))
    )
      dropped.push(name);
  }
  return { values, dropped, snapshots };
}

/** Prepare trusted snapshots and stable row IDs before the approval transaction. */
export async function prepareRelationValues(
  db: DatabaseConnection,
  model: FlowModel,
  reserved: ReadonlySet<string> | undefined,
  column: string,
  actor: {
    readonly id: string;
    readonly timeZone?: string | undefined;
    readonly authorization?: AuthorizationContext | undefined;
  },
  values: JsonObject,
  current: JsonObject,
  draft = false,
  trusted = false,
): Promise<JsonObject> {
  if (!trusted) checkWritable(model, column, values);
  const compatible = draft ? compatibleDraft(model, current) : undefined;
  if (compatible) current = compatible.values;
  const batches = new Map<string, Map<DocumentField, Batch>>();
  const personLookups: Lookup[] = [];
  const omissions: Array<{
    field: DocumentField;
    rows: Value[];
    omitted: JsonObject[];
  }> = [];
  const dependencies = new Map<DocumentField, readonly string[]>();
  const defaultTime = new Date();
  const patch = visitFields(
    Object.values(model.documentModel.properties).flatMap(({ source }) =>
      source ? [source] : [],
    ),
    values,
    current,
    'values',
    column === 'start',
    true,
  );

  const effective = { ...current, ...patch };
  const binding = (path: string): unknown =>
    valueAtPath(effective, path) ?? undefined;
  // A relation can use a snapshot from another selected record. Its key is
  // already available; the snapshot and any derived defaults arrive via lookup.
  const pending = [...batches].flatMap(([collection, declarations]) =>
    [...declarations.values()].map((batch) => ({ collection, batch })),
  );
  while (pending.length) {
    const roots = new Set(
      pending.flatMap(({ batch }) =>
        batch.lookups
          .filter(({ assign }) => assign)
          .map(({ path }) => path.split('.')[1]),
      ),
    );
    const ready = new Map<string, Batch[]>();
    const waitingCount = pending.length;
    for (let index = 0; index < pending.length;) {
      const { collection, batch } = pending[index];
      const paths = filterPaths(batch.field);
      const waiting = paths.some(
        (path) => binding(path) === undefined && roots.has(path.split('.')[0]),
      );
      if (waiting) {
        index++;
        continue;
      }
      pending.splice(index, 1);
      const scopeChanged = paths.some(
        (path) => binding(path) !== (valueAtPath(current, path) ?? undefined),
      );
      const lookups = scopeChanged
        ? batch.lookups
        : batch.lookups.filter(({ assign }) => assign);
      if (lookups.length) {
        const group = ready.get(collection) ?? [];
        group.push({ ...batch, lookups });
        ready.set(collection, group);
      }
    }
    if (pending.length === waitingCount)
      invalid(
        pending[0].batch.lookups[0].path,
        'The related record requires a value from another form field.',
      );
    for (const [collection, group] of ready)
      await resolveBusinessBatches(
        db,
        actor.authorization,
        collection,
        group,
        reserved,
        binding,
      );
  }
  if (personLookups.length) {
    const keys = [...new Set(personLookups.map(({ key }) => String(key)))];
    const records = await people(db, keys);
    for (const { key, path, assign } of personLookups) {
      const record = records.get(String(key));
      if (!record) invalid(path, unavailableMessage, 'FIELD_OUT_OF_SCOPE');
      assign?.(record);
    }
  }

  // Only omissions within the same resolved scope are edits to the old
  // business rows. A new scope replaces the previous selection.
  for (const { field, rows, omitted } of omissions) {
    if (
      filterPaths(field).every(
        (path) => binding(path) === (valueAtPath(current, path) ?? undefined),
      )
    ) {
      rows.push(...omitted);
    }
  }

  return patch;

  function filterPaths(field: DocumentField): readonly string[] {
    let paths = dependencies.get(field);
    if (!paths) {
      paths = relationFilterPaths(field.filter);
      dependencies.set(field, paths);
    }
    return paths;
  }

  // A partial update can leave the dependent relation out of its payload.
  // Validate the untouched value without adding it to the write patch.
  function retain(
    field: DocumentField,
    value: Value | undefined,
    path: string,
  ): void {
    const checkScope = filterPaths(field).length > 0;
    if (!checkScope && !field.fields?.length) return;
    const rows = Array.isArray(value) ? value : [value];
    for (const [index, entry] of rows.entries()) {
      const row = object(entry);
      if (!row || row[REMOVED_ROW] === true) continue;
      const rowPath = Array.isArray(value) ? `${path}.${index}` : path;
      if (checkScope) {
        const id = readKey(row[field.targetKey!]);
        if (id !== undefined) enqueue(field, id, rowPath);
      }
      for (const child of field.fields ?? [])
        retain(child, row[child.name], `${rowPath}.${child.name}`);
    }
  }

  function visitFields(
    fields: readonly DocumentField[],
    input: JsonObject,
    previous: JsonObject,
    path: string,
    defaults: boolean,
    top = false,
  ): RecordObject {
    const result = top ? { ...input } : { ...previous, ...input };
    for (const field of fields) {
      const name = field.name;
      // Supplied snapshots are already resolved. Missing fields still receive normal start defaults.
      if (
        top &&
        ((trusted && Object.hasOwn(input, name)) ||
          (compatible && Object.hasOwn(compatible.snapshots, name)))
      )
        continue;
      const prior = previous[name];
      const fieldPath = `${path}.${name}`;
      if (field.readOnly) {
        if (
          Object.hasOwn(input, name) &&
          !isDeepStrictEqual(input[name], prior)
        )
          invalid(fieldPath, 'The field is read-only.');
        retain(field, prior, fieldPath);
        continue;
      }
      if (!Object.hasOwn(input, name)) {
        if (
          !defaults ||
          Object.hasOwn(previous, name) ||
          field.defaultValue === undefined ||
          (top &&
            field.nullable !== false &&
            !(
              model.access(column, name) === 'read' &&
              temporalDefault(field, defaultTime, actor.timeZone) !== undefined
            ) &&
            !['req', 'edit'].includes(model.access(column, name) ?? ''))
        ) {
          retain(field, prior, fieldPath);
          continue;
        }
        const value =
          field.defaultValue === '{{actor.id}}'
            ? toMany(field.type)
              ? [actor.id]
              : actor.id
            : (temporalDefault(field, defaultTime, actor.timeZone) ??
              (field.defaultValue as Value));
        result[name] = value;
      }
      const value = result[name];
      if (value === null || value === undefined) continue;
      if (field.fields && !field.target) {
        result[name] = ownRows(field, value, prior, fieldPath);
      } else if (field.target && field.target !== 'files') {
        const key = field.target === 'users' ? 'id' : field.targetKey!;
        if (toMany(field.type)) {
          if (!Array.isArray(value))
            invalid(fieldPath, 'Expected a list of related records.');
          const previousItems = Array.isArray(prior) ? prior : [];
          const previousNew = new Map(
            previousItems.flatMap((entry) => {
              const row = object(entry);
              return row && typeof row[NEW_ROW_ID] === 'string'
                ? [[row[NEW_ROW_ID], row] as const]
                : [];
            }),
          );
          const previousByKey = new Map(
            previousItems.map((entry) => [
              String(readKey(object(entry)?.[key])),
              entry,
            ]),
          );
          const seen = new Set<string>();
          const items: Value[] = value.map(() => null);
          value.forEach((entry, index) => {
            const itemPath = `${fieldPath}.${index}`;
            const id = readKey(object(entry)?.[key] ?? entry);
            const row = object(entry);
            if (
              id === undefined &&
              row &&
              hasBusinessRows(field) &&
              !Object.hasOwn(row, key)
            ) {
              const requested = row[NEW_ROW_ID];
              const existing =
                typeof requested === 'string'
                  ? previousNew.get(requested)
                  : undefined;
              const rowId =
                existing && typeof requested === 'string'
                  ? requested
                  : randomUUID();
              if (seen.has(rowId))
                invalid(itemPath, 'Detail row IDs must be unique.');
              seen.add(rowId);
              const columns = [
                ...newRowColumns(field),
                ...(field.fields ?? []),
              ];
              const input = Object.fromEntries(
                columns.flatMap(({ name }) =>
                  Object.hasOwn(row, name) ? [[name, row[name]]] : [],
                ),
              );
              items[index] = {
                ...visitFields(columns, input, existing ?? {}, itemPath, true),
                [NEW_ROW_ID]: rowId,
              };
              return;
            }
            if (id === undefined || seen.has(String(id)))
              invalid(itemPath, 'Expected a unique related record key.');
            seen.add(String(id));
            const removed =
              hasBusinessRows(field) && row?.[REMOVED_ROW] === true;
            items[index] = prepareRecord(
              field,
              id,
              entry,
              previousByKey.get(String(id)),
              itemPath,
              removed,
            );
          });
          if (hasBusinessRows(field)) {
            const omitted: JsonObject[] = [];
            for (const [key, entry] of previousByKey) {
              if (key === 'undefined' || seen.has(key)) continue;
              omitted.push({ ...object(entry), [REMOVED_ROW]: true });
            }
            if (omitted.length) omissions.push({ field, rows: items, omitted });
          }
          result[name] = items;
        } else {
          const id = readKey(object(value)?.[key] ?? value);
          if (id === undefined)
            invalid(fieldPath, 'Expected a related record key.');
          result[name] = prepareRecord(field, id, value, prior, fieldPath);
        }
      }
    }
    return result;
  }

  function ownRows(
    field: DocumentField,
    value: Value,
    prior: Value | undefined,
    path: string,
  ): Value {
    if (!toMany(field.type)) {
      const row = object(value);
      if (!row) invalid(path, 'Expected a document-owned object.');
      return visitFields(field.fields!, row, object(prior) ?? {}, path, true);
    }
    if (!Array.isArray(value)) invalid(path, 'Expected a list of detail rows.');
    const previous = new Map(
      (Array.isArray(prior) ? prior : []).map((entry) => [
        object(entry)?.['id'],
        object(entry),
      ]),
    );
    const seen = new Set<string>();
    return value.map((entry, index) => {
      const rowPath = `${path}.${index}`;
      const row = object(entry);
      if (!row) invalid(rowPath, 'Expected a detail row.');
      const inputId = row['id'];
      const existing =
        typeof inputId === 'string' ? previous.get(inputId) : undefined;
      const id = existing ? (inputId as string) : randomUUID();
      if (seen.has(id)) invalid(rowPath, 'Detail row IDs must be unique.');
      seen.add(id);
      const values = visitFields(
        field.fields!,
        row,
        existing ?? {},
        rowPath,
        true,
      );
      values['id'] = id;
      return values;
    });
  }

  function prepareRecord(
    field: DocumentField,
    id: Key,
    input: Value,
    prior: Value | undefined,
    path: string,
    removed = false,
  ): JsonObject {
    const key = field.target === 'users' ? 'id' : field.targetKey!;
    const existing = object(prior);
    const sameKey = existing && String(readKey(existing[key])) === String(id);
    const fields = field.fields ?? [];
    const editable = (source: JsonObject | undefined): JsonObject =>
      Object.fromEntries(
        fields.flatMap(({ name }) =>
          source && Object.hasOwn(source, name) ? [[name, source[name]]] : [],
        ),
      );
    const inputEdits = editable(object(input));
    const previousEdits = editable(sameKey ? existing : undefined);
    const row = visitFields(fields, inputEdits, previousEdits, path, true);
    row[key] = id;
    if (removed) row[REMOVED_ROW] = true;
    const snapshotDefaults = fields.filter(
      (child) =>
        child.from &&
        !Object.hasOwn(inputEdits, child.name) &&
        !Object.hasOwn(previousEdits, child.name),
    );
    // A dependent filter must wait for the snapshot-derived value
    // instead of reading the column's provisional default.
    for (const child of snapshotDefaults) delete row[child.name];

    const applySnapshot = (snapshot: JsonObject): void => {
      row[key] = snapshot[key];
      if (field.target === 'users') row['nickname'] = snapshot['nickname'];
      for (const { name } of field.snapshot ?? []) row[name] = snapshot[name];
      for (const child of snapshotDefaults)
        row[child.name] = snapshot[child.from!];
      for (const child of fields) {
        if (
          child.target === 'files' &&
          child.from &&
          Object.hasOwn(inputEdits, child.name)
        )
          row[child.name] = snapshotFileEdits(
            row[child.name],
            snapshot[child.from],
          );
      }
    };

    if (sameKey) {
      applySnapshot(existing);
      if (!removed && filterPaths(field).length) enqueue(field, id, path);
    } else {
      enqueue(field, id, path, applySnapshot);
    }
    return row;
  }

  function enqueue(
    field: DocumentField,
    id: Key,
    path: string,
    assign?: Lookup['assign'],
  ): void {
    const lookup = { key: id, path, assign };
    if (field.target === 'users') {
      personLookups.push(lookup);
      return;
    }
    const collection = relationTarget(field.target!);
    if (!collection) invalid(path, unavailableMessage, 'UNAVAILABLE');
    const declarations =
      batches.get(collection) ?? new Map<DocumentField, Batch>();
    const batch = declarations.get(field) ?? { field, lookups: [] };
    batch.lookups.push(lookup);
    declarations.set(field, batch);
    batches.set(collection, declarations);
  }
}

async function personFilter(
  db: DatabaseConnection,
  field: DocumentField,
  binding: (path: string) => unknown,
): Promise<FilterNode | false | undefined> {
  if (!field.filter) return;
  const read = businessRead(
    await db.collections.get(USER_COLLECTION),
    { ...field, targetKey: 'id' },
    'values.' + field.name,
    binding,
  );
  return read.filter ?? false;
}
export async function checkPersonFields(
  db: DatabaseConnection,
  model: FlowModel,
  values: JsonObject,
  trusted?: JsonObject,
): Promise<void> {
  for (const { source } of Object.values(model.documentModel.properties)) {
    if (source?.target !== 'users') continue;
    // Only snapshots supplied by the server are exempt. A hook can still replace one.
    if (
      trusted &&
      Object.hasOwn(trusted, source.name) &&
      isDeepStrictEqual(trusted[source.name], values[source.name])
    )
      continue;
    const raw = values[source.name];
    const ids = [
      ...new Set(
        (Array.isArray(raw) ? raw : [raw]).flatMap((item) => {
          if (item == null) return [];
          const id = object(item)?.['id'];
          if (typeof id !== 'number' && typeof id !== 'string')
            invalid(
              'values.' + source.name,
              'Invalid person.',
              'FIELD_OUT_OF_SCOPE',
            );
          return [String(id)];
        }),
      ),
    ];
    if (!ids.length) continue;
    const filter = await personFilter(
      db,
      source,
      (path) => valueAtPath(values, path) ?? undefined,
    );
    if (filter === false || (await people(db, ids, filter)).size !== ids.length)
      invalid(
        'values.' + source.name,
        'Select an active person in the allowed range.',
        'FIELD_OUT_OF_SCOPE',
      );
  }
}
async function people(
  db: DatabaseConnection,
  keys: readonly string[] | undefined,
  scope?: FilterNode,
  search?: string,
): Promise<Map<string, JsonObject>> {
  const rows = await db
    .repository<{
      id: string | number;
      name?: string | null;
      username?: string | null;
    }>(USER_COLLECTION)
    .findMany({
      filter: (f) =>
        f.and([
          ...(keys ? [f.or(keys.map((id) => f.string('id').eq(id)))] : []),
          ...(scope ? [scope] : []),
          ...(search
            ? [
                f.or([
                  f.string('name').includes(search),
                  f.string('username').includes(search),
                ]),
              ]
            : []),
          f.string('kind').eq('person'),
          f.date('disabledAt').empty(),
          f.date('deletedAt').empty(),
        ]),
      select: (s) => s.fields('id', 'name', 'username'),
      limit: keys?.length ?? 50,
    });
  return new Map(
    rows.map(({ id, name, username }) => [
      String(id),
      {
        id: String(id),
        nickname: name || username || String(id),
      },
    ]),
  );
}
