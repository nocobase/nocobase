import type {
  AuthorizationContext,
  DatabaseAuthorizationConditions,
} from '@nocobase/app-plugin-authorization';
import type { CollectionDefinition, DatabaseManager } from '@nocobase/db';
import { FILE_COLUMNS } from '@nocobase/app-plugin-file/server';

import {
  RELATION_TYPES,
  SCALAR_TYPES,
  compileField,
  toMany,
  type DocumentField,
  type FieldInterface,
  type ScalarType,
  type SnapshotColumn,
} from '../../shared/definition/field-model.js';
import { FIELD_NAME, importFieldName } from '../../shared/definition/model.js';
import { fieldHelpKey, fieldTitleKey } from '../../shared/field-display.js';
import type {
  CollectionSource,
  ImportNotice,
  ImportedFields,
} from '../../shared/management-views.js';
import { COLLECTIONS, USER_COLLECTION } from '../../shared/names.js';
import { TARGET_KEY_TYPES, relationTarget } from '../documents/relations.js';
import { ApprovalFlowsError } from '../errors.js';
import { valueValidator } from './model-validation.js';

const excluded = new Set<string>([
  ...Object.values(COLLECTIONS),
  'files',
  'users',
  USER_COLLECTION,
  'session',
  'account',
  'verification',
]);
const system = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'createdById',
  'updatedById',
]);
const importable = (name: string): boolean =>
  !excluded.has(name) && !/^(?:nocobase|_|ag[A-Z])/.test(name);

async function importPermissions(
  authorization: AuthorizationContext | undefined,
  collection: string,
): Promise<true | DatabaseAuthorizationConditions | undefined> {
  if (!authorization || !importable(collection)) return;
  const decision = await authorization.authorize({
    resource: { type: 'database.collection', id: collection },
    action: 'read',
  });
  if (decision.effect === 'permit') return true;
  if (decision.effect !== 'conditional') return;
  const conditions = decision.conditions as
    DatabaseAuthorizationConditions | undefined;
  if (
    conditions?.type === 'database' &&
    conditions.collection === collection &&
    conditions.action === 'read'
  )
    return conditions;
}

type Column = NonNullable<CollectionDefinition['fields']>[number];
type Lookup = (name: string) => Promise<CollectionDefinition | undefined>;

function scalarType(field: Column): ScalarType | undefined {
  if (field.type === 'increments') return 'integer';
  return (SCALAR_TYPES as readonly string[]).includes(field.type)
    ? (field.type as ScalarType)
    : undefined;
}

function primaryKey(definition: CollectionDefinition): readonly string[] {
  const primary = definition.constraints?.flatMap((constraint) =>
    constraint.type === 'primary' ? constraint.fields : [],
  );
  return primary?.length
    ? primary
    : (definition.fields ?? [])
        .filter((field) => field.primaryKey || field.type === 'increments')
        .map(({ name }) => name);
}

function keyOptions(definition: CollectionDefinition) {
  const primary = primaryKey(definition);
  const columns = definition.fields ?? [];
  const keys = columns
    .filter(
      (field) =>
        FIELD_NAME.test(field.name) &&
        TARGET_KEY_TYPES.has(field.type) &&
        (definition.kind === 'view' ||
          field.unique ||
          (primary.length === 1 && primary[0] === field.name) ||
          definition.constraints?.some(
            (constraint) =>
              constraint.type === 'unique' &&
              constraint.fields.length === 1 &&
              constraint.fields[0] === field.name,
          )),
    )
    .map(({ name }) => name);
  return {
    key:
      primary.length === 1 && keys.includes(primary[0])
        ? primary[0]
        : undefined,
    keys,
    composite: primary.length > 1,
  };
}

async function snapshotColumns(
  definition: CollectionDefinition,
  load: Lookup,
): Promise<SnapshotColumn[]> {
  return (
    await Promise.all(
      (definition.fields ?? []).map(
        async (field): Promise<SnapshotColumn[]> => {
          if (
            FIELD_NAME.test(field.name) &&
            'target' in field &&
            typeof field.target === 'string' &&
            (RELATION_TYPES as readonly string[]).includes(field.type)
          ) {
            const name = relationTarget(field.target);
            const target = name && (await load(name));
            if (
              target &&
              FILE_COLUMNS.every((name) =>
                target.fields?.some((column) => column.name === name),
              )
            )
              return [
                {
                  name: field.name,
                  type: field.type,
                  target: 'files',
                },
              ];
          }
          const type = scalarType(field);
          return type && FIELD_NAME.test(field.name)
            ? [
                {
                  name: field.name,
                  type,
                  ...(field.nullable === undefined
                    ? {}
                    : { nullable: field.nullable }),
                  ...('length' in field && field.length
                    ? { length: field.length }
                    : {}),
                  ...('precision' in field && field.precision !== undefined
                    ? { precision: field.precision }
                    : {}),
                  ...('scale' in field && field.scale !== undefined
                    ? { scale: field.scale }
                    : {}),
                  ...('values' in field && field.values?.length
                    ? { values: field.values }
                    : {}),
                },
              ]
            : [];
        },
      ),
    )
  ).flat();
}

const nameRules: Partial<
  Record<
    ScalarType,
    readonly { kind: FieldInterface; aliases: readonly string[] }[]
  >
> = {
  string: [
    { kind: 'phone', aliases: ['phone', 'mobile', 'tel'] },
    { kind: 'email', aliases: ['email'] },
    { kind: 'url', aliases: ['url', 'website', 'link'] },
    { kind: 'textarea', aliases: ['remark', 'note', 'desc'] },
  ],
  decimal: [
    {
      kind: 'money',
      aliases: ['amount', 'price', 'cost', 'fee', 'total', 'money'],
    },
    { kind: 'percent', aliases: ['rate', 'ratio', 'percent'] },
  ],
};

const inferredInterfaces: Partial<Record<ScalarType, FieldInterface>> = {
  char: 'text',
  string: 'text',
  text: 'textarea',
  smallInt: 'integer',
  integer: 'integer',
  bigInt: 'integer',
  decimal: 'decimal',
  float: 'decimal',
  double: 'decimal',
  enum: 'select',
  boolean: 'boolean',
  date: 'date',
  datetime: 'datetime',
  datetimeTz: 'datetime',
  timestamp: 'datetime',
  time: 'time',
  json: 'json',
};

type ImportBasis = NonNullable<ImportedFields['sourceFields']>[string]['basis'];
type Note = (code: ImportNotice['code']) => void;

function mapScalar(
  column: Column,
  name: string,
  note: Note,
): { field: DocumentField; basis: ImportBasis } | undefined {
  let basis: ImportBasis = 'type';
  let field: DocumentField;
  const type = scalarType(column);
  const values = 'values' in column ? column.values : undefined;
  if (!type || (type === 'enum' && !values?.length)) {
    if (column.type !== 'native') {
      note(column.type === 'blob' ? 'useFile' : 'unsupportedType');
      return undefined;
    }
    note('nativeReadOnly');
    field = { name, type: 'text', interface: 'textarea', readOnly: true };
  } else {
    const words = column.name
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .split(/[^a-z]+/);
    const inferred = nameRules[type]?.find(({ aliases }) =>
      aliases.some((alias) => words.includes(alias)),
    )?.kind;
    if (inferred) {
      basis = 'name';
      note('nameInferred');
    }
    if (type === 'enum') {
      basis = 'schema';
      note('optionLabels');
    }
    field = {
      name,
      type,
      // UUIDs have a built-in string widget and retain their storage validation.
      ...(inferred || inferredInterfaces[type]
        ? { interface: inferred ?? inferredInterfaces[type] }
        : {}),
      ...(column.length && (type === 'char' || type === 'string')
        ? { length: column.length }
        : {}),
      ...(type === 'decimal'
        ? {
            ...(column.precision !== undefined
              ? { precision: column.precision }
              : {}),
            ...(column.scale !== undefined ? { scale: column.scale } : {}),
          }
        : {}),
      ...(type === 'enum' && values ? { values } : {}),
    };
  }

  return { field, basis };
}

async function inferRelation(
  reference: { collection: string; fields?: readonly string[] } | undefined,
  loadTarget: Lookup,
) {
  const inferredTarget = reference && relationTarget(reference.collection);
  const inferredDefinition =
    inferredTarget && importable(inferredTarget)
      ? await loadTarget(inferredTarget)
      : undefined;
  const inferredKey = inferredDefinition && keyOptions(inferredDefinition);
  const confirmedKey = reference?.fields?.[0] ?? inferredKey?.key;
  return { inferredTarget, inferredDefinition, inferredKey, confirmedKey };
}

interface RelationContext {
  definition: CollectionDefinition;
  loadTarget: Lookup;
  loadFileTarget: Lookup;
  targets: ImportedFields['targets'][number][];
}

async function mapRelation(
  column: Extract<Column, { target: string }>,
  name: string,
  { definition, loadTarget, loadFileTarget, targets }: RelationContext,
  note: Note,
): Promise<{ field: DocumentField; fileCollection?: boolean } | undefined> {
  let field: DocumentField;
  const type = column.type;
  const many = toMany(type);
  const collection = relationTarget(column.target);
  const target = collection === USER_COLLECTION ? 'users' : collection;
  if (target === 'users' || target === 'files') {
    field = {
      name,
      type,
      target,
      interface: target === 'users' ? 'user' : 'file',
    };
  } else {
    if (!target || !importable(target)) {
      note('unavailableTarget');
      return undefined;
    }
    const shape = await loadFileTarget(target);
    const targetFields = new Set(shape?.fields?.map(({ name }) => name));
    if (FILE_COLUMNS.every((column) => targetFields.has(column))) {
      return {
        fileCollection: true,
        field: {
          name,
          type,
          target: 'files',
          interface: 'file',
          ...(definition.name
            ? {
                source: {
                  collection: definition.name,
                  column: column.name,
                  target,
                },
              }
            : {}),
        },
      };
    }
    const targetDef = await loadTarget(target);
    if (!targetDef) {
      note('unavailableTarget');
      return undefined;
    }
    const metadata = keyOptions(targetDef);
    if (metadata.composite || !metadata.keys.length) note('unsupportedKey');
    const targetKey = metadata.composite
      ? undefined
      : column.targetKey && metadata.keys.includes(column.targetKey)
        ? column.targetKey
        : metadata.key;
    if (!targetKey && !metadata.composite && metadata.keys.length)
      note('chooseKey');
    note('confirmSnapshot');
    const columns = await snapshotColumns(targetDef, loadFileTarget);
    if (!targets.some((entry) => entry.collection === target))
      targets.push({
        collection: target,
        keys: metadata.composite ? [] : metadata.keys,
        columns,
      });
    field = {
      name,
      type,
      target,
      interface: many ? 'subtable' : 'record',
      ...(targetKey ? { targetKey } : {}),
    };
  }

  return { field };
}

function applyColumnDefaults(
  column: Column,
  field: DocumentField,
  note: Note,
): DocumentField {
  if (
    !field.readOnly &&
    column.nullable === false &&
    column.defaultValue === undefined
  )
    field = { ...field, nullable: false };
  if (column.defaultValue !== undefined) {
    const value = column.defaultValue;
    if (
      !field.target &&
      !field.readOnly &&
      valueValidator(compileField(field))(value)
    )
      field = { ...field, defaultValue: value };
    else note('defaultOmitted');
  }

  return field;
}

async function withSource(
  field: DocumentField,
  column: Column,
  definition: CollectionDefinition,
  inferredTarget: string | undefined,
  loadTarget: Lookup,
): Promise<DocumentField> {
  const relation = 'target' in column && typeof column.target === 'string';
  const inverse =
    relation && (column.type === 'hasMany' || column.type === 'hasOne');
  const target = relation ? relationTarget(column.target) : inferredTarget;
  const foreignKey =
    inverse && 'foreignKey' in column && typeof column.foreignKey === 'string'
      ? column.foreignKey
      : undefined;
  const sourceForeignKey =
    foreignKey && target && field.target !== 'files'
      ? (await loadTarget(target))?.fields?.find(
          ({ name }) => name === foreignKey,
        )
      : undefined;
  const foreignKeyType = sourceForeignKey && scalarType(sourceForeignKey);
  const inverseSnapshot =
    sourceForeignKey && foreignKeyType && FIELD_NAME.test(sourceForeignKey.name)
      ? {
          name: sourceForeignKey.name,
          type: foreignKeyType,
          nullable: sourceForeignKey.nullable,
        }
      : undefined;

  return {
    ...field,
    ...(inverseSnapshot && inverseSnapshot.name !== field.targetKey
      ? { snapshot: [inverseSnapshot] }
      : {}),
    ...(definition.name
      ? {
          source: {
            collection: definition.name,
            column: column.name,
            ...(target ? { target } : {}),
          },
        }
      : {}),
  };
}

/** Map metadata only. The result carries the exact relation cardinality and the columns a designer may choose. */
export async function mapImportCollection(
  definition: CollectionDefinition,
  locale: string,
  lookup: Lookup,
  loadFileTarget: Lookup = lookup,
): Promise<ImportedFields> {
  const fields: DocumentField[] = [];
  const messages: Record<string, string> = {};
  const notices: ImportNotice[] = [];
  const sourceFields: Record<
    string,
    NonNullable<ImportedFields['sourceFields']>[string]
  > = {};
  const names = new Set<string>();
  const targets: ImportedFields['targets'][number][] = [];
  const lookups = new Map<string, ReturnType<Lookup>>();
  const loadTarget: Lookup = (name) => {
    let promise = lookups.get(name);
    if (!promise) {
      promise = lookup(name);
      lookups.set(name, promise);
    }
    return promise;
  };
  const context = { definition, loadTarget, loadFileTarget, targets };
  const relationKeys = new Set(
    (definition.fields ?? []).flatMap((column) =>
      column.type === 'belongsTo' && column.foreignKey
        ? [column.foreignKey]
        : [],
    ),
  );
  const primary = new Set(primaryKey(definition));
  for (const column of definition.fields ?? []) {
    if (
      primary.has(column.name) ||
      column.primaryKey ||
      column.autoIncrement ||
      column.db?.generated ||
      system.has(importFieldName(column.name)) ||
      relationKeys.has(column.name)
    ) {
      notices.push({
        column: column.name,
        field: importFieldName(column.name),
        code: 'systemColumn',
        nativeType: column.db?.nativeType ?? column.type,
        storageType: column.type,
      });
      continue;
    }
    const physicalKey = definition.constraints?.find(
      (constraint) =>
        constraint.type === 'foreignKey' &&
        constraint.fields.length === 1 &&
        constraint.fields[0] === column.name &&
        (constraint.references.fields?.length ?? 1) === 1,
    );
    const reference =
      physicalKey?.type === 'foreignKey' ? physicalKey.references : undefined;
    const base = importFieldName(column.name);
    let name = base;
    for (let suffix = 2; names.has(name); suffix++) {
      const ending = String(suffix);
      name = base.slice(0, 63 - ending.length) + ending;
    }
    const note = (code: ImportNotice['code']) =>
      notices.push({
        column: column.name,
        field: name,
        code,
        ...(['unavailableTarget', 'unsupportedType', 'useFile'].includes(code)
          ? {
              nativeType: column.db?.nativeType ?? column.type,
              storageType: column.type,
            }
          : {}),
      });
    let field: DocumentField;
    let basis: ImportBasis;
    const { inferredTarget, inferredDefinition, inferredKey, confirmedKey } =
      await inferRelation(reference, loadTarget);
    if (
      column.target &&
      (RELATION_TYPES as readonly string[]).includes(column.type)
    ) {
      basis = 'schema';

      const mapped = await mapRelation(column, name, context, note);
      if (!mapped) continue;
      field = mapped.field;
      if (mapped.fileCollection) {
        fields.push(field);
        names.add(name);
        sourceFields[name] = { name: column.name, type: column.type, basis };
        if (column.title) messages[fieldTitleKey(name)] = column.title;
        if (column.description)
          messages[fieldHelpKey(name)] = column.description;
        if (name !== column.name) note('renamed');
        continue;
      }
    } else if (
      inferredTarget &&
      inferredDefinition &&
      inferredKey &&
      !inferredKey.composite &&
      confirmedKey &&
      inferredKey.keys.includes(confirmedKey)
    ) {
      basis = 'foreignKey';
      note('confirmSnapshot');
      if (!targets.some((entry) => entry.collection === inferredTarget))
        targets.push({
          collection: inferredTarget,
          keys: inferredKey.keys,
          columns: await snapshotColumns(inferredDefinition, loadFileTarget),
        });
      field = {
        name,
        type: 'belongsTo',
        interface: 'record',
        target: inferredTarget,
        targetKey: confirmedKey,
      };
    } else {
      const mapped = mapScalar(column, name, note);
      if (!mapped) continue;
      ({ field, basis } = mapped);
    }
    if (name !== column.name) note('renamed');

    field = applyColumnDefaults(column, field, note);
    const title = column.title || column.db?.comment;
    if (title) messages[fieldTitleKey(name)] = title;
    if (column.description) messages[fieldHelpKey(name)] = column.description;

    fields.push(
      await withSource(field, column, definition, inferredTarget, loadTarget),
    );
    names.add(name);
    sourceFields[name] = {
      name: column.name,
      type: column.db?.nativeType ?? column.type,
      basis,
    };
  }
  const key = keyOptions(definition);
  return {
    model: { fields },
    locale,
    messages,
    notices,
    sourceFields,
    sourceOrder: definition.fields?.map(({ name }) => name) ?? [],
    targets,
    keys: key.keys,
    columns: await snapshotColumns(definition, loadFileTarget),
    compositeKey: key.composite,
    ...(key.key ? { targetKey: key.key } : {}),
  };
}

export async function listImportCollections(
  database: DatabaseManager,
  authorization: AuthorizationContext | undefined,
): Promise<CollectionSource[]> {
  const sources: CollectionSource[] = [];
  const registry = database.collections();
  let cursor: string | undefined;
  do {
    const page = await registry.list({
      limit: 500,
      ...(cursor ? { cursor } : {}),
    });
    const visible = await Promise.all(
      page.items.map((item) => importPermissions(authorization, item.name)),
    );
    for (const [index, item] of page.items.entries())
      if (visible[index])
        sources.push({
          collection: item.name,
          ...(item.title ? { title: item.title } : {}),
        });
    cursor = page.nextCursor;
  } while (cursor);
  return sources.sort((a, b) => a.collection.localeCompare(b.collection));
}

export async function importCollectionFields(
  database: DatabaseManager,
  source: CollectionSource,
  locale: string,
  authorization: AuthorizationContext | undefined,
): Promise<ImportedFields> {
  const invalid = () =>
    new ApprovalFlowsError(
      'INVALID_ARGUMENT',
      'This business collection is unavailable for field import on main.',
      { field: 'fromCollection' },
    );
  if (
    (source.connection && source.connection !== 'main') ||
    !importable(source.collection)
  )
    throw invalid();
  const registry = database.collections();
  const lookup: Lookup = async (name) => {
    const granted = await importPermissions(authorization, name);
    if (!granted) return;
    const definition = await registry.get(name);
    if (!definition || granted === true) return definition;
    return {
      ...definition,
      fields: (definition.fields ?? []).filter(
        (column) =>
          granted.fields.includes(column.name) ||
          ('target' in column &&
            Boolean(column.target) &&
            (granted.allFields ||
              Object.hasOwn(granted.relations ?? {}, column.name))),
      ),
    };
  };
  const collection = await lookup(source.collection);
  if (!collection) throw invalid();
  return mapImportCollection(collection, locale, lookup, (name) =>
    registry.get(name),
  );
}
