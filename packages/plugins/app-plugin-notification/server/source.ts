import { isNotificationTarget } from '../shared/target.js';

/** The longest source label: the label is stored and searched as an indexed string. */
export const NOTIFICATION_SOURCE_LABEL_MAX_LENGTH = 191;
/** The longest source path. */
export const NOTIFICATION_SOURCE_PATH_MAX_LENGTH = 2_000;

/** What a send is about, as the delivery log shows it. */
export interface NotificationSource {
  /** What kind of record or sender, such as `purchaseOrder`. */
  readonly type: string;
  /** The record's id. */
  readonly referenceId?: string;
  /**
   * What people call the record, such as the order number `PO-000005`. The delivery log shows it in place of the
   * type and id, and finds the send by it. Never put message content here.
   */
  readonly label?: string;
  /**
   * The record's page in this application, as a route path such as `/orders/6a9cb2d6`, without the deployment prefix.
   * The delivery log links the label to it. Only application routes are accepted, never a full URL.
   */
  readonly path?: string;
}

/**
 * Checks the optional `label` and `path` of a source and returns the source with the label trimmed. A source without
 * them is returned as it is, so sends that do not use them keep their stored values and idempotency fingerprints.
 */
export function validateNotificationSourceDetails<
  T extends NotificationSource | undefined,
>(source: T): T {
  if (!source || typeof source !== 'object') return source;
  const { label, path } = source;
  if (label === undefined && path === undefined) return source;
  if (
    label !== undefined &&
    (typeof label !== 'string' ||
      !label.trim() ||
      label.trim().length > NOTIFICATION_SOURCE_LABEL_MAX_LENGTH)
  )
    throw new Error(
      `Notification source label must be a non-empty string of at most ${NOTIFICATION_SOURCE_LABEL_MAX_LENGTH} characters.`,
    );
  if (
    path !== undefined &&
    (typeof path !== 'string' ||
      path.length > NOTIFICATION_SOURCE_PATH_MAX_LENGTH ||
      !isNotificationTarget({ type: 'route', path }))
  )
    throw new Error(
      'Notification source path must be a route path of this application, such as /orders/1.',
    );
  return {
    ...source,
    ...(label === undefined ? {} : { label: label.trim() }),
  };
}
