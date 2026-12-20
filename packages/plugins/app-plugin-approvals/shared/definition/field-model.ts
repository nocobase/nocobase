import {
  relationFilterParent,
  type RelationFilterGroup,
} from './relation-filter.js';
import type { ModelField, ApprovalModel } from './model.js';

export const RELATION_TYPES = [
  'belongsTo',
  'hasOne',
  'hasMany',
  'belongsToMany',
] as const;
export const SCALAR_TYPES = [
  'char',
  'string',
  'text',
  'uuid',
  'smallInt',
  'integer',
  'bigInt',
  'decimal',
  'float',
  'double',
  'enum',
  'boolean',
  'date',
  'datetime',
  'datetimeTz',
  'timestamp',
  'time',
  'json',
] as const;

/** The first-release field catalog. Storage types are shared with db metadata. */
export const FIELD_INTERFACES = {
  text: ['string', 'char', 'text'],
  textarea: ['text', 'string'],
  phone: ['string', 'char'],
  email: ['string', 'char'],
  url: ['string', 'text'],
  integer: ['integer', 'smallInt', 'bigInt'],
  decimal: ['decimal', 'float', 'double'],
  money: ['decimal'],
  percent: ['decimal'],
  select: ['enum'],
  multiSelect: ['json'],
  boolean: ['boolean'],
  date: ['date'],
  datetime: ['datetimeTz', 'datetime', 'timestamp'],
  time: ['time'],
  user: ['belongsTo', 'hasOne', 'hasMany', 'belongsToMany'],
  record: ['belongsTo', 'hasOne'],
  subtable: ['hasMany', 'belongsToMany'],
  file: ['belongsTo', 'hasOne', 'hasMany', 'belongsToMany'],
  json: ['json'],
} as const;

export type ScalarType = (typeof SCALAR_TYPES)[number];
export type RelationType = (typeof RELATION_TYPES)[number];
export type FieldInterface = keyof typeof FIELD_INTERFACES;

export interface SnapshotColumn extends Pick<
  DocumentField,
  'length' | 'precision' | 'scale' | 'values' | 'validation'
> {
  readonly name: string;
  readonly type: ScalarType | RelationType;
  readonly target?: 'files';
  /** Scalar columns of one related record, read through the parent relation policy. */
  readonly snapshot?: readonly {
    readonly name: string;
    readonly type: ScalarType;
  }[];
  readonly nullable?: boolean;
}

/** Original business field, preserved independently of the form field's name. */
export interface FieldSource {
  readonly collection: string;
  readonly column: string;
  readonly target?: string;
}

export const NEW_ROW_ID = '__rowId';
export const REMOVED_ROW = '__removed';
export const ROW_STATE = '__state';

export function hasBusinessRows(field: DocumentField): boolean {
  return (
    toMany(field.type) &&
    Boolean(field.target) &&
    field.target !== 'users' &&
    field.target !== 'files'
  );
}

/** Snapshot columns are document inputs only on new (keyless) rows. */
export function newRowColumns(field: DocumentField): readonly SnapshotColumn[] {
  if (!hasBusinessRows(field)) return [];
  return (field.snapshot ?? []).filter(
    ({ name }) =>
      name !== field.targetKey && !relationFilterParent(field.filter, name),
  );
}

export interface DocumentField {
  readonly name: string;
  readonly type: ScalarType | RelationType;
  readonly nullable?: boolean;
  readonly defaultValue?: unknown;
  readonly length?: number;
  readonly precision?: number;
  readonly scale?: number;
  readonly values?: readonly string[];
  readonly target?: string;
  readonly targetKey?: string;
  readonly interface?: FieldInterface;
  readonly validation?: Pick<
    ModelField,
    | 'minimum'
    | 'maximum'
    | 'minLength'
    | 'maxLength'
    | 'pattern'
    | 'minItems'
    | 'maxItems'
  >;
  readonly ui?: {
    readonly title?: string;
    readonly help?: string;
    readonly labelField?: string;
    readonly readComponent?: 'text' | 'badges';
    readonly optionColors?: Readonly<Record<string, string>>;
    readonly widget?: ModelField['x-widget'];
    readonly currency?: string;
    readonly decimals?: number;
    readonly grouping?: boolean;
  };
  readonly snapshot?: readonly SnapshotColumn[];
  readonly filter?: RelationFilterGroup;
  readonly sort?: readonly string[];
  readonly readOnly?: boolean;
  readonly fields?: readonly DocumentField[];
  readonly from?: string;
  readonly source?: FieldSource;
  readonly remove?: 'detach' | 'delete';
}

export const APPROVAL_TIME_ZONE_HEADER = 'x-timezone';

export function temporalDefault(
  field: DocumentField,
  now: Date,
  timeZone?: string,
): string | undefined {
  const value = field.defaultValue;
  const today = value === '{{today}}' && field.type === 'date';
  if (!today && value !== '{{now}}') return;
  const iso = now.toISOString();
  if (field.type === 'datetimeTz' || field.type === 'timestamp') return iso;
  if (!today && field.type !== 'time' && field.type !== 'datetime') return;

  const local = wallClockIso(now, timeZone) ?? iso;
  if (today) return local.slice(0, 10);
  if (field.type === 'time') return local.slice(11, 19);
  return local.slice(0, -1);
}

function wallClockIso(now: Date, timeZone?: string): string | undefined {
  if (!timeZone || timeZone === 'UTC') return;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const { year, month, day, hour, minute, second } = Object.fromEntries(
      parts.map(({ type, value }) => [type, value]),
    );
    const milliseconds = String(now.getUTCMilliseconds()).padStart(3, '0');
    return `${year}-${month}-${day}T${hour}:${minute}:${second}.${milliseconds}Z`;
  } catch (error) {
    // API clients can omit the header or send an unsupported zone. Use UTC.
    if (!(error instanceof RangeError)) throw error;
  }
}

export interface DocumentFieldModel {
  readonly fields: readonly DocumentField[];
}

export function toMany(type: DocumentField['type']): boolean {
  return type === 'hasMany' || type === 'belongsToMany';
}

export type FieldValidationKey = keyof NonNullable<DocumentField['validation']>;

/** The validation controls and the definition check use the same field capabilities. */
export function fieldValidationKeys(
  field: DocumentField,
): readonly FieldValidationKey[] {
  if (
    ['smallInt', 'integer', 'bigInt', 'decimal', 'float', 'double'].includes(
      field.type,
    )
  )
    return ['minimum', 'maximum'];
  if (['char', 'string', 'text'].includes(field.type))
    return ['minLength', 'maxLength', 'pattern'];
  if (toMany(field.type) || field.interface === 'multiSelect')
    return ['minItems', 'maxItems'];
  return [];
}

const keyTypes: readonly ('string' | 'number')[] = ['string', 'number'];

function objectField(fields: readonly DocumentField[]): ModelField {
  return {
    type: 'object',
    properties: Object.fromEntries(
      fields.map((field) => [field.name, compileField(field)]),
    ),
    required: fields
      .filter((field) => field.nullable === false)
      .map(({ name }) => name),
    additionalProperties: false,
  };
}

export function valueAtPath(values: unknown, path: string): unknown {
  let value = values;
  for (const name of path.split('.')) {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      !Object.hasOwn(value, name)
    )
      return undefined;
    value = (value as Readonly<Record<string, unknown>>)[name];
  }
  return value;
}

function relationValue(field: DocumentField): ModelField {
  if (field.fields && !field.target) {
    return objectField(
      toMany(field.type)
        ? [{ name: 'id', type: 'uuid', nullable: false }, ...field.fields]
        : field.fields,
    );
  }
  if (field.target === 'files') {
    return {
      ...objectField([
        { name: 'fileId', type: 'string', nullable: false },
        { name: 'filename', type: 'string', nullable: false },
        { name: 'mimeType', type: 'string', nullable: false },
        { name: 'size', type: 'integer', nullable: false },
      ]),
    };
  }
  if (field.target === 'users') {
    return objectField([
      { name: 'id', type: 'string', nullable: false },
      { name: 'nickname', type: 'string', nullable: false },
    ]);
  }
  const key = field.targetKey ?? 'id';
  const columns = field.snapshot ?? [];
  const edits = objectField(field.fields ?? []);
  const addRows = hasBusinessRows(field);
  const properties = Object.fromEntries(
    columns.map(({ validation: _validation, ...column }) => [
      column.name,
      {
        ...(column.snapshot
          ? {
              ...objectField(column.snapshot),
              type: ['object', 'null'] as const,
            }
          : compileField(column)),
        source: undefined,
        readOnly: true,
      },
    ]),
  );
  return {
    type: 'object',
    properties: {
      ...properties,
      [key]: properties[key] ?? { type: keyTypes, readOnly: true },
      ...edits.properties,
      ...(addRows
        ? {
            [NEW_ROW_ID]: { type: 'string' },
            [REMOVED_ROW]: { type: 'boolean' },
            [ROW_STATE]: {
              type: 'string',
              enum: ['added', 'modified', 'removed'],
            },
          }
        : {}),
    },
    required: [
      ...(!addRows ? [key] : []),
      ...columns
        .filter((column) => column.name !== key && !addRows)
        .map(({ name }) => name),
      ...(edits.required ?? []),
    ],
    ...(addRows
      ? {
          if: { required: [key] },
          then: { required: columns.map(({ name }) => name) },
          else: {
            required: [
              NEW_ROW_ID,
              ...newRowColumns(field)
                .filter(({ nullable }) => nullable === false)
                .map(({ name }) => name),
            ],
            properties: Object.fromEntries(
              newRowColumns(field).map((column) => [
                column.name,
                compileField(column),
              ]),
            ),
          },
        }
      : {}),
    additionalProperties: false,
  };
}

export function compileField(field: DocumentField): ModelField {
  const { type, interface: kind, ui } = field;
  const { minimum, maximum } = field.validation ?? {};
  let schema: ModelField;
  let widget: ModelField['x-widget'];
  if (field.target || field.fields) {
    const item = relationValue(field);
    schema = toMany(type) ? { type: 'array', items: item } : item;
    widget =
      field.target === 'files'
        ? toMany(type)
          ? 'files'
          : 'file'
        : toMany(type)
          ? 'subtable'
          : 'json';
  } else {
    switch (type) {
      case 'json':
        schema =
          kind === 'multiSelect'
            ? {
                type: 'array',
                items: { type: 'string', enum: field.values },
                uniqueItems: true,
              }
            : {};
        break;
      case 'integer':
      case 'smallInt':
        schema = { type: 'integer' };
        break;
      case 'bigInt':
        schema = {
          type: ['integer', 'string'],
          pattern: '^-?\\d+$',
          ...(minimum !== undefined || maximum !== undefined
            ? { approvalDecimal: { scale: 0, minimum, maximum } }
            : {}),
        };
        break;
      case 'decimal':
      case 'float':
      case 'double':
        schema = { type: 'number' };
        break;
      case 'boolean':
        schema = { type: 'boolean' };
        break;
      default: {
        const formats: Partial<Record<ScalarType, string>> = {
          uuid: 'uuid',
          date: 'date',
          datetime: 'local-date-time',
          datetimeTz: 'date-time',
          timestamp: 'date-time',
          time: 'time',
        };
        schema = {
          type: 'string',
          format: formats[type as ScalarType],
          enum: field.values,
          maxLength: field.length,
        };
        break;
      }
    }
    if (kind === 'percent') schema = { ...schema, minimum: 0, maximum: 1 };
    if (kind === 'phone' || kind === 'email' || kind === 'url')
      schema = { ...schema, format: kind };
    const widgets: Partial<Record<FieldInterface, ModelField['x-widget']>> = {
      text: 'text',
      textarea: 'textarea',
      phone: 'phone',
      email: 'email',
      url: 'url',
      integer: 'number',
      decimal: 'number',
      money: 'money',
      percent: 'percent',
      json: 'json',
      multiSelect: 'multiSelect',
      time: 'time',
    };
    widget = kind ? widgets[kind] : type === 'text' ? 'textarea' : undefined;
    if (type === 'time') widget = 'time';
  }
  const nullable = field.nullable !== false;
  const types = typeof schema.type === 'string' ? [schema.type] : schema.type;
  const values = schema.enum;
  const storedDecimal = type === 'decimal' && kind !== 'percent';
  const numericSchema: ModelField = {
    ...schema,
    ...(hasBusinessRows(field) &&
    (field.validation?.minItems !== undefined ||
      field.validation?.maxItems !== undefined)
      ? {
          contains: {
            not: {
              type: 'object',
              required: [REMOVED_ROW],
              properties: { [REMOVED_ROW]: { enum: [true] } },
            },
          },
          minContains: field.validation.minItems ?? 0,
          maxContains: field.validation.maxItems,
        }
      : field.validation),
    ...(kind === 'percent'
      ? {
          minimum: Math.max(field.validation?.minimum ?? 0, 0),
          maximum: Math.min(field.validation?.maximum ?? 1, 1),
        }
      : {}),
    ...(field.length === undefined
      ? {}
      : {
          maxLength: Math.min(
            field.validation?.maxLength ?? field.length,
            field.length,
          ),
        }),
    ...(nullable && types ? { type: [...types, 'null'] } : {}),
    ...(!nullable && !types ? { not: { type: 'null' } } : {}),
    ...(nullable && values ? { enum: [...values, null] } : {}),
    ...(type === 'decimal' && field.scale !== undefined
      ? { multipleOf: 10 ** -field.scale }
      : {}),
    ...(type === 'decimal' && field.precision !== undefined
      ? {
          exclusiveMinimum: -(10 ** (field.precision - (field.scale ?? 0))),
          exclusiveMaximum: 10 ** (field.precision - (field.scale ?? 0)),
        }
      : {}),
  };
  return {
    ...(storedDecimal
      ? {
          anyOf: [
            numericSchema,
            {
              type: 'string',
              approvalDecimal: {
                ...(field.precision !== undefined
                  ? { precision: field.precision }
                  : {}),
                ...(field.scale !== undefined ? { scale: field.scale } : {}),
                ...(minimum !== undefined ? { minimum } : {}),
                ...(maximum !== undefined ? { maximum } : {}),
              },
            },
          ],
          type: nullable ? ['string', 'number', 'null'] : ['string', 'number'],
        }
      : numericSchema),
    ...(field.defaultValue === undefined ||
    field.defaultValue === '{{actor.id}}' ||
    ((field.type === 'date' ||
      field.type === 'time' ||
      field.type === 'datetime' ||
      field.type === 'datetimeTz' ||
      field.type === 'timestamp') &&
      (field.defaultValue === '{{today}}' || field.defaultValue === '{{now}}'))
      ? {}
      : { default: field.defaultValue }),
    ...(field.readOnly ? { readOnly: true } : {}),
    title: ui?.title,
    description: ui?.help,
    'x-widget': ui?.widget ?? widget,
    'x-currency': ui?.currency,
    'x-decimals': ui?.decimals ?? field.scale,
    source: field,
  };
}

export function compileFieldModel(model: DocumentFieldModel): ApprovalModel {
  const schema = objectField(model.fields);
  return {
    ...schema,
    type: 'object',
    properties: schema.properties!,
    additionalProperties: false,
  };
}

/** Writes the current package format from the existing form designer's field representation. */
export function serializeDocumentModel(
  model: ApprovalModel,
): DocumentFieldModel {
  return { fields: designerFields(model) };
}

function designerFields(model: ModelField): DocumentField[] {
  return Object.entries(model.properties ?? {}).map(([name, schema]) => {
    const nullable = !model.required?.includes(name);
    if (schema.source) {
      const { source, ...view } = schema;
      return {
        ...source,
        name,
        nullable,
        ...(schema.default === undefined &&
        source.defaultValue === '{{actor.id}}'
          ? {}
          : { defaultValue: schema.default }),
        ...(source.type === 'enum'
          ? {
              values: schema.enum?.filter(
                (value): value is string => typeof value === 'string',
              ),
            }
          : {}),
        ...(source.ui ||
        view['x-widget'] ||
        view['x-currency'] ||
        view['x-decimals'] !== undefined
          ? {
              ui: {
                ...source.ui,
                widget: view['x-widget'],
                currency: view['x-currency'],
                decimals: view['x-decimals'],
              },
            }
          : {}),
      };
    }
    const type =
      typeof schema.type === 'string'
        ? schema.type
        : schema.type?.find((item) => item !== 'null');
    const widget = schema['x-widget'];
    const values = schema.enum?.filter(
      (item): item is string => typeof item === 'string',
    );
    const types: Record<string, ScalarType> = {
      integer: 'integer',
      number: 'decimal',
      boolean: 'boolean',
      date: 'date',
      'date-time': 'datetimeTz',
      time: 'time',
      uuid: 'uuid',
    };
    const relation =
      widget === 'file' || widget === 'files' || widget === 'subtable';
    const storage = relation
      ? widget === 'file'
        ? 'belongsTo'
        : 'hasMany'
      : values?.length
        ? 'enum'
        : (types[schema.format ?? ''] ??
          types[type ?? ''] ??
          (type === 'string'
            ? widget === 'textarea'
              ? 'text'
              : 'string'
            : 'json'));
    const interfaces: Partial<Record<string, FieldInterface>> = {
      phone: 'phone',
      email: 'email',
      url: 'url',
      money: 'money',
      percent: 'percent',
    };
    const {
      minimum,
      maximum,
      minLength,
      maxLength,
      pattern,
      minItems,
      maxItems,
    } = schema;
    const validation = {
      minimum,
      maximum,
      minLength,
      maxLength,
      pattern,
      minItems,
      maxItems,
    };
    return {
      name,
      type: storage,
      nullable,
      ...(schema.default === undefined ? {} : { defaultValue: schema.default }),
      ...(values?.length && !relation ? { values } : {}),
      interface: interfaces[widget ?? ''],
      ...(widget === 'file' || widget === 'files' ? { target: 'files' } : {}),
      ...(widget === 'subtable'
        ? { fields: designerFields(schema.items ?? {}) }
        : {}),
      ...(Object.values(validation).some((value) => value !== undefined)
        ? { validation }
        : {}),
      ...(widget ||
      schema.title ||
      schema.description ||
      schema['x-decimals'] !== undefined ||
      schema['x-currency']
        ? {
            ui: {
              widget,
              title: schema.title,
              help: schema.description,
              decimals: schema['x-decimals'],
              currency: schema['x-currency'],
            },
          }
        : {}),
    };
  });
}
