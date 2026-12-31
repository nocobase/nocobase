// The published schemas compile cleanly under JSON Schema 2020-12, and flow.schema.json / env.schema.json
// are what the node types' configSchema say once their x-env fields are taken out or kept (env.md section 3).
import { describe, expect, it } from 'vitest';
import { validateAgainstSchema } from '../../../server/definitions/schema-validation.js';

import {
  envApplies,
  envFields,
  envRequired,
  NODE_TYPES,
  START_CONFIG_SCHEMA,
} from '../../../shared/definition/node-types.js';
import {
  approvalSchema,
  envSchema,
  flowSchema,
  permissionsSchema,
  notificationsSchema,
  type JsonSchema,
} from '../../../shared/schemas/index.js';

function withoutEnv(schema: JsonSchema): JsonSchema {
  const properties = schema['properties'] as Record<string, JsonSchema>;
  return {
    ...schema,
    properties: Object.fromEntries(
      Object.entries(properties).filter(([, property]) => !property['x-env']),
    ),
  };
}

describe('published schemas', () => {
  it.each([
    ['flow.schema.json', flowSchema],
    ['env.schema.json', envSchema],
    ['approval.schema.json', approvalSchema],
    ['permissions.schema.json', permissionsSchema],
    ['notifications.schema.json', notificationsSchema],
  ])('%s is a valid JSON Schema 2020-12 object schema', (_file, schema) => {
    expect(schema['$schema']).toBe(
      'https://json-schema.org/draft/2020-12/schema',
    );
    expect(schema['type']).toBe('object');
    expect(() => validateAgainstSchema(schema, {})).not.toThrow();
  });

  it('only countersign accepts a processing order', () => {
    const validate = (type: string, mode: string, sequential?: boolean) =>
      validateAgainstSchema(flowSchema, {
        nodes: [
          {
            key: 'review',
            type,
            assignee: { type: 'env' },
            mode,
            ...(sequential === undefined ? {} : { sequential }),
          },
        ],
      });
    expect(validate('approve', 'all', true)).toEqual([]);
    expect(validate('approve', 'vote')).not.toEqual([]);
    expect(validate('approve', 'seq')).toEqual([]);
    for (const mode of ['any', 'vote'])
      expect(validate('approve', mode, true)).not.toEqual([]);
    expect(validate('handle', 'vote')).not.toEqual([]);
    expect(validate('handle', 'all', true)).not.toEqual([]);
  });

  it('flow.schema.json is the node types’ configSchema without their x-env fields', () => {
    const defs = flowSchema['$defs'] as Record<string, JsonSchema>;
    for (const type of NODE_TYPES)
      expect(withoutEnv(type.configSchema)).toEqual(defs[type.type]);
    expect(withoutEnv(START_CONFIG_SCHEMA)).toEqual(
      (flowSchema['properties'] as Record<string, JsonSchema>)['start'],
    );
    expect(
      (defs['node']!['properties'] as Record<string, JsonSchema>)['type']![
        'enum'
      ],
    ).toEqual(NODE_TYPES.map((type) => type.type));
  });

  it('env.schema.json holds the x-env fields and the people that replace the defaults', () => {
    const defs = envSchema['$defs'] as Record<string, JsonSchema>;
    const nodeFields = new Set(
      NODE_TYPES.flatMap((type) =>
        envFields(type.configSchema).map((field) => field.name),
      ),
    );
    expect(Object.keys(defs['nodeEnv']!['properties'] as object)).toEqual([
      ...nodeFields,
      'assignee',
      'to',
    ]);
    const start = (envSchema['properties'] as Record<string, JsonSchema>)[
      'start'
    ]!;
    expect(Object.keys(start['properties'] as object)).toEqual([
      ...envFields(START_CONFIG_SCHEMA).map((field) => field.name),
      'initiators',
    ]);
    for (const type of NODE_TYPES)
      for (const field of envFields(type.configSchema)) {
        const {
          description: _ignored,
          'x-env': _env,
          ...shape
        } = (type.configSchema['properties'] as Record<string, JsonSchema>)[
          field.name
        ]!;
        expect(shape).toEqual(defs['users']);
      }
  });

  it('declares when each environment value is needed', () => {
    const approve = envFields(
      NODE_TYPES.find((type) => type.type === 'approve')!.configSchema,
    )[0]!;
    expect(approve.env).toEqual({
      kind: 'users',
      ordered: true,
      requiredWhen: { 'assignee.type': 'env' },
    });
    expect(envRequired(approve.env, { assignee: { type: 'env' } })).toBe(true);
    expect(
      envApplies(approve.env, {
        assignee: { type: 'role', params: { roles: ['it'] } },
      }),
    ).toBe(false);
    const cc = envFields(
      NODE_TYPES.find((type) => type.type === 'cc')!.configSchema,
    )[0]!;
    expect(
      envRequired(cc.env, { to: [{ type: 'applicant' }, { type: 'env' }] }),
    ).toBe(true);
    expect(envRequired(cc.env, { to: [{ type: 'applicant' }] })).toBe(false);
    const [start] = envFields(START_CONFIG_SCHEMA);
    expect(envRequired(start!.env, { initiators: [{ type: 'env' }] })).toBe(
      true,
    );
    expect(envRequired(start!.env, {})).toBe(false);
  });
});
