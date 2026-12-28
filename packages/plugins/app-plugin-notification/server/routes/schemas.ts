import { z } from 'zod';

export const DEFAULT_LOG_PAGE_SIZE = 20;
export const MAX_LOG_PAGE_SIZE = 100;
const MAX_PAGE_TOKEN_LENGTH = 2_048;

/** The query of `GET /notifications/logs`, a cursor-paged list, newest first. */
export const NotificationLogListQuery: z.ZodObject<{
  pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
  pageToken: z.ZodOptional<z.ZodString>;
}> = z.object({
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_LOG_PAGE_SIZE)
    .default(DEFAULT_LOG_PAGE_SIZE),
  pageToken: z.string().min(1).max(MAX_PAGE_TOKEN_LENGTH).optional(),
});
export type NotificationLogListQuery = z.infer<typeof NotificationLogListQuery>;

export const NotificationLogParams: z.ZodObject<{ logId: z.ZodString }> =
  z.object({ logId: z.string().min(1) });

// Response schemas. They describe what the routes send in the API document at `/api/swagger/docs`; nothing validates a
// response against them.

export const deliveryStatus: z.ZodType = z.enum([
  'pending',
  'preparing',
  'submitting',
  'retrying',
  'accepted',
  'failed',
  'unknown',
]);

const notificationStatus = z.enum([
  'pending',
  'processing',
  'completed',
  'partial',
  'failed',
  'unknown',
]);

export const errorSnapshot: z.ZodType = z
  .object({
    code: z.string().optional(),
    message: z.string(),
    category: z
      .enum([
        'authentication',
        'channel',
        'configuration',
        'content',
        'network',
        'provider',
        'rate_limit',
        'recipient',
        'storage',
        'timeout',
        'unknown',
      ])
      .optional(),
    summary: z.string().optional().meta({
      description:
        "The precise cause in the request's language, when the channel type describes this error. Only in the delivery log and test results.",
    }),
    action: z.string().optional().meta({
      description: 'How to fix it, given with `summary`.',
    }),
    link: z
      .object({
        text: z.string(),
        path: z.string().meta({
          description:
            'The page of the application that fixes it: its route path, without the deployment prefix.',
        }),
      })
      .optional(),
  })
  .meta({ ref: 'NotificationProviderError' });

const retryResolution = z.object({
  type: z.literal('terminal_failure'),
  reason: z.string(),
  requestedAt: z.iso.datetime(),
  requestedBy: z.string().optional().meta({
    description:
      'The user id of the person who asked for the retry. Absent on retries recorded before it was kept.',
  }),
});

const providerIdempotency = z.object({
  startedAt: z.iso.datetime(),
  expiresAt: z.iso.datetime().optional(),
});

export const NotificationDeliverySchema: z.ZodType = z
  .object({
    id: z.string(),
    notificationId: z.string(),
    channelName: z.string(),
    channelType: z.string(),
    providerType: z.string(),
    recipientKey: z.string().optional().meta({
      description:
        'Who the delivery went to: the user id, address or device id, for finding it. Absent on deliveries made before it was recorded.',
    }),
    attemptCount: z.number().int().min(0),
    status: deliveryStatus,
    nextRunAt: z.iso.datetime().optional(),
    lastError: errorSnapshot.optional(),
    retryResolution: retryResolution.optional(),
    providerIdempotency: providerIdempotency.optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({
    ref: 'NotificationDelivery',
    description:
      'One channel delivery. The recipient and message snapshots are never included.',
  });

export const NotificationAttemptSchema: z.ZodType = z
  .object({
    id: z.string(),
    deliveryId: z.string(),
    sequence: z.number().int().min(1),
    providerType: z.string(),
    status: z.enum(['submitting', 'accepted', 'failed', 'unknown']),
    startedAt: z.iso.datetime(),
    finishedAt: z.iso.datetime().optional(),
    providerMessageId: z.string().optional(),
    error: errorSnapshot.optional(),
    retryResolution: retryResolution.optional(),
  })
  .meta({ ref: 'NotificationAttempt' });

export const NotificationRetryAuditSchema: z.ZodType = z
  .object({
    id: z.string(),
    deliveryId: z.string(),
    resolution: retryResolution,
    providerIdempotency: providerIdempotency.optional(),
    createdAt: z.iso.datetime(),
  })
  .meta({ ref: 'NotificationRetryAudit' });

export const NotificationLogDetailsSchema: z.ZodType = z
  .object({
    log: z
      .object({
        id: z.string().meta({ description: 'The notification id.' }),
        idempotencyKey: z.string().optional(),
        requestFingerprint: z.string().optional(),
        kind: z.string().optional().meta({
          description: 'The notification kind, for a send made by `notify()`.',
        }),
        sourceType: z.string().meta({
          description:
            'Who sent the notification, such as `notification.test` for a test send.',
        }),
        sourceReferenceId: z.string().optional(),
        sourceLabel: z.string().optional().meta({
          description:
            'What people call the record the send is about, such as an order number, when the sender gave one.',
        }),
        sourcePath: z.string().optional().meta({
          description:
            "The record's route path in this application, without the deployment prefix, when the sender gave one.",
        }),
        status: notificationStatus.meta({
          description: 'Summarized from the current state of every delivery.',
        }),
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime().meta({
          description: 'The latest change to the log or any of its deliveries.',
        }),
      })
      .meta({
        description:
          'The notification log. The message content is never included.',
      }),
    deliveries: z.array(
      z.object({
        delivery: NotificationDeliverySchema,
        attempts: z.array(NotificationAttemptSchema),
        retryAudits: z.array(NotificationRetryAuditSchema),
      }),
    ),
  })
  .meta({ ref: 'NotificationLogDetails' });
