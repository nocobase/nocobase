import type { JsonSchema } from './types.js';

export const envSchema: JsonSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://schemas.nocobase.com/approval/env.json',
  title: 'NocoBase approval environment values',
  description:
    "env.json / env.<name>.json beside flow.json: the specific people (and other x-env values) of one environment. A version is flow.json plus these values; the file is not exported with the package. Generated from the start and node types' configSchema x-env fields (env.md section 3).",
  type: 'object',
  additionalProperties: false,
  properties: {
    $schema: {
      type: 'string',
    },
    start: {
      type: 'object',
      additionalProperties: false,
      properties: {
        users: {
          $ref: '#/$defs/users',
          description:
            'Initiators by person, when flow.json start.initiators contains env.',
        },
        initiators: {
          $ref: '#/$defs/conditions',
          description:
            'Who can start the approval in this environment, in place of flow.json start.initiators and start.allUsers.',
        },
      },
    },
    nodes: {
      type: 'object',
      propertyNames: {
        pattern: '^[a-z][a-z0-9_-]*$',
        maxLength: 64,
      },
      additionalProperties: {
        $ref: '#/$defs/nodeEnv',
      },
    },
    scopes: {
      deprecated: true,
      description:
        'Retired. Still read for flows that use envScope; write start.initiators and nodes.<key>.assignee instead.',
      type: 'object',
      additionalProperties: { $ref: '#/$defs/conditions' },
    },
  },
  $defs: {
    conditions: {
      description:
        'User scope conditions of this environment, as flow.json writes them, without env. Empty keeps the defaults of flow.json. Ids in params belong to this environment and are not converted.',
      type: 'array',
      maxItems: 100,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['type'],
        properties: {
          type: { type: 'string', minLength: 1, maxLength: 64 },
          params: {},
        },
      },
    },
    users: {
      type: 'array',
      uniqueItems: true,
      items: {
        type: 'string',
        minLength: 1,
        description: 'A username.',
      },
    },
    nodeEnv: {
      description:
        'The people of one node: the x-env fields of its type, or the conditions that replace its defaults in this environment (assignee for approve and handle, to for cc).',
      type: 'object',
      additionalProperties: false,
      properties: {
        users: {
          $ref: '#/$defs/users',
          description:
            'approve / handle: the people when assignee.type is env, in order for mode seq; cc: the people when to contains env.',
        },
        assignee: {
          $ref: '#/$defs/conditions',
          description:
            'approve / handle: who handles the step in this environment, in place of flow.json assignee.',
        },
        to: {
          $ref: '#/$defs/conditions',
          description:
            'cc: who is copied in this environment, in place of flow.json to.',
        },
      },
    },
  },
};
