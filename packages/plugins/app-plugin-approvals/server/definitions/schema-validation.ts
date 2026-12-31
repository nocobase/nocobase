/**
 * Structure checks against the published schemas (flow-json.md section 1). Ajv reports every alternative of a
 * `oneOf` that failed; for an object whose `type` picks the alternative, only that alternative's errors are kept, so
 * a missing node key reads as "Missing property key" rather than three unrelated complaints.
 */
import {
  Ajv2020,
  type ErrorObject,
  type ValidateFunction,
} from 'ajv/dist/2020.js';

import type { JsonSchema } from '../../shared/schemas/types.js';
import { extensionPoints } from './definition-schemas.js';
import { pointerSegment } from './json-source.js';

export interface SchemaViolation {
  /** A JSON Pointer to the value, or to the member for one that is not allowed. */
  readonly pointer: string;
  /** Whether `pointer` names a member key rather than a value. */
  readonly atKey: boolean;
  readonly message: string;
  readonly keyword: string;
  readonly feature?: string;
}

// Different applications can compose distinct documents with the same public $id.
const compiledBySchema = new WeakMap<JsonSchema, ValidateFunction>();
function compile(schema: JsonSchema): ValidateFunction {
  let validate = compiledBySchema.get(schema);
  if (!validate) {
    const ajv = new Ajv2020({
      allErrors: true,
      verbose: true,
      strict: true,
      strictRequired: false,
      allowUnionTypes: true,
    });
    validate = ajv.compile(schema as object);
    compiledBySchema.set(schema, validate);
  }
  return validate;
}

function resolvePointer(root: unknown, pointer: string): unknown {
  let current = root;
  for (const raw of pointer.replace(/^#/, '').split('/').slice(1)) {
    const segment = raw.replaceAll('~1', '/').replaceAll('~0', '~');
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function describeAlternative(alternative: unknown): string {
  if (!alternative || typeof alternative !== 'object') return 'a value';
  const schema = alternative as Record<string, unknown>;
  const typeConst = (
    schema['properties'] as Record<string, Record<string, unknown>> | undefined
  )?.['type']?.['const'];
  if (typeConst !== undefined) return `type ${JSON.stringify(typeConst)}`;
  if ('const' in schema) return JSON.stringify(schema['const']);
  if (Array.isArray(schema['required']))
    return `"${(schema['required'] as string[]).join('", "')}"`;
  if (typeof schema['type'] === 'string')
    return `a${/^[aeiou]/.test(schema['type']) ? 'n' : ''} ${schema['type']}`;
  return 'a value';
}

function messageOf(error: ErrorObject): string {
  const params = error.params as Record<string, unknown>;
  switch (error.keyword) {
    case 'additionalProperties':
      return `Property "${String(params['additionalProperty'])}" is not allowed`;
    case 'required':
      return `Missing property "${String(params['missingProperty'])}"`;
    case 'enum':
      return `Must be one of ${(params['allowedValues'] as unknown[]).map((value) => JSON.stringify(value)).join(', ')}`;
    case 'const':
      return `Must be ${JSON.stringify(params['allowedValue'])}`;
    case 'propertyNames':
      return `Property name "${String(params['propertyName'])}" is not valid`;
    default:
      return error.message
        ? error.message.charAt(0).toUpperCase() + error.message.slice(1)
        : 'Is not valid';
  }
}

/** Validates `value` against `schema`; an empty list means it matches. */
export function validateAgainstSchema(
  schema: JsonSchema,
  value: unknown,
): readonly SchemaViolation[] {
  const validate = compile(schema);
  if (validate(value)) return [];
  let errors = (validate.errors ?? []).filter(
    (error) => error.keyword !== 'if',
  );
  // Narrow each failed oneOf to the alternative its value's `type` picks; without one, keep only the oneOf itself.
  for (const oneOf of errors.filter((error) => error.keyword === 'oneOf')) {
    const prefix = `${oneOf.schemaPath}/`;
    const alternatives = resolvePointer(schema, oneOf.schemaPath);
    const data = resolvePointer(value, `#${oneOf.instancePath}`) as
      Record<string, unknown> | undefined;
    const picked = Array.isArray(alternatives)
      ? alternatives.findIndex(
          (
            alternative: Record<
              string,
              Record<string, Record<string, unknown>>
            >,
          ) =>
            data !== null &&
            typeof data === 'object' &&
            alternative?.['properties']?.['type']?.['const'] !== undefined &&
            alternative['properties']['type']['const'] === data['type'],
        )
      : -1;
    const passingCount = (oneOf.params as { passingSchemas?: unknown })
      .passingSchemas;
    errors = errors.filter((error) => {
      if (error === oneOf) return picked < 0;
      const inside =
        error.instancePath === oneOf.instancePath ||
        error.instancePath.startsWith(`${oneOf.instancePath}/`);
      if (!inside || !error.schemaPath.startsWith(prefix)) return true;
      return picked >= 0 && error.schemaPath.startsWith(`${prefix}${picked}/`);
    });
    if (picked < 0 && Array.isArray(alternatives))
      Object.assign(oneOf, {
        message:
          passingCount !== null && passingCount !== undefined
            ? `matches more than one of ${alternatives.map(describeAlternative).join(', ')}`
            : `must be one of ${alternatives.map(describeAlternative).join(', ')}`,
      });
  }
  const seen = new Set<string>();
  const violations: SchemaViolation[] = [];
  for (const error of errors) {
    const params = error.params as Record<string, unknown>;
    const member =
      error.keyword === 'additionalProperties'
        ? String(params['additionalProperty'])
        : error.keyword === 'propertyNames'
          ? String(params['propertyName'])
          : undefined;
    const pointer =
      member === undefined
        ? error.instancePath
        : `${error.instancePath}/${pointerSegment(member)}`;
    // propertyNames reports both the name and why; the name is enough.
    if (
      error.keyword === 'pattern' ||
      error.keyword === 'maxLength' ||
      error.keyword === 'minLength'
    )
      if (error.propertyName !== undefined) continue;
    const feature =
      error.parentSchema && extensionPoints.has(error.parentSchema)
        ? error.keyword === 'enum' && typeof error.data === 'string'
          ? error.data
          : error.keyword === 'additionalProperties'
            ? member
            : undefined
        : undefined;
    const message = feature ? unavailableMessage(feature) : messageOf(error);
    const id = `${pointer}\u0000${message}`;
    if (seen.has(id)) continue;
    seen.add(id);
    violations.push({
      pointer,
      atKey: member !== undefined,
      message,
      keyword: error.keyword,
      ...(feature ? { feature } : {}),
    });
  }
  return violations;
}

export function unavailableMessage(feature: string): string {
  return `"${feature}" is unknown or not provided by the installed plugins.`;
}
