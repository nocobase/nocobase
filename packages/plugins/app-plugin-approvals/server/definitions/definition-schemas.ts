import {
  createFlowSchema,
  type DefinitionFields,
  type FlowSchemaOptions,
} from '../../shared/schemas/flow.js';
import { envSchema, type JsonSchema } from '../../shared/schemas/index.js';
import { LEGACY_ENV_SCOPE } from '../../shared/user-scope.js';
import type { ApprovalCheckContext } from './check.js';

// Ajv supplies the failing parent schema in verbose mode. Identity distinguishes an
// extension point from a closed object nested inside a registered fragment.
export const extensionPoints: WeakSet<object> = new WeakSet();

function markExtensionPoints(flow: JsonSchema, env: JsonSchema): void {
  const defs = flow.$defs as Record<string, JsonSchema>;
  const props = (schema: JsonSchema) =>
    schema.properties as Record<string, JsonSchema>;
  const settings = props(flow).settings;
  for (const schema of [
    env,
    settings,
    props(settings).onEmpty,
    props(defs.person).type,
    props(defs.node).type,
    defs.approve,
    defs.handle,
    defs.cc,
    props(defs.approve).mode,
    props(defs.approve).actions,
    props(defs.handle).actions,
  ])
    extensionPoints.add(schema);
}

// Key only on the registered schema data, never on package contents or application services.
// Reuse compiled validators across packages, including repeated offline and online checks.
const cache = new Map<string, { flow: JsonSchema; env: JsonSchema }>();

export function definitionSchemas(context: ApprovalCheckContext): {
  flow: JsonSchema;
  env: JsonSchema;
} {
  const fields: DefinitionFields[] = [];
  const policies = new Map<string, JsonSchema>();
  const empty = new Set<string>();
  const people = new Set([
    'env',
    LEGACY_ENV_SCOPE,
    'applicant',
    ...(context.userScopes?.list().map((t) => t.key) ?? ['role', 'users']),
  ]);
  for (const { runtime } of context.extensions ?? []) {
    fields.push(...runtime.fields);
    for (const [key, policy] of runtime.policies)
      if (key !== 'any' && key !== 'all') policies.set(key, policy.settings);
    for (const [key, resolver] of runtime.assignees) {
      people.add(key);
      if (resolver.fields) fields.push(resolver.fields);
    }
    for (const key of runtime.empty.keys()) empty.add(key);
    for (const decision of runtime.decisions.values())
      fields.push(decision.fields);
    for (const action of runtime.taskActions.values())
      if (action.fields) fields.push(action.fields);
  }
  const options: FlowSchemaOptions = {
    nodes: Object.fromEntries(
      (context.extensions ?? []).flatMap(({ runtime }) =>
        Array.from(runtime.nodeTypes, ([key, v]) => [key, v.schema]),
      ),
    ),
    policies: Object.fromEntries(policies),
    people: [...people],
    empty: [...empty],
    ...Object.fromEntries(
      [
        'approve',
        'handle',
        'cc',
        'actions',
        'settings',
        'env',
        'definitions',
      ].map((key) => [
        key,
        Object.fromEntries(
          fields.flatMap((field) =>
            Object.entries(field[key as keyof DefinitionFields] ?? {}),
          ),
        ),
      ]),
    ),
  };
  const lists =
    context.extensions?.flatMap(({ runtime }) => runtime.envLists) ?? [];
  const key = JSON.stringify([options, lists]);
  let result = cache.get(key);
  if (!result) {
    result = {
      flow: createFlowSchema(options),
      env:
        options.env && Object.keys(options.env).length
          ? {
              ...envSchema,
              properties: {
                ...(envSchema.properties as object),
                ...options.env,
              },
            }
          : envSchema,
    };
    if (lists.length) {
      const env = structuredClone(result.env);
      const start = (env.properties as Record<string, JsonSchema>).start;
      const node = (env.$defs as Record<string, JsonSchema>).nodeEnv;
      for (const { owner, name } of lists) {
        const target = owner === 'start' ? start : node;
        Object.assign(target.properties as object, {
          [name]: { $ref: '#/$defs/users' },
        });
      }
      result.env = env;
    }
    markExtensionPoints(result.flow, result.env);
    if (cache.size >= 16) cache.clear();
    cache.set(key, result);
  }
  return result;
}
