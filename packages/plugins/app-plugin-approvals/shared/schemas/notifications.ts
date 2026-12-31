import { noticeEvents } from '../notifications/templates.js';
import type { JsonSchema } from './types.js';

export const noticeOverrideSchema: JsonSchema = {
  anyOf: [
    { const: false },
    {
      type: 'object',
      propertyNames: {
        pattern: '^(?!channels$|title$|body$)[a-zA-Z][a-zA-Z0-9_.-]*$',
      },
      properties: {
        // Stops the event on every channel while keeping its copy.
        enabled: { const: false },
        default: {
          type: 'object',
          additionalProperties: false,
          properties: {
            title: { type: 'string', pattern: '\\S' },
            body: { type: 'string', pattern: '\\S' },
          },
        },
      },
      additionalProperties: {
        anyOf: [
          { type: 'boolean' },
          {
            type: 'object',
            additionalProperties: false,
            properties: {
              enabled: { type: 'boolean' },
              title: { type: 'string', pattern: '\\S' },
              body: { type: 'string', pattern: '\\S' },
            },
          },
        ],
      },
    },
  ],
};

export function eventOverridesSchema(events: readonly string[]): JsonSchema {
  return {
    type: 'object',
    additionalProperties: false,
    patternProperties: {
      '^[a-zA-Z][a-zA-Z0-9_-]*(\\.[a-zA-Z][a-zA-Z0-9_-]*)+$': {
        $ref: '#/$defs/override',
      },
    },
    properties: Object.fromEntries(
      events.map((event) => [event, { $ref: '#/$defs/override' }]),
    ),
  };
}

export function notificationSchemaFor(extra: readonly string[]): JsonSchema {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://schemas.nocobase.com/approval/notifications.json',
    type: 'object',
    additionalProperties: false,
    properties: {
      $schema: { type: 'string' },
      enabled: { type: 'boolean' },
      channels: {
        type: 'array',
        minItems: 1,
        uniqueItems: true,
        items: {
          type: 'string',
          pattern:
            '^(?!default$|enabled$|channels$|title$|body$)[a-zA-Z][a-zA-Z0-9_.-]*$',
        },
      },
      events: { $ref: '#/$defs/events' },
    },
    $defs: {
      events: eventOverridesSchema([...noticeEvents, ...extra]),
      override: noticeOverrideSchema,
    },
  };
}
export const notificationsSchema: JsonSchema = notificationSchemaFor([]);
