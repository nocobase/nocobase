import { relationFilterPaths } from './relation-filter.js';
import {
  compileFieldModel,
  hasBusinessRows,
  newRowColumns,
  toMany,
  type DocumentField,
  type DocumentFieldModel,
} from './field-model.js';
import type { ValueType } from '../expressions.js';
import {
  FIELD_WIDGETS,
  type FieldsFileEntry,
  type FieldFacts,
  type FieldWidget,
} from '../field-display.js';

export const MODEL_FILE = 'model.json';
export const FIELD_NAME: RegExp = /^[a-zA-Z][a-zA-Z0-9_]{0,62}$/;

export function importFieldName(name: string): string {
  const [first, ...rest] = name.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  const camel = first
    ? first[0].toLowerCase() +
      first.slice(1) +
      rest.map((part) => part[0].toUpperCase() + part.slice(1)).join('')
    : 'field';
  const valid = /^[a-z]/.test(camel) ? camel : 'field' + camel;
  return (
    ['constructor', 'prototype'].includes(valid) ? valid + 'Value' : valid
  ).slice(0, 63);
}

type SchemaType =
  'string' | 'number' | 'integer' | 'boolean' | 'object' | 'array' | 'null';

export interface ModelField {
  readonly type?: SchemaType | readonly SchemaType[];
  readonly title?: string;
  readonly description?: string;
  readonly format?: string;
  readonly pattern?: string;
  readonly multipleOf?: number;
  readonly anyOf?: readonly ModelField[];
  readonly approvalDecimal?: {
    readonly precision?: number;
    readonly scale?: number;
    readonly minimum?: number;
    readonly maximum?: number;
  };
  readonly exclusiveMinimum?: number;
  readonly exclusiveMaximum?: number;
  readonly uniqueItems?: boolean;
  readonly not?: ModelField;
  readonly if?: ModelField;
  readonly then?: ModelField;
  readonly else?: ModelField;
  readonly source?: DocumentField;
  readonly readOnly?: boolean;
  readonly enum?: readonly unknown[];
  readonly default?: unknown;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minItems?: number;
  readonly maxItems?: number;
  readonly contains?: ModelField;
  readonly minContains?: number;
  readonly maxContains?: number;
  readonly properties?: Readonly<Record<string, ModelField>>;
  readonly required?: readonly string[];
  readonly items?: ModelField;
  readonly additionalProperties?: boolean | ModelField;
  readonly 'x-widget'?: FieldWidget;
  readonly 'x-decimals'?: number;
  readonly 'x-currency'?: string;
}

export interface ApprovalModel extends ModelField {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, ModelField>>;
  readonly additionalProperties?: boolean;
}

/** Field types used by conditions and the default form. */
export function modelValueType(field: ModelField): ValueType | 'relation' {
  if (field.source?.type === 'decimal') return 'number';
  const declared: readonly SchemaType[] =
    typeof field.type === 'string'
      ? [field.type]
      : Array.isArray(field.type)
        ? field.type
        : [];
  const types = declared
    .filter((type) => type !== 'null')
    .map((type) => (type === 'integer' ? 'number' : type));
  if (new Set(types).size !== 1) return 'unknown';
  switch (types[0]) {
    case 'array':
    case 'object':
      return 'relation';
    case 'number':
    case 'boolean':
      return types[0];
    case 'string':
      return field.format === 'date' ||
        field.format === 'date-time' ||
        field.format === 'local-date-time'
        ? 'date'
        : 'string';
    default:
      return 'unknown';
  }
}

/** How a condition reads the whole field: one that holds several values is a list. */
export function conditionValueType(field: ModelField): ValueType | 'relation' {
  return field.items ? 'list' : modelValueType(field);
}

export function modelFieldAt(
  model: ApprovalModel | undefined,
  path: string,
): ModelField | undefined {
  const [name, ...segments] = path.split('.');
  let field = model?.properties[name];
  for (const child of segments)
    field = (field?.items ?? field)?.properties?.[child];
  return field;
}

export function modelDisplayEntry(
  field: ModelField | undefined,
): FieldsFileEntry | undefined {
  if (!field) return undefined;
  const widget = field['x-widget'];
  const decimals = field['x-decimals'];
  const currency = field['x-currency'];
  const entry: FieldsFileEntry = {
    ...(widget && (FIELD_WIDGETS as readonly string[]).includes(widget)
      ? { widget }
      : {}),
    ...(typeof decimals === 'number' ? { decimals } : {}),
    ...(typeof currency === 'string' ? { currency } : {}),
  };
  return Object.keys(entry).length ? entry : undefined;
}

export function readDocumentModel(
  text: string | undefined,
): DocumentFieldModel | undefined {
  if (!text) return undefined;
  try {
    const parsed = JSON.parse(text) as DocumentFieldModel | null;
    if (parsed && Array.isArray(parsed.fields)) return parsed;
  } catch {
    // The draft check reports the location of invalid JSON.
  }
  return undefined;
}

export function parseDocumentModel(
  text: string | undefined,
): ApprovalModel | undefined {
  const model = readDocumentModel(text);
  try {
    return model && compileFieldModel(model);
  } catch {
    return undefined;
  }
}

export function modelFields(model: ApprovalModel | undefined): FieldFacts[] {
  const properties = model?.properties;
  if (
    !properties ||
    typeof properties !== 'object' ||
    Array.isArray(properties)
  )
    return [];
  return Object.entries(properties).flatMap(([name, field]) => {
    if (!field || typeof field !== 'object') return [];
    const type = modelValueType(field);
    const source = field.source;
    const target = source?.target;
    const filterPaths = relationFilterPaths(source?.filter);
    const item = field.items ?? field;
    const names = target
      ? [
          ...new Set([
            ...(source?.snapshot ?? []).map(({ name }) => name),
            ...(source?.fields ?? []).map(({ name }) => name),
          ]),
        ]
      : source?.fields?.map(({ name }) => name);
    const columns =
      names && item.properties
        ? modelFields({
            type: 'object',
            properties: Object.fromEntries(
              names.flatMap((name) => {
                const column = item.properties![name];
                return column ? [[name, column]] : [];
              }),
            ),
          }).map((column) => ({
            ...column,
            from: item.properties![column.name]?.source?.from,
            ...((source ? newRowColumns(source) : []).some(
              ({ name }) => name === column.name,
            )
              ? { editOnNewRow: true }
              : {}),
            widget: item.properties![column.name]?.['x-widget'],
          }))
        : undefined;
    const values =
      source?.values ??
      (Array.isArray(field.enum) &&
      field.enum.every((value) => value === null || typeof value === 'string')
        ? field.enum.filter(
            (value): value is string => typeof value === 'string',
          )
        : undefined);
    return [
      {
        name,
        type:
          source?.type === 'bigInt'
            ? 'bigInt'
            : source?.type === 'decimal'
              ? 'decimal'
              : source?.type === 'time' || source?.type === 'datetime'
                ? source.type === 'datetime'
                  ? 'localDatetime'
                  : 'time'
                : values
                  ? 'enum'
                  : type === 'number'
                    ? field.type === 'integer' ||
                      field.source?.type === 'integer' ||
                      field.source?.type === 'smallInt'
                      ? 'integer'
                      : 'number'
                    : type === 'date'
                      ? field.format !== 'date'
                        ? 'datetime'
                        : 'date'
                      : type === 'unknown' ||
                          type === 'relation' ||
                          type === 'list'
                        ? 'json'
                        : type,
        title: field.title,
        description: field.description,
        readOnly: field.readOnly,
        ...(source?.ui?.grouping === undefined
          ? {}
          : { grouping: source.ui.grouping }),
        ...(source?.ui?.readComponent
          ? { readComponent: source.ui.readComponent }
          : {}),
        ...(source?.ui?.optionColors
          ? { optionColors: source.ui.optionColors }
          : {}),
        ...(target && target !== 'files'
          ? {
              relation: {
                kind: target === 'users' ? 'person' : 'business',
                targetKey: target === 'users' ? 'id' : source.targetKey!,
                ...(source.ui?.labelField
                  ? { labelField: source.ui.labelField }
                  : {}),
                multiple: toMany(source.type),
                ...(hasBusinessRows(source) ? { addRows: true } : {}),
                ...(filterPaths.length ? { filterPaths } : {}),
                ...(toMany(source.type) &&
                Object.keys(source.filter ?? {}).length
                  ? { selectAll: true }
                  : {}),
              },
            }
          : {}),
        defaultValue: field.default,
        ...(columns?.length ? { columns } : {}),
        values,
        required:
          Array.isArray(model.required) && model.required.includes(name),
      },
    ];
  });
}

/** UI defaults for fresh fields (ui.md 5.6). Stored permission cells still govern existing fields. */
export function newFieldPermissions(
  required: boolean,
  nodes: readonly string[],
  readOnly = false,
): Readonly<Record<string, 'req' | 'edit' | 'read'>> {
  return {
    start: readOnly ? 'read' : required ? 'req' : 'edit',
    resubmit: readOnly ? 'read' : 'edit',
    ...Object.fromEntries(nodes.map((key) => [key, 'read'])),
  };
}
