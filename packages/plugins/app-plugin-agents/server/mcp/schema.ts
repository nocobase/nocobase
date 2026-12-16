/**
 * The input schema of an MCP action, from the operation the API document describes rather than from the CLI command's
 * flattened flags: path and query parameters and the JSON body's fields become the properties of one object, local
 * `$ref`s are expanded, and what JSON Schema clients do not read (OpenAPI's `nullable`, `type: ['string', 'null']`,
 * `example`, `x-*` extensions, response-only fields) is cleaned away.
 */
import type { ApiDocument, CliCommand } from '@nocobase/app-server/router';

type Json = Record<string, unknown>;

/** How deep `$ref`s are expanded before a schema is left open (`{}`). */
const MAX_DEPTH = 12;

/** The largest page an action may ask for; a larger value is lowered to it. */
export const MAX_PAGE_SIZE = 50;

/** Parameters and body fields that set a page size. */
export const PAGE_SIZE_FIELDS: ReadonlySet<string> = new Set([
  'pageSize',
  'limit',
  'perPage',
]);

/** Keys a JSON Schema client either does not read or that only OpenAPI defines. */
const DROPPED = new Set([
  'nullable',
  'discriminator',
  'xml',
  'externalDocs',
  'example',
  'deprecated',
  'readOnly',
  'writeOnly',
  '$schema',
  '$id',
  '$anchor',
  '$comment',
  '$defs',
  'definitions',
  'contentMediaType',
  'contentEncoding',
  'contentSchema',
]);

const isObject = (value: unknown): value is Json =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** The value a local reference (`#/components/schemas/Name`) names; undefined for any other. */
function target(document: ApiDocument, ref: string): unknown {
  if (!ref.startsWith('#/')) return undefined;
  let current: unknown = document;
  for (const part of ref.slice(2).split('/')) {
    const key = part.replaceAll('~1', '/').replaceAll('~0', '~');
    if (!isObject(current) || !Object.hasOwn(current, key)) return undefined;
    current = current[key];
  }
  return current;
}

/** `value` with its own `$ref` followed, once or more; undefined when it points nowhere. */
export function dereference<T>(
  document: ApiDocument,
  value: unknown,
): T | undefined {
  let current = value;
  const seen = new Set<string>();
  while (isObject(current) && typeof current.$ref === 'string') {
    if (seen.has(current.$ref)) return undefined;
    seen.add(current.$ref);
    current = target(document, current.$ref);
  }
  return current as T | undefined;
}

const isNullSchema = (value: unknown): boolean =>
  isObject(value) &&
  (value.type === 'null' ||
    (Array.isArray(value.type) &&
      value.type.length === 1 &&
      value.type[0] === 'null'));

/**
 * `schema` as plain JSON Schema: local references expanded (a cycle or anything past `MAX_DEPTH` is left open), `null`
 * removed from types and unions, and OpenAPI-only and response-only keys dropped.
 */
export function cleanSchema(
  document: ApiDocument,
  schema: unknown,
  refs: ReadonlySet<string> = new Set(),
  depth = 0,
): Json {
  if (!isObject(schema)) return {};
  if (depth > MAX_DEPTH) return {};
  let node = schema;
  let seen = refs;
  if (typeof node.$ref === 'string') {
    const ref = node.$ref;
    if (seen.has(ref)) return {};
    const resolved = target(document, ref);
    if (!isObject(resolved)) return {};
    seen = new Set([...seen, ref]);
    // Sibling keys of a `$ref` (OpenAPI 3.1) refine the target, such as a description.
    const { $ref: _ref, ...siblings } = node;
    node = { ...resolved, ...siblings };
  }
  const result: Json = {};
  for (const [key, value] of Object.entries(node)) {
    if (DROPPED.has(key) || key.startsWith('x-') || key === '$ref') continue;
    switch (key) {
      case 'type': {
        if (Array.isArray(value)) {
          const types = value.filter((type) => type !== 'null');
          if (types.length === 1) result.type = types[0];
          else if (types.length > 1) result.type = types;
        } else if (value !== 'null') result.type = value;
        break;
      }
      case 'properties': {
        if (!isObject(value)) break;
        const properties: Json = {};
        for (const [name, property] of Object.entries(value)) {
          const resolved = dereference<Json>(document, property);
          // A field the server fills in is not an input.
          if (resolved?.readOnly === true) continue;
          properties[name] = cleanSchema(document, property, seen, depth + 1);
        }
        result.properties = properties;
        break;
      }
      case 'required': {
        if (Array.isArray(value))
          result.required = (value as unknown[]).filter(
            (name): name is string => typeof name === 'string',
          );
        break;
      }
      case 'items':
      case 'additionalProperties':
      case 'not':
      case 'contains':
      case 'propertyNames':
      case 'unevaluatedProperties':
      case 'unevaluatedItems': {
        result[key] =
          typeof value === 'boolean'
            ? value
            : cleanSchema(document, value, seen, depth + 1);
        break;
      }
      case 'prefixItems': {
        if (Array.isArray(value))
          result.prefixItems = value.map((item) =>
            cleanSchema(document, item, seen, depth + 1),
          );
        break;
      }
      case 'patternProperties': {
        if (!isObject(value)) break;
        result.patternProperties = Object.fromEntries(
          Object.entries(value).map(([pattern, item]) => [
            pattern,
            cleanSchema(document, item, seen, depth + 1),
          ]),
        );
        break;
      }
      case 'anyOf':
      case 'oneOf':
      case 'allOf': {
        if (!Array.isArray(value)) break;
        const branches = value
          .filter((branch) => key === 'allOf' || !isNullSchema(branch))
          .map((branch) => cleanSchema(document, branch, seen, depth + 1));
        if (branches.length === 0) break;
        result[key] = branches;
        break;
      }
      case 'examples': {
        if (Array.isArray(value)) result.examples = value;
        break;
      }
      default:
        result[key] = value;
    }
  }
  // A union left with one branch is that branch.
  for (const key of ['anyOf', 'oneOf'] as const) {
    const branches = result[key];
    if (Array.isArray(branches) && branches.length === 1) {
      delete result[key];
      const [only] = branches as Json[];
      for (const [name, value] of Object.entries(only ?? {}))
        if (!(name in result)) result[name] = value;
    }
  }
  // Keep only the required fields that stayed (a response-only one was removed).
  if (Array.isArray(result.required) && isObject(result.properties)) {
    const properties = result.properties;
    result.required = (result.required as unknown[]).filter(
      (name) => typeof name === 'string' && name in properties,
    );
    if ((result.required as unknown[]).length === 0) delete result.required;
  }
  return result;
}

/** Where an input field goes in the request. */
export type FieldLocation = 'path' | 'query' | 'body';

/** An action's input: its JSON Schema and where each property goes, or `body` for a body given whole. */
export interface ActionInput {
  readonly schema: Json;
  readonly fields: Readonly<Record<string, FieldLocation>>;
  /** The whole JSON body is the `body` property rather than spread across the others. */
  readonly wholeBody: boolean;
  /** Page sizes sent as `MAX_PAGE_SIZE` when left out, since the operation's own default could be larger. */
  readonly pageSizes: readonly string[];
  /** The operation's `Idempotency-Key` header, sent fresh with each invocation; the CLI only sends a marked one. */
  readonly operationKeyHeader?: string;
}

interface Operation {
  readonly parameters?: readonly unknown[];
  readonly requestBody?: unknown;
}

interface Parameter {
  readonly name: string;
  readonly in: string;
  readonly required?: boolean;
  readonly description?: string;
  readonly schema?: unknown;
}

/** The operation `command` was derived from, by its operationId. */
export function operationOf(
  document: ApiDocument,
  command: CliCommand,
): Operation | undefined {
  if (!command.operationId) return undefined;
  for (const item of Object.values(document.paths ?? {}))
    for (const [method, operation] of Object.entries(item ?? {}))
      if (
        method === command.method.toLowerCase() &&
        isObject(operation) &&
        operation.operationId === command.operationId
      )
        return operation;
  return undefined;
}

function capPage(name: string, schema: Json): Json {
  if (!PAGE_SIZE_FIELDS.has(name)) return schema;
  const maximum =
    typeof schema.maximum === 'number'
      ? Math.min(schema.maximum, MAX_PAGE_SIZE)
      : MAX_PAGE_SIZE;
  return {
    ...schema,
    maximum,
    ...(typeof schema.default === 'number'
      ? { default: Math.min(schema.default, MAX_PAGE_SIZE) }
      : {}),
  };
}

/** Whether leaving the page size `name` out could return more than `MAX_PAGE_SIZE`: no default, or a larger one. */
const unsafeDefault = (name: string, schema: Json): boolean =>
  PAGE_SIZE_FIELDS.has(name) &&
  !(typeof schema.default === 'number' && schema.default <= MAX_PAGE_SIZE);

/**
 * The input of `command`: the path and query parameters the CLI offers, and the JSON body's fields beside them; a body
 * without fields of its own, or one whose field names collide with a parameter, is the one `body` property.
 */
export function actionInputOf(
  document: ApiDocument,
  command: CliCommand,
): ActionInput {
  const operation = operationOf(document, command);
  const properties: Json = {};
  const required: string[] = [];
  const fields: Record<string, FieldLocation> = {};
  const pageSizes: string[] = [];
  const offered = new Set(
    command.parameters
      .filter(
        (parameter) => parameter.in === 'path' || parameter.in === 'query',
      )
      .map((parameter) => `${parameter.in}:${parameter.field}`),
  );
  let operationKeyHeader: string | undefined;
  for (const raw of operation?.parameters ?? []) {
    const parameter = dereference<Parameter>(document, raw);
    if (
      parameter?.in === 'header' &&
      parameter.name.toLowerCase() === 'idempotency-key'
    )
      operationKeyHeader = parameter.name;
    if (!parameter || (parameter.in !== 'path' && parameter.in !== 'query'))
      continue;
    if (!offered.has(`${parameter.in}:${parameter.name}`)) continue;
    const cleaned = cleanSchema(document, parameter.schema);
    if (unsafeDefault(parameter.name, cleaned)) pageSizes.push(parameter.name);
    const schema = capPage(parameter.name, cleaned);
    properties[parameter.name] = parameter.description
      ? { ...schema, description: parameter.description }
      : schema;
    fields[parameter.name] = parameter.in;
    if (parameter.in === 'path' || parameter.required)
      required.push(parameter.name);
  }
  let wholeBody = false;
  const requestBody = dereference<{
    readonly required?: boolean;
    readonly content?: Record<string, { readonly schema?: unknown }>;
  }>(document, operation?.requestBody);
  const bodySchema = requestBody?.content?.['application/json']?.schema;
  if (requestBody && bodySchema !== undefined) {
    const body = cleanSchema(document, bodySchema);
    const bodyFields = isObject(body.properties) ? body.properties : undefined;
    const names = Object.keys(bodyFields ?? {});
    // The read binding's field is filled in from its read when left out.
    const bound = command.readBinding?.bodyField;
    if (
      bodyFields &&
      names.length > 0 &&
      body.type !== 'array' &&
      !names.some((name) => name in fields || name === 'body')
    ) {
      const bodyRequired = new Set(
        Array.isArray(body.required) ? (body.required as string[]) : [],
      );
      for (const name of names) {
        const field = bodyFields[name] as Json;
        if (unsafeDefault(name, field)) pageSizes.push(name);
        properties[name] = capPage(name, field);
        fields[name] = 'body';
        if (bodyRequired.has(name) && name !== bound) required.push(name);
      }
    } else {
      wholeBody = true;
      properties.body = body;
      if (requestBody.required) required.push('body');
    }
  }
  return {
    schema: {
      type: 'object',
      properties,
      ...(required.length ? { required } : {}),
    },
    fields,
    wholeBody,
    pageSizes,
    ...(operationKeyHeader ? { operationKeyHeader } : {}),
  };
}
