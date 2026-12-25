import { ACTION_KEY_PATTERN } from '../actions.js';
import type { JsonSchema } from './types.js';

type Properties = Readonly<Record<string, JsonSchema>>;

/** Contributions are scoped to their owner. A field on one node never opens another node. */
export interface DefinitionFields {
  readonly settings?: Properties;
  readonly approve?: Properties;
  readonly handle?: Properties;
  readonly cc?: Properties;
  readonly actions?: Properties;
  readonly env?: Properties;
  readonly definitions?: Properties;
}

export interface FlowSchemaOptions extends DefinitionFields {
  readonly nodes?: Properties;
  readonly policies?: Properties;
  readonly people?: readonly string[];
  readonly empty?: readonly string[];
}

export function createFlowSchema(fields: FlowSchemaOptions = {}): JsonSchema {
  const policies = Object.entries(fields.policies ?? {});
  const options = policies.flatMap(([name, schema]) =>
    Object.keys(schema.properties ?? {}).map((key) => [key, name] as const),
  );
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://schemas.nocobase.com/approval/flow.json',
    title: 'NocoBase approval flow',
    description:
      "flow.json of an approval package. Structure only; semantic checks are listed in flow-json.md. Generated from the start and node types' configSchema without their x-env fields (env.md section 3); a version is this file plus the environment's env.json values.",
    type: 'object',
    additionalProperties: false,
    required: ['nodes'],
    properties: {
      $schema: {
        type: 'string',
      },
      description: {
        $ref: '#/$defs/description',
      },
      start: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: {
            $ref: '#/$defs/name',
          },
          draft: {
            type: 'boolean',
            default: true,
            description:
              'Whether the applicant can save a draft before submitting.',
          },
          allUsers: {
            type: 'boolean',
            description:
              'Allow every active user to start this approval. When enabled, saved selection conditions are ignored. New approvals enable this option.',
          },
          initiators: {
            type: 'array',
            minItems: 1,
            description:
              'Anyone matching one condition may start this approval. The env placeholder reads start.users from env.json.',
            items: { $ref: '#/$defs/person' },
          },
        },
      },
      settings: {
        type: 'object',
        additionalProperties: false,
        properties: {
          withdraw: {
            enum: ['beforeFirstAction', 'beforeEnd', 'never'],
            default: 'beforeFirstAction',
            description: 'D11',
          },
          ...fields.settings,
          onEmpty: { type: 'string', enum: ['fail', ...(fields.empty ?? [])] },
          onApplicant: {
            enum: ['normal', 'autoApprove'],
            default: 'normal',
            description: 'D15',
          },
        },
      },
      nodes: {
        $ref: '#/$defs/nodes',
        type: 'array',
        minItems: 1,
      },
    },
    $defs: {
      ...fields.definitions,
      key: {
        type: 'string',
        pattern: '^[a-z][a-z0-9_-]*$',
        maxLength: 64,
      },
      name: {
        type: 'string',
        minLength: 1,
        description: 'A locale key such as node.<key>, or literal text.',
      },
      description: {
        type: 'string',
        description: 'A note shown as the remark in the designer.',
      },
      nodes: {
        type: 'array',
        items: {
          $ref: '#/$defs/node',
        },
      },
      node: {
        type: 'object',
        required: ['type'],
        properties: {
          type: {
            enum: [
              'approve',
              'handle',
              'branch',
              'cc',
              ...Object.keys(fields.nodes ?? {}),
            ],
          },
        },
        allOf: [
          ...Object.entries(fields.nodes ?? {}).map(([type, config]) => ({
            if: { properties: { type: { const: type } } },
            then: {
              type: 'object',
              required: ['key', 'config'],
              additionalProperties: false,
              properties: {
                type: { const: type },
                key: { $ref: '#/$defs/key' },
                name: { $ref: '#/$defs/name' },
                description: { $ref: '#/$defs/description' },
                config,
              },
            },
          })),
          {
            if: {
              properties: {
                type: {
                  const: 'approve',
                },
              },
            },
            then: {
              $ref: '#/$defs/approve',
            },
          },
          {
            if: {
              properties: {
                type: {
                  const: 'handle',
                },
              },
            },
            then: {
              $ref: '#/$defs/handle',
            },
          },
          {
            if: {
              properties: {
                type: {
                  const: 'branch',
                },
              },
            },
            then: {
              $ref: '#/$defs/branch',
            },
          },
          {
            if: {
              properties: {
                type: {
                  const: 'cc',
                },
              },
            },
            then: {
              $ref: '#/$defs/cc',
            },
          },
        ],
      },
      person: {
        type: 'object',
        additionalProperties: false,
        required: ['type'],
        properties: {
          type: {
            type: 'string',
            minLength: 1,
            enum: fields.people ?? ['role', 'users', 'env', 'applicant'],
          },
          params: {},
        },
      },
      return: {
        description: 'D9: false, or the targets a person may return to.',
        oneOf: [
          {
            const: false,
          },
          {
            type: 'array',
            minItems: 1,
            uniqueItems: true,
            items: {
              oneOf: [
                { const: 'applicant' },
                { const: 'previous' },
                { const: 'visited' },
              ],
            },
          },
        ],
      },
      approve: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'type', 'assignee'],
        properties: {
          ...fields.approve,
          key: {
            $ref: '#/$defs/key',
          },
          type: {
            const: 'approve',
          },
          name: {
            $ref: '#/$defs/name',
          },
          description: {
            $ref: '#/$defs/description',
          },
          assignee: {
            if: { type: 'array' },
            then: {
              type: 'array',
              minItems: 1,
              items: { $ref: '#/$defs/person' },
            },
            else: { $ref: '#/$defs/person' },
          },
          mode: {
            type: 'string',
            enum: ['any', 'all', 'seq', ...policies.map(([name]) => name)],
            default: 'any',
            description: 'Legacy seq means sequential unanimous approval.',
          },
          actions: {
            type: 'object',
            additionalProperties: false,
            properties: {
              approveNeedsComment: {
                type: 'boolean',
                default: false,
              },
              rejectNeedsComment: {
                type: 'boolean',
                default: true,
              },
              reject: {
                type: 'boolean',
                default: true,
              },
              return: {
                $ref: '#/$defs/return',
                default: ['applicant'],
              },
              ...fields.actions,
              extensions: {
                type: 'object',
                propertyNames: {
                  pattern: ACTION_KEY_PATTERN,
                  maxLength: 128,
                },
                additionalProperties: { type: 'boolean' },
                description:
                  'Opt in to registered actions by namespaced key. Omitted actions are disabled.',
              },
            },
          },
          sequential: {
            type: 'boolean',
            default: false,
          },
          ...Object.fromEntries(options.map(([key]) => [key, {}])),
        },
        ...(policies.length
          ? {
              allOf: policies.map(([name, settings]) => ({
                if: {
                  required: ['mode'],
                  properties: { mode: { const: name } },
                },
                then: settings,
              })),
            }
          : {}),
        dependentSchemas: {
          sequential: {
            required: ['mode'],
            properties: {
              mode: {
                const: 'all',
              },
            },
          },
          ...Object.fromEntries(
            options.map(([key, name]) => [
              key,
              {
                required: ['mode'],
                properties: { mode: { const: name } },
              },
            ]),
          ),
        },
      },
      handle: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'type', 'assignee'],
        properties: {
          ...fields.handle,
          key: {
            $ref: '#/$defs/key',
          },
          type: {
            const: 'handle',
          },
          name: {
            $ref: '#/$defs/name',
          },
          description: {
            $ref: '#/$defs/description',
          },
          assignee: {
            if: { type: 'array' },
            then: {
              type: 'array',
              minItems: 1,
              items: { $ref: '#/$defs/person' },
            },
            else: { $ref: '#/$defs/person' },
          },
          mode: {
            enum: ['any', 'all'],
            default: 'any',
          },
          actions: {
            type: 'object',
            additionalProperties: false,
            properties: {
              doneNeedsComment: {
                type: 'boolean',
                default: false,
              },
              return: {
                $ref: '#/$defs/return',
                default: ['applicant'],
              },
              ...fields.actions,
              extensions: {
                type: 'object',
                propertyNames: {
                  pattern: ACTION_KEY_PATTERN,
                  maxLength: 128,
                },
                additionalProperties: { type: 'boolean' },
                description:
                  'Opt in to registered actions by namespaced key. Omitted actions are disabled.',
              },
            },
          },
        },
      },
      branch: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'type'],
        properties: {
          key: {
            $ref: '#/$defs/key',
          },
          type: {
            const: 'branch',
          },
          name: {
            $ref: '#/$defs/name',
          },
          description: {
            $ref: '#/$defs/description',
          },
          branches: {
            type: 'array',
            anyOf: [
              {
                maxItems: 0,
              },
              {
                minItems: 2,
              },
            ],
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['key', 'nodes'],
              properties: {
                key: {
                  $ref: '#/$defs/key',
                },
                name: {
                  $ref: '#/$defs/name',
                },
                description: {
                  $ref: '#/$defs/description',
                },
                when: {
                  type: 'string',
                  minLength: 1,
                  description:
                    'Condition evaluated on arrival using values.<field>, applicant.<field> and upstream steps.<key>.outcome or steps.<key>.values.<field>.',
                },
                else: {
                  const: true,
                },
                nodes: {
                  $ref: '#/$defs/nodes',
                },
              },
              oneOf: [
                {
                  required: ['when'],
                },
                {
                  required: ['else'],
                },
              ],
            },
          },
        },
      },
      cc: {
        type: 'object',
        additionalProperties: false,
        required: ['key', 'type', 'to'],
        properties: {
          ...fields.cc,
          key: {
            $ref: '#/$defs/key',
          },
          type: {
            const: 'cc',
          },
          name: {
            $ref: '#/$defs/name',
          },
          description: {
            $ref: '#/$defs/description',
          },
          to: {
            type: 'array',
            minItems: 1,
            items: { $ref: '#/$defs/person' },
          },
        },
      },
    },
  };
}

export const flowSchema: JsonSchema = createFlowSchema();
