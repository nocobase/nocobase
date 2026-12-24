/**
 * Which fields of a document a person sees and may write (`docs/approval/spec/api.md` section 2.4), from the locked
 * version's `permissions.json`. The server decides; the page only shows what it is given.
 */
import type { FlowModel } from '../compiler/index.js';
import {
  decimalText,
  modelValidators,
} from '../definitions/model-validation.js';
import type { ModelField } from '../../shared/definition/model.js';
import { ApprovalFlowsError } from '../errors.js';

import type { ApprovalFieldView, VisibleAccess } from '../../shared/views.js';

export type { ApprovalFieldView, VisibleAccess };

const RANK: Readonly<Record<VisibleAccess, number>> = {
  read: 0,
  edit: 1,
  req: 2,
};

/** Every column of a version: the system columns and each node with a column, branches included. */
export function allColumns(model: FlowModel): string[] {
  const columns = ['start', 'resubmit'];
  for (const place of model.places.values())
    if (place.node.type !== 'branch' && place.node.type !== 'plugin')
      columns.push(place.node.key);
  return columns;
}

/**
 * The access of every field `read` columns show, read-only, merged with the access `write` gives. A field `write` shows
 * keeps its access there (`edit`, `req`); one only the read columns show is `read`.
 */
export function fieldAccess(
  model: FlowModel,
  read: readonly string[],
  write?: string,
): Map<string, VisibleAccess> {
  const result = new Map<string, VisibleAccess>();
  for (const column of read)
    for (const [field, access] of model.columnFields(column))
      if (access !== 'hide' && !result.has(field)) result.set(field, 'read');
  if (write !== undefined)
    for (const [field, access] of model.columnFields(write)) {
      if (access === 'hide') continue;
      const current = result.get(field);
      if (current === undefined || RANK[access] > RANK[current])
        result.set(field, access);
    }
  return result;
}

/** The values of the visible fields, as JSON. */
export function visibleValues(
  record: Readonly<Record<string, unknown>>,
  access: ReadonlyMap<string, VisibleAccess>,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const field of access.keys()) values[field] = jsonable(record[field]);
  return values;
}

function jsonable(value: unknown): unknown {
  if (value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  return value;
}

const empty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/** Refuse fields the acting column cannot write before resolving any referenced data. */
export function checkWritable(
  model: FlowModel,
  column: string,
  values: Readonly<Record<string, unknown>>,
): void {
  const writable = model.columnFields(column);
  const refused = Object.keys(values).filter((field) => {
    const access = writable.get(field);
    if (model.documentModel.properties[field]?.readOnly) return true;
    return access !== 'edit' && access !== 'req';
  });
  if (refused.length > 0)
    throw new ApprovalFlowsError(
      'FIELD_NOT_WRITABLE',
      'Some fields cannot be written here.',
      {
        fieldViolations: refused.map((field) => ({
          field: `values.${field}`,
          description: `The field "${field}" is not writable in "${column}".`,
          reason: 'NOT_WRITABLE',
          params: {},
        })),
      },
    );
}

/** A field violation's `reason` by the JSON Schema keyword that failed; anything else is `INVALID`. */
const VIOLATION_REASONS: Readonly<Record<string, string>> = {
  maxLength: 'MAX_LENGTH',
  minLength: 'MIN_LENGTH',
  maximum: 'MAXIMUM',
  minimum: 'MINIMUM',
  exclusiveMaximum: 'EXCLUSIVE_MAXIMUM',
  exclusiveMinimum: 'EXCLUSIVE_MINIMUM',
  maxItems: 'MAX_ITEMS',
  minItems: 'MIN_ITEMS',
  pattern: 'PATTERN',
  format: 'PATTERN',
  enum: 'ENUM',
  type: 'TYPE',
  required: 'REQUIRED',
};

export function checkValues(
  model: FlowModel,
  column: string,
  values: Readonly<Record<string, unknown>>,
  options: {
    readonly current?: Readonly<Record<string, unknown>>;
    readonly required: boolean;
    /** An incomplete draft: a required field may be missing, but not hold an invalid value. */
    readonly partial?: boolean;
  },
): void {
  const validators = modelValidators(model.documentModel);
  const validate =
    options.partial && !options.required ? validators.partial : validators.full;
  if (!validate({ ...options.current, ...values }))
    throw new ApprovalFlowsError(
      'INVALID_ARGUMENT',
      'The values do not match the approval form fields.',
      {
        fieldViolations: (validate.errors ?? [])
          .filter(({ keyword }) => keyword !== 'if')
          .map((error) => ({
            field:
              'values' +
              error.instancePath
                .split('/')
                .filter(Boolean)
                .map((segment) => '.' + segment)
                .join('') +
              (error.keyword === 'required'
                ? '.' + String(error.params['missingProperty'])
                : '') +
              (error.keyword === 'additionalProperties'
                ? '.' + String(error.params['additionalProperty'])
                : ''),
            description: error.message ?? 'Invalid value',
            // The rule the value breaks, for the reader's language (`toApiError` translates it).
            reason: VIOLATION_REASONS[error.keyword] ?? 'INVALID',
            params:
              typeof error.params['limit'] === 'number'
                ? { limit: error.params['limit'] }
                : {},
          })),
      },
    );
  if (!options.required) return;
  const missing = [...model.columnFields(column)]
    .filter(([field, access]) => {
      if (access !== 'req') return false;
      const value = Object.hasOwn(values, field)
        ? values[field]
        : options.current?.[field];
      return empty(value);
    })
    .map(([field]) => field);
  if (missing.length > 0)
    throw new ApprovalFlowsError(
      'FIELD_REQUIRED',
      'Some required fields are empty.',
      {
        fieldViolations: missing.map((field) => ({
          field: `values.${field}`,
          description: `The field "${field}" is required.`,
          reason: 'REQUIRED',
          params: {},
        })),
      },
    );
}

/** Walk only document-owned fields. Imported snapshots have their own storage contract. */
function mapDecimals(
  schema: ModelField,
  value: unknown,
  decimal: (
    value: string | number,
    scale: number | undefined,
  ) => string | number,
): unknown {
  if (value === null || value === undefined) return value;
  if (
    schema.source?.type === 'decimal' &&
    schema.source.interface !== 'percent' &&
    (typeof value === 'string' || typeof value === 'number')
  )
    return decimal(value, schema.source.scale);
  if (schema.items && Array.isArray(value))
    return value.map((row) => mapDecimals(schema.items!, row, decimal));
  if (!schema.properties || typeof value !== 'object' || Array.isArray(value))
    return value;
  const properties = schema.properties;
  return Object.fromEntries(
    Object.entries(value).map(([name, entry]) => [
      name,
      Object.hasOwn(properties, name)
        ? mapDecimals(properties[name], entry, decimal)
        : entry,
    ]),
  );
}

export function storedDocumentValues<T extends Record<string, unknown>>(
  model: FlowModel,
  values: T,
): T {
  return mapDecimals(model.documentModel, values, decimalText) as T;
}

/** Hooks and the existing condition language continue to operate on numbers. */
export function numericDocumentValues<T extends Record<string, unknown>>(
  model: FlowModel,
  values: T,
): T {
  return mapDecimals(model.documentModel, values, Number) as T;
}
