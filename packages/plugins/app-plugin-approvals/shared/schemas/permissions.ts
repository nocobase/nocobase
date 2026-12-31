// Generated from docs/approval/spec/permissions.schema.json; tests/server/definitions/schemas.test.ts keeps the two equal.
import type { JsonSchema } from './types.js';

export const permissionsSchema: JsonSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://schemas.nocobase.com/approval/permissions.json',
  title: 'NocoBase form field permissions',
  description:
    'permissions.json of an approval package: field x column -> hide / read / edit / req (package.md section 2, api.md section 2.4). Columns are start, resubmit, and the keys of the approve, handle and cc nodes; a cell left out is hide. Which columns must exist is a semantic check (flow-json.md section 4, check 7).',
  type: 'object',
  additionalProperties: false,
  required: ['fields'],
  properties: {
    $schema: {
      type: 'string',
    },
    fields: {
      type: 'object',
      description:
        'A top-level field defined in model.json -> its access in each column.',
      propertyNames: {
        minLength: 1,
        maxLength: 63,
      },
      additionalProperties: {
        type: 'object',
        propertyNames: {
          pattern: '^[a-z][a-z0-9_-]*$',
          maxLength: 64,
        },
        additionalProperties: {
          enum: ['hide', 'read', 'edit', 'req'],
          description:
            'hide: not shown; read: shown read-only; edit: may be changed; req: must be filled. A cc column allows hide and read.',
        },
      },
    },
  },
};
