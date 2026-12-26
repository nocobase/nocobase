import { z } from 'zod';

import {
  NotificationAttemptSchema,
  NotificationDeliverySchema,
  NotificationRetryAuditSchema,
  deliveryStatus,
  errorSnapshot,
} from './schemas.js';
import { templateTextSchema } from './template-schemas.js';
import type {
  NotificationChannelConfigView,
  NotificationCreateChannelInput,
  NotificationRuntimeSettingsView,
  NotificationSettingFieldView,
  NotificationSettingsChange,
  NotificationSettingsConfiguration,
  NotificationUpdateChannelInput,
  NotificationUpdateRuntimeSettingsInput,
} from '../../shared/settings.js';

/** The outcome groups the delivery log filters and counts by. */
export const DELIVERY_OUTCOMES = [
  'failed',
  'retrying',
  'unknown',
  'pending',
  'accepted',
] as const;
export type NotificationDeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number];

/** The delivery statuses of each outcome group. */
export const OUTCOME_STATUSES: Readonly<
  Record<NotificationDeliveryOutcome, readonly string[]>
> = {
  failed: ['failed'],
  retrying: ['retrying'],
  unknown: ['unknown'],
  pending: ['pending', 'preparing', 'submitting'],
  accepted: ['accepted'],
};

export const channelParams: z.ZodObject<{ name: z.ZodString }> = z.object({
  name: z.string().min(1).max(200),
});

export const deliveryParams: z.ZodObject<{ deliveryId: z.ZodString }> =
  z.object({ deliveryId: z.string().min(1).max(64) });

const summaryItem = z.object({
  label: templateTextSchema,
  value: z.string().meta({
    description: 'A safe value: secrets are masked, never returned.',
  }),
  status: z.enum(['set', 'unset']).optional().meta({
    description:
      'Whether a credential or optional setting has a value; when present, show it instead of `value`.',
  }),
});

const settingFieldShape = {
  key: z.string().meta({
    description:
      "A channel field's path below its entry, such as `auth.pass`, or a runtime setting's full configuration path.",
  }),
  label: z.string(),
  input: z.enum([
    'text',
    'secret',
    'number',
    'switch',
    'select',
    'rateLimit',
    'readonly',
  ]),
  required: z.boolean().optional(),
  description: z.string().optional(),
  placeholder: z.string().optional(),
  options: z
    .array(z.object({ value: z.string(), label: z.string() }))
    .optional(),
  advanced: z.boolean().optional(),
  when: z.object({ field: z.string(), equals: z.string() }).optional().meta({
    description: 'Shown only while the field `field` has the value `equals`.',
  }),
  min: z.number().optional(),
  max: z.number().optional(),
  scale: z.number().optional().meta({
    description:
      'How many configuration units one shown unit is: `1000` shows milliseconds as seconds.',
  }),
  unit: z.string().optional(),
  generate: z.enum(['p256PrivateKey']).optional(),
  beside: z.string().optional().meta({
    description:
      'The key of the field whose row this switch shares, to the right of its input.',
  }),
};

export const settingFieldSchema: z.ZodType<NotificationSettingFieldView> = z
  .object(settingFieldShape)
  .meta({ ref: 'NotificationSettingField' });

export const settingsConfigurationSchema: z.ZodType<NotificationSettingsConfiguration> =
  z
    .object({
      revision: z.string().meta({
        description:
          'The configuration store revision a change is saved over; send it back with the change.',
      }),
      storeEnabled: z.boolean(),
      canConfigure: z.boolean().meta({
        description:
          'Whether the caller holds the `configure` action of the `notification` settings item.',
      }),
      channelsWritable: z.boolean().meta({
        description: 'Whether channels can be added at runtime.',
      }),
    })
    .meta({ ref: 'NotificationSettingsConfiguration' });

export const channelConfigSchema: z.ZodType<NotificationChannelConfigView> = z
  .object({
    values: z
      .record(z.string(), z.union([z.string(), z.number(), z.boolean()]))
      .meta({
        description: "The values of the type's fields that are not secrets.",
      }),
    secrets: z.record(z.string(), z.boolean()).meta({
      description: "Whether each of the type's secret fields is set.",
    }),
    editable: z.boolean(),
    deletable: z.boolean(),
    readonlyFields: z.array(z.string()),
    environment: z.record(z.string(), z.string()).meta({
      description: 'The environment variable behind each field it sets.',
    }),
    readonlyReason: z
      .enum(['storeDisabled', 'locked', 'notWritable'])
      .optional(),
    source: z.enum(['config', 'environment', 'store', 'code']),
    pendingRestart: z.boolean(),
    pendingRemoval: z.boolean(),
    entry: z.string().optional().meta({
      description:
        'The entry its settings live in, such as the mailer under `mailers` an email channel sends through.',
    }),
    isDefault: z.boolean().optional().meta({
      description: "Whether that entry is its section's default.",
    }),
    usedBy: z.array(z.string()).optional().meta({
      description:
        'What else uses that entry, such as password reset, user invitations or another channel, in the request language.',
    }),
    entryOnly: z.boolean().optional().meta({
      description:
        'Only the entry exists, such as a mailer from config.yml that no channel uses; saving it adds its channel.',
    }),
    overridden: z.boolean().optional().meta({
      description:
        'Values saved here override config.yml; `restore` in an update removes them.',
    }),
  })
  .meta({ ref: 'NotificationChannelConfig' });

export const channelSchema: z.ZodType = z
  .object({
    name: z.string(),
    type: z.string().meta({ description: 'The configured channel type.' }),
    channelType: z.string().meta({
      description:
        'The message family kinds and preferences use: `in-app`, `email`, `web-push` or `im`.',
    }),
    typeLabel: templateTextSchema.optional(),
    contributor: z.string().optional().meta({
      description: 'The package that registered the channel type.',
    }),
    enabled: z.boolean(),
    summary: z.array(summaryItem),
    issues: z
      .array(
        z.object({
          message: z.string().meta({
            description:
              'What is wrong and how to fix it; `{{link}}` marks where `link` appears.',
          }),
          blocksTest: z.boolean().meta({
            description: 'The channel cannot send a test until it is fixed.',
          }),
          link: z
            .union([
              z.object({
                text: z.string(),
                tab: z.enum(['channels', 'kinds', 'deliveries', 'runtime']),
                field: z.string().optional().meta({
                  description:
                    'The setting to scroll to and focus on that tab.',
                }),
              }),
              z.object({
                text: z.string(),
                path: z.string().meta({
                  description:
                    'Another page of the application: its route path, without the deployment prefix.',
                }),
              }),
            ])
            .optional()
            .meta({
              description:
                'The place that fixes it, a tab of the settings page or another page, in the request language.',
            }),
        }),
      )
      .meta({
        description:
          'Problems found in the channel configuration, such as a missing signing secret; empty when none are known.',
      }),
    testable: z.boolean(),
    reachesUsers: z.boolean().meta({
      description: 'Whether `notify()` can send to users through it.',
    }),
    last24h: z.object({
      accepted: z.number().int().min(0),
      failed: z.number().int().min(0),
      pending: z.number().int().min(0),
      unknown: z.number().int().min(0),
      lastFailedAt: z.iso.datetime().optional().meta({
        description:
          'When the latest failed delivery of the last 24 hours failed; absent when none failed.',
      }),
    }),
    config: channelConfigSchema.optional().meta({
      description:
        'How the channel can be changed here and what its fields hold; absent when the application cannot tell.',
    }),
  })
  .meta({ ref: 'NotificationChannel' });

export const channelTypeSchema: z.ZodType = z
  .object({
    type: z.string().meta({ description: 'The `type` to configure.' }),
    channelType: z.string().meta({
      description:
        'The message family: `in-app`, `email`, `web-push`, `im` or `sms`.',
    }),
    typeLabel: templateTextSchema.optional(),
    fields: z.array(settingFieldSchema).optional().meta({
      description:
        'What is filled in to add or change a channel of the type; absent when it cannot be done here.',
    }),
    addable: z.boolean().optional().meta({
      description: 'Whether a channel of the type can be added here.',
    }),
  })
  .meta({ ref: 'NotificationChannelType' });

export const deliverySettingsSchema: z.ZodType = z
  .object({
    retry: z.object({
      maxAttempts: z.number().int().min(1),
      intervalMs: z.number().int().min(0),
      configured: z.boolean().meta({
        description: 'Whether `notification.retry` sets them; else defaults.',
      }),
    }),
    jobs: z.string().optional().meta({
      description:
        'The `jobs` configuration deliveries run on; absent means `jobs.default`.',
    }),
  })
  .meta({ ref: 'NotificationDeliverySettings' });

export const testResultSchema: z.ZodType = z
  .object({
    notificationId: z.string(),
    status: z.string(),
    delivery: z
      .object({
        id: z.string(),
        status: deliveryStatus,
        lastError: errorSnapshot.optional(),
      })
      .optional()
      .meta({
        description:
          'The delivery that tells how the test went: one that failed when any did. Still `pending` when the first attempt did not end within a few seconds.',
      }),
  })
  .meta({ ref: 'NotificationChannelTestResult' });

const deliveryLogEntryShape = {
  delivery: NotificationDeliverySchema,
  recipientName: z.string().optional().meta({
    description:
      "The recipient user's name, for a delivery whose recipient is an application user, such as an in-app message.",
  }),
  kind: z.string().optional(),
  sourceType: z.string(),
  sourceReferenceId: z.string().optional(),
  sourceLabel: z.string().optional().meta({
    description:
      'What people call the record the send is about, such as an order number, when the sender gave one.',
  }),
  sourcePath: z.string().optional().meta({
    description:
      "The record's route path in this application, without the deployment prefix, when the sender gave one.",
  }),
  idempotencyKey: z.string().optional(),
};

export const deliveryLogEntrySchema: z.ZodType = z
  .object(deliveryLogEntryShape)
  .meta({ ref: 'NotificationDeliveryLogEntry' });

export const deliveryLogDetailsSchema: z.ZodType = z
  .object({
    ...deliveryLogEntryShape,
    attempts: z.array(NotificationAttemptSchema),
    retryAudits: z.array(NotificationRetryAuditSchema),
  })
  .meta({ ref: 'NotificationDeliveryLogDetails' });

export const deliveryListMeta: z.ZodType = z.object({
  nextPageToken: z.string().optional(),
  total: z.number().int().min(0).meta({
    description: 'Deliveries matching every filter, `status` included.',
  }),
  page: z.number().int().min(1).optional().meta({
    description: 'The page listed, when the request named one.',
  }),
  pageSize: z.number().int().min(1),
  statusCounts: z
    .record(z.enum(DELIVERY_OUTCOMES), z.number().int().min(0))
    .meta({
      description:
        'Deliveries matching every filter except `status`, per outcome.',
    }),
});

const preferenceChannel = z.object({
  type: z.string(),
  policy: z.enum(['required', 'on', 'off']),
  adjustable: z.boolean(),
  enabled: z.boolean(),
});

export const preferencesSchema: z.ZodType = z
  .object({
    email: z.string().optional(),
    channelTypes: z.array(z.string()).meta({
      description:
        'The channel types an enabled channel can reach the person on.',
    }),
    categories: z
      .array(
        z.object({ categoryKey: z.string(), category: templateTextSchema }),
      )
      .optional(),
    kinds: z.array(
      z.object({
        id: z.string(),
        contributor: z.string(),
        name: templateTextSchema,
        category: templateTextSchema,
        categoryKey: z.string(),
        trigger: templateTextSchema.optional(),
        channels: z.array(preferenceChannel),
      }),
    ),
  })
  .meta({ ref: 'NotificationPreferences' });

const settingsChangeShape = {
  takesEffect: z.enum(['now', 'restart', 'restartAll', 'shadowed']).meta({
    description:
      'When the saved values are in use: now, after a restart, or not while a higher layer listed in `shadowed` still sets them.',
  }),
  hint: z.string().optional(),
  shadowed: z.array(
    z.object({ path: z.string(), variable: z.string().optional() }),
  ),
};

export const settingsChangeSchema: z.ZodType<NotificationSettingsChange> = z
  .object(settingsChangeShape)
  .meta({ ref: 'NotificationSettingsChange' });

const rateLimitValue = z.object({
  max: z.number().int(),
  windowMs: z.number().int(),
});

export const runtimeSettingsSchema: z.ZodType<NotificationRuntimeSettingsView> =
  z
    .object({
      configuration: settingsConfigurationSchema.optional(),
      groups: z.array(
        z.object({
          key: z.string(),
          title: z.string(),
          description: z.string().optional(),
          settings: z.array(
            z.object({
              ...settingFieldShape,
              value: z
                .union([z.string(), z.number(), z.boolean(), rateLimitValue])
                .nullable()
                .meta({
                  description:
                    'The value in use, or the one a restart applies; a secret only tells whether it is set.',
                }),
              source: z.enum([
                'default',
                'config',
                'store',
                'environment',
                'code',
              ]),
              variable: z.string().optional(),
              editable: z.boolean(),
            }),
          ),
        }),
      ),
    })
    .meta({ ref: 'NotificationRuntimeSettings' });

const fieldValues = z.record(
  z.string().min(1).max(200),
  z.union([z.string().max(4_000), z.number(), z.boolean()]),
);

export const createChannelInput: z.ZodType<NotificationCreateChannelInput> =
  z.strictObject({
    name: z.string().min(1).max(100).meta({
      description:
        'The entry name under `notification.channels`: a letter, then letters, digits, `_` or `-`.',
    }),
    type: z.string().min(1).max(100),
    enabled: z.boolean().optional(),
    values: fieldValues.meta({
      description:
        "The type's fields by key, as `GET /notifications/channels` lists them in `meta.channelTypes`.",
    }),
  });

export const updateChannelInput: z.ZodType<NotificationUpdateChannelInput> =
  z.strictObject({
    revision: z.string().min(1).max(200),
    enabled: z.boolean().optional(),
    values: z
      .record(
        z.string().min(1).max(200),
        z.union([z.string().max(4_000), z.number(), z.boolean()]).nullable(),
      )
      .optional()
      .meta({
        description:
          'Only the fields that change. `null` removes a saved value; a secret left out or empty is kept.',
      }),
    restore: z.boolean().optional().meta({
      description:
        "Remove the values saved here over config.yml, for the channel and the entry its settings live in, so config.yml's values apply again. Given alone.",
    }),
  });

export const updateRuntimeSettingsInput: z.ZodType<NotificationUpdateRuntimeSettingsInput> =
  z.strictObject({
    revision: z.string().min(1).max(200),
    values: z
      .record(
        z.string().min(1).max(200),
        z
          .union([
            z.string().max(4_000),
            z.number(),
            z.boolean(),
            rateLimitValue,
          ])
          .nullable(),
      )
      .meta({
        description:
          'Only the settings that change, by key. `null` returns one to what the deployment or the defaults give.',
      }),
  });
