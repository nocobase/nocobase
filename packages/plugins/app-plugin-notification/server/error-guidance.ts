import type { Context } from 'hono';

import { isNotificationTarget } from '../shared/target.js';
import { resolveRequestText } from './http-errors.js';
import { isServiceErrorCode, sanitizeError } from '@nocobase/notification';
import type { NotificationRuntime } from './runtime.js';
import type {
  NotificationDeliveryStatus,
  NotificationErrorRecord,
} from '@nocobase/notification';
import type { BatchResult as NotificationSendResult } from '@nocobase/notification';

/** A stored error with what its channel type says about it, in the request's language. */
export interface DescribedNotificationError extends NotificationErrorRecord {
  readonly summary?: string;
  readonly action?: string;
  readonly link?: { readonly text: string; readonly path: string };
}

type Describer = Pick<NotificationRuntime, 'describeError'>;

function describe(
  context: Context,
  runtime: Describer,
  providerType: string,
  stored: NotificationErrorRecord,
): DescribedNotificationError {
  // Sanitized before the channel type sees it: it can only describe the code and the category, never provider text.
  const error = sanitizeError(stored);
  if (isServiceErrorCode(error.code)) return error;
  const guidance = runtime.describeError?.(providerType, {
    ...(error.code ? { code: error.code } : {}),
    ...(error.category ? { category: error.category } : {}),
  });
  if (!guidance) return error;
  const { summary, action, link } = guidance;
  return {
    ...error,
    summary: resolveRequestText(context, summary),
    ...(action === undefined
      ? {}
      : { action: resolveRequestText(context, action) }),
    // Another site is not linked.
    ...(link && isNotificationTarget({ type: 'route', path: link.path })
      ? {
          link: {
            text: resolveRequestText(context, link.text),
            path: link.path,
          },
        }
      : {}),
  };
}

/** Delivery log entries whose last error and attempt errors carry the cause and the fix their channel type gives. */
export function withErrorGuidance<
  T extends {
    readonly delivery: {
      readonly providerType: string;
      readonly lastError?: NotificationErrorRecord;
    };
    readonly attempts?: readonly {
      readonly providerType: string;
      readonly error?: NotificationErrorRecord;
    }[];
  },
>(context: Context, runtime: Describer, entries: readonly T[]): readonly T[] {
  return entries.map((entry) => ({
    ...entry,
    delivery: entry.delivery.lastError
      ? {
          ...entry.delivery,
          lastError: describe(
            context,
            runtime,
            entry.delivery.providerType,
            entry.delivery.lastError,
          ),
        }
      : entry.delivery,
    ...(entry.attempts
      ? {
          attempts: entry.attempts.map((attempt) =>
            attempt.error
              ? {
                  ...attempt,
                  error: describe(
                    context,
                    runtime,
                    attempt.providerType,
                    attempt.error,
                  ),
                }
              : attempt,
          ),
        }
      : {}),
  }));
}

/** The order in which a test's deliveries, such as one per browser device, decide what the test shows. */
const TEST_STATUS_ORDER: readonly NotificationDeliveryStatus[] = [
  'failed',
  'retrying',
  'unknown',
  'pending',
  'preparing',
  'submitting',
  'accepted',
];

/** The delivery that tells how a channel test went: one that failed when any did. */
export function testDelivery(
  context: Context,
  runtime: Describer,
  sent: Pick<NotificationSendResult, 'deliveries'>,
):
  | {
      readonly id: string;
      readonly status: NotificationDeliveryStatus;
      readonly lastError?: DescribedNotificationError;
    }
  | undefined {
  const delivery = TEST_STATUS_ORDER.flatMap((status) =>
    (sent.deliveries ?? []).filter((item) => item.status === status),
  )[0];
  if (!delivery) return undefined;
  return {
    id: delivery.id,
    status: delivery.status,
    ...(delivery.error && delivery.status !== 'accepted'
      ? {
          lastError: describe(
            context,
            runtime,
            delivery.provider.type,
            delivery.error,
          ),
        }
      : {}),
  };
}
