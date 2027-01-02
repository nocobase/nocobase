/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Collection, Field } from '@nocobase/database';
import type { AdminField, FieldKind, FieldOption } from '../common/types';

const MAIN = 'main';
const USER_COLLECTION_ORIGIN = '@nocobase/plugin-data-source-main';
const USERS = 'users';
/** Never available to anonymous visitors, whatever the data source reports about them. */
const DENIED = new Set([
  USERS,
  'roles',
  'rolesUsers',
  'storages',
  'attachments',
  'authenticators',
  'applications',
  'applicationPlugins',
  'collections',
  'fields',
  'workflows',
  'publicFormsV2',
  'publicFormsV2Uploads',
]);

/** Only these interfaces can be published. Everything else, such as rich text, JSON or formulas, stays private. */
const KIND_BY_INTERFACE: Record<string, FieldKind> = {
  input: 'text',
  textarea: 'textarea',
  email: 'email',
  phone: 'phone',
  url: 'url',
  integer: 'integer',
  number: 'number',
  percent: 'percent',
  checkbox: 'boolean',
  select: 'select',
  radioGroup: 'select',
  multipleSelect: 'multiSelect',
  checkboxGroup: 'multiSelect',
  date: 'date',
  datetime: 'datetime',
  datetimeNoTz: 'datetimeNoTz',
  // Visitors send a point in time like for any other date. The column turns it into seconds or milliseconds.
  unixTimestamp: 'datetime',
  time: 'time',
  color: 'color',
};
const RELATION_INTERFACES = new Set(['m2o', 'obo', 'oho', 'o2m', 'm2m', 'mbm', 'attachment']);
/** Associations where the related record holds the key. Linking one writes to it. */
const OWNING_TYPES = new Set(['HasOne', 'HasMany']);
const GENERATED_TYPES = new Set(['snowflakeId', 'uid', 'nanoid', 'uuid', 'sequence']);
const TITLE_TYPES = new Set(['string', 'text', 'integer', 'bigInt', 'uid', 'nanoid', 'uuid', 'sequence']);
const SCOPE_KINDS = new Set<FieldKind>(['text', 'integer', 'number', 'boolean', 'select']);

type Association = {
  associationType: string;
  targetKey?: string;
  sourceKey?: string;
  foreignKey?: string;
  through?: { model: { name: string } };
  options?: { targetKey?: string };
};

const isMultiple = ({ associationType }: Association) => /(Many|Array)$/.test(associationType);

export const isUsers = (name: string) => name === USERS;

const isFileCollection = (collection: Collection) => collection.options.template === 'file';

function isOwnCollection(collection: Collection, dataSource: string) {
  if (DENIED.has(collection.name) || collection.options.dataCategory === 'system') {
    return false;
  }
  // Tables that belong to plugins, such as departments, are not created by users of the main data source.
  return (
    dataSource !== MAIN ||
    (collection.options.loadedFromCollectionManager === true && collection.options.origin === USER_COLLECTION_ORIGIN)
  );
}

/** Whether a form may write to this collection. */
export function canReceiveSubmissions(
  collection: Collection | undefined,
  dataSource: string,
): collection is Collection {
  return (
    !!collection &&
    isOwnCollection(collection, dataSource) &&
    !isFileCollection(collection) &&
    !collection.options.view &&
    !(collection.options.isThrough && collection.options.autoCreate) &&
    !['view', 'sql'].includes(collection.options.template)
  );
}

function canProvideOptions(collection: Collection | undefined, dataSource: string): collection is Collection {
  return (
    !!collection &&
    !isFileCollection(collection) &&
    ((dataSource === MAIN && isUsers(collection.name)) || isOwnCollection(collection, dataSource))
  );
}

const titleOf = (field: Field) => String(field.options.uiSchema?.title || field.name);
const collectionTitle = (collection: Collection) => String(collection.options.title || collection.name);
const isPrivate = (field: Field) => field.options.hidden === true || field.options.type === 'password';

export function fieldOptions(field: Field): FieldOption[] {
  const items: unknown = field.options.uiSchema?.enum;
  if (!Array.isArray(items)) {
    return [];
  }
  return items.map((item) =>
    item && typeof item === 'object'
      ? { value: item.value, label: String(item.label ?? item.value) }
      : { value: item, label: String(item) },
  );
}

export function associationOf(collection: Collection, name: string) {
  return collection.model.associations[name] as unknown as Association | undefined;
}

/** The column that identifies the related records of a field. It is what a visitor sends to choose one. */
export function valueKeyOf(association: Association, target: Collection) {
  // Like in the database layer: a single record is found by the primary key, whatever the options of the field say.
  const { associationType: type, targetKey, options } = association;
  const own = type === 'HasMany' ? options?.targetKey : type === 'HasOne' ? undefined : targetKey;
  return own ?? target.model.primaryKeyAttribute;
}

export function titleFieldsOf(target: Collection) {
  return target.getFields().filter((field) => {
    if (isUsers(target.name)) {
      return field.name === 'nickname';
    }
    return !isPrivate(field) && !!field.options.interface && TITLE_TYPES.has(field.options.type);
  });
}

export function scopeFieldsOf(target: Collection) {
  return target
    .getFields()
    .filter((field) => !isPrivate(field) && SCOPE_KINDS.has(KIND_BY_INTERFACE[field.options.interface]));
}

function isGenerated(collection: Collection, name: string | undefined) {
  const field = name ? collection.getField(name) : undefined;
  return (
    !!name &&
    (!!collection.model.rawAttributes[name]?.autoIncrement ||
      (GENERATED_TYPES.has(field?.options.type) && field?.options.autoFill !== false))
  );
}

/**
 * The fields of related records that visitors may create, or undefined when they may not. The database links a record
 * instead of creating one as soon as it is sent with a key. So keys are never offered, and they must be generated.
 */
function describeNested(
  collection: Collection,
  association: Association,
  target: Collection,
  dataSource: string,
): AdminField['nested'] {
  const { associationType: type, targetKey, sourceKey, foreignKey, through } = association;
  const isOwning = OWNING_TYPES.has(type);
  const primaryKey = target.model.primaryKeyAttribute;
  if (
    !canReceiveSubmissions(target, dataSource) ||
    !isGenerated(target, primaryKey) ||
    (!isOwning && !isGenerated(target, targetKey)) ||
    (!/^BelongsTo(Array)?$/.test(type) && !isGenerated(collection, sourceKey))
  ) {
    return undefined;
  }
  const keys = ['id', primaryKey, target.filterTargetKey, targetKey, association.options?.targetKey].flat();
  const isLink = (name: string) => {
    const inner = associationOf(target, name);
    // The relation that leads back is set by the database, and so is its foreign key.
    return (
      keys.includes(name) ||
      (isOwning && (name === foreignKey || inner?.foreignKey === foreignKey)) ||
      (!!through && inner?.through?.model.name === through.model.name)
    );
  };
  const fields = target
    .getFields()
    .filter((field) => !isLink(field.name))
    .map((field) => describeField(target, field, dataSource, true))
    .filter((field): field is AdminField => field !== null);
  return fields.length
    ? { target: target.name, targetTitle: collectionTitle(target), multiple: isMultiple(association), fields }
    : undefined;
}

/**
 * Describes what a visitor could fill in, or returns null when the field can never be published. Inside of a sub-form
 * or a sub-table there are no files and no further levels.
 */
export function describeField(
  collection: Collection,
  field: Field,
  dataSource: string,
  isInside = false,
): AdminField | null {
  const base = { name: field.name, title: titleOf(field) };
  const rules: unknown = field.options.validation?.rules;
  const required = Array.isArray(rules) && rules.some((rule) => rule?.name === 'required');
  if (isPrivate(field) || !field.options.interface) {
    return null;
  }

  if (RELATION_INTERFACES.has(field.options.interface)) {
    const target = collection.db.getCollection(field.options.target);
    const association = associationOf(collection, field.name);
    if (!target || !association) {
      return null;
    }
    const isOwning = OWNING_TYPES.has(association.associationType);
    if (!isOwning && !association.targetKey) {
      return null;
    }
    const isArray = association.associationType === 'BelongsToArray';
    const multiple = isMultiple(association);
    if (isFileCollection(target)) {
      if (isArray || isOwning || isInside) {
        return null;
      }
      // The file manager only stores files for the main data source.
      const single = field.options.uiSchema?.['x-component-props']?.multiple === false;
      return dataSource === MAIN ? { ...base, kind: 'file', required, file: { multiple: multiple && !single } } : null;
    }
    const titleFields = titleFieldsOf(target).map((item) => ({ name: item.name, title: titleOf(item) }));
    const nested = isInside ? undefined : describeNested(collection, association, target, dataSource);
    // Choosing a record that will belong to the new one changes it, which needs the same permission as creating one.
    const canChoose = isOwning
      ? !isInside && canReceiveSubmissions(target, dataSource) && isGenerated(collection, association.sourceKey)
      : canProvideOptions(target, dataSource);
    if (!canChoose || !titleFields.length) {
      return nested ? { ...base, kind: 'nested', required, nested } : null;
    }
    return {
      ...base,
      kind: 'relation',
      required,
      ...(nested ? { nested } : {}),
      relation: {
        target: target.name,
        targetTitle: collectionTitle(target),
        isUsers: isUsers(target.name),
        multiple,
        isExclusive: isOwning,
        isTree: target.options.template === 'tree' && !!target.treeParentField,
        titleFields,
        scopeFields: scopeFieldsOf(target).map((item) => ({
          name: item.name,
          title: titleOf(item),
          kind: KIND_BY_INTERFACE[item.options.interface],
          options: fieldOptions(item),
        })),
      },
    };
  }

  const kind = KIND_BY_INTERFACE[field.options.interface];
  const isForeignKey =
    field.options.isForeignKey ||
    Object.values(collection.model.associations).some(
      (item) => item.associationType === 'BelongsTo' && item.foreignKey === field.name,
    );
  if (!kind || isForeignKey || field.options.primaryKey || field.options.autoIncrement) {
    return null;
  }
  return {
    ...base,
    kind,
    required,
    ...(kind === 'select' || kind === 'multiSelect' ? { options: fieldOptions(field) } : {}),
  };
}

export function describeFields(collection: Collection, dataSource: string) {
  return collection
    .getFields()
    .map((field) => describeField(collection, field, dataSource))
    .filter((field): field is AdminField => field !== null);
}
