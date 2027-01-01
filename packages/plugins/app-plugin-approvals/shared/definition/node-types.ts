/**
 * The start and official node types as the definition files see them (engine.md section 4.5, env.md section 3): each
 * type's `configSchema` is its part of flow.schema.json plus its environment-value fields, which carry `x-env`.
 * flow.schema.json is these schemas without the `x-env` fields and env.schema.json holds only those fields;
 * tests/server/definitions/schemas.test.ts keeps the three in step. The engine's own node interface is added in M1.
 */
import { flowSchema } from '../schemas/flow.js';
import type { JsonSchema } from '../schemas/types.js';
import { LEGACY_ENV_SCOPE } from '../user-scope.js';

/** The kinds of environment value (env.md section 4). The first phase has only users. */
export type EnvKind = 'users';

/** An `x-env` declaration. */
export interface EnvDeclaration {
  readonly kind: EnvKind;
  /** The value is needed whatever the definition says. */
  readonly required?: boolean;
  /**
   * The value is needed, and has any effect, only when the definition matches: each path equals its value. A path
   * step ending in `[]` matches when any item of the array does, as in `to[].type`.
   */
  readonly requiredWhen?: Readonly<Record<string, unknown>>;
  /** The order of the values matters, as for `mode: seq`. */
  readonly ordered?: boolean;
}

/** An environment-value field of a node type: a top-level property with `x-env`. */
export interface EnvField {
  readonly name: string;
  readonly env: EnvDeclaration;
}

export const NODE_HOOK_PHASES = [
  'afterEnter',
  'beforeAct',
  'afterAct',
  'afterLeave',
] as const;
/** @deprecated Use nodeHookPhases instead. */
export const CC_HOOK_PHASES = ['afterEnter', 'afterLeave'] as const;
export type NodeHookPhase = (typeof NODE_HOOK_PHASES)[number];
/** The phases a plugin step can offer: nobody acts on the step itself, so it has none of an action's. */
export type PluginHookPhase = Extract<
  NodeHookPhase,
  'afterEnter' | 'afterLeave'
>;
/** The hooks a plugin step type declares, and the outcomes its `afterLeave` reports. */
export interface PluginNodeHooks {
  readonly hooks: readonly PluginHookPhase[];
  readonly outcomes: readonly string[];
}
export type NodeHookOutcome =
  'approved' | 'rejected' | 'returned' | 'cancelled';

/** What the checks need to know about a node type. */
export interface DefinitionNodeType {
  readonly type: string;
  readonly configSchema: JsonSchema;
  /** Takes part in assignee resolution and has a column in permissions.json (approve, handle). */
  readonly hasAssignees: boolean;
  /** Has a read-only column in permissions.json (cc). */
  readonly hasColumn: boolean;
  readonly hooks: readonly NodeHookPhase[];
  readonly hookActions: readonly string[];
  readonly hookOutcomes: readonly NodeHookOutcome[];
}

const defs = flowSchema['$defs'] as Readonly<Record<string, JsonSchema>>;
const usersSchema = {
  type: 'array',
  uniqueItems: true,
  items: { type: 'string', minLength: 1, description: 'A username.' },
} as const;

function withEnv(
  schema: JsonSchema,
  fields: Readonly<
    Record<
      string,
      { readonly description: string; readonly env: EnvDeclaration }
    >
  >,
): JsonSchema {
  const properties = schema['properties'] as Readonly<
    Record<string, JsonSchema>
  >;
  return {
    ...schema,
    properties: {
      ...properties,
      ...Object.fromEntries(
        Object.entries(fields).map(([name, field]) => [
          name,
          {
            ...usersSchema,
            description: field.description,
            'x-env': field.env,
          },
        ]),
      ),
    },
  };
}

/** The start of a flow: `flow.json` `start`, with `env.json` `start.users`. */
export const START_CONFIG_SCHEMA: JsonSchema = withEnv(
  (flowSchema['properties'] as Readonly<Record<string, JsonSchema>>)['start'],
  {
    users: {
      description: 'Initiators by person, when start.initiators contains env.',
      env: { kind: 'users', requiredWhen: { 'initiators[].type': 'env' } },
    },
  },
);

const assigneeUsers = {
  users: {
    description: 'The people when assignee.type is env, in order for mode seq.',
    env: {
      kind: 'users',
      ordered: true,
      requiredWhen: { 'assignee.type': 'env' },
    },
  },
} as const;

export const NODE_TYPES: readonly DefinitionNodeType[] = [
  {
    type: 'approve',
    hooks: NODE_HOOK_PHASES,
    hookActions: ['approve', 'reject', 'return'],
    hookOutcomes: ['approved', 'rejected', 'returned', 'cancelled'],
    configSchema: withEnv(defs['approve'], assigneeUsers),
    hasAssignees: true,
    hasColumn: true,
  },
  {
    type: 'handle',
    hooks: NODE_HOOK_PHASES,
    hookActions: ['done', 'return'],
    hookOutcomes: ['approved', 'returned', 'cancelled'],
    configSchema: withEnv(defs['handle'], assigneeUsers),
    hasAssignees: true,
    hasColumn: true,
  },
  {
    type: 'branch',
    hooks: [],
    hookActions: [],
    hookOutcomes: [],
    configSchema: defs['branch'],
    hasAssignees: false,
    hasColumn: false,
  },
  {
    type: 'cc',
    hooks: CC_HOOK_PHASES,
    hookActions: [],
    hookOutcomes: ['approved'],
    configSchema: withEnv(defs['cc'], {
      users: {
        description: 'The people when to contains env.',
        env: { kind: 'users', requiredWhen: { 'to[].type': 'env' } },
      },
    }),
    hasAssignees: false,
    hasColumn: true,
  },
];

export function nodeType(type: string): DefinitionNodeType | undefined {
  return NODE_TYPES.find((candidate) => candidate.type === type);
}

/** `plugins` holds the installed plugin step types with hooks; without it only built-in steps have any. */
export function nodeHookPhases(
  type: string,
  plugins?: ReadonlyMap<string, PluginNodeHooks>,
): readonly NodeHookPhase[] {
  return nodeType(type)?.hooks ?? plugins?.get(type)?.hooks ?? [];
}

/** The `x-env` fields of a config schema. */
export function envFields(configSchema: JsonSchema): readonly EnvField[] {
  const properties = (configSchema['properties'] ?? {}) as Readonly<
    Record<string, JsonSchema>
  >;
  return Object.entries(properties).flatMap(([name, schema]) =>
    schema['x-env'] ? [{ name, env: schema['x-env'] as EnvDeclaration }] : [],
  );
}

function valuesAt(value: unknown, steps: readonly string[]): unknown[] {
  if (steps.length === 0) return [value];
  const [step, ...rest] = steps as [string, ...string[]];
  const many = step.endsWith('[]');
  const name = many ? step.slice(0, -2) : step;
  if (value === null || typeof value !== 'object') return [];
  const next = (value as Record<string, unknown>)[name];
  if (!many)
    return name === 'assignee' && Array.isArray(next)
      ? next.flatMap((item) => valuesAt(item, rest))
      : valuesAt(next, rest);
  return Array.isArray(next)
    ? next.flatMap((item) => valuesAt(item, rest))
    : [];
}

/** Whether a declaration's value is needed for this part of the definition, and so has an effect. */
export function envRequired(
  declaration: EnvDeclaration,
  config: unknown,
): boolean {
  if (declaration.required) return true;
  if (!declaration.requiredWhen) return false;
  return Object.entries(declaration.requiredWhen).every(([path, expected]) =>
    valuesAt(config, path.split('.')).some(
      (actual) =>
        actual === expected ||
        // The retired placeholder reads as `env`.
        (expected === 'env' && actual === LEGACY_ENV_SCOPE),
    ),
  );
}

/** Whether a declaration's value can have an effect at all: it is required, or its condition holds. */
export function envApplies(
  declaration: EnvDeclaration,
  config: unknown,
): boolean {
  return declaration.required === true || declaration.requiredWhen === undefined
    ? true
    : envRequired(declaration, config);
}
