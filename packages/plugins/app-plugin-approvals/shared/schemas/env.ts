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
  },
  $defs: {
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
        "The x-env fields of the node's type. Official node types (approve, handle, cc) declare only users.",
      type: 'object',
      additionalProperties: false,
      properties: {
        users: {
          $ref: '#/$defs/users',
          description:
            'approve / handle: the people when assignee.type is env, in order for mode seq; cc: the people when to contains env.',
        },
      },
    },
  },
};
