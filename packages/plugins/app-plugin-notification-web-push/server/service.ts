import { randomUUID } from 'node:crypto';
import { resolveSupportedLocale, type I18nRuntime } from '@nocobase/i18n';
import locales from './locales/index.js';
import type { WebPushServerResource } from './locales/en-US.js';
import type {
  NotificationProviderErrorCategory,
  NotificationService,
  ProviderSendResult,
} from '@nocobase/notification';
import { z } from 'zod';
import {
  PushError,
  PushTransportError,
  type Subscriptions,
  type SubscriptionRow,
  type SubscriptionInputValue,
  type Device,
} from './subscriptions.js';

export interface PushDeliveryOptions {
  urgency?: 'very-low' | 'low' | 'normal' | 'high';
  ttl?: number;
}

export interface WebPushMessage extends PushDeliveryOptions {
  to: { id: string; userId: string }[];
  title: string;
  body?: string;
  url: string;
  dedupeKey: string;
  /** The count the installed app's icon badge shows once this push arrives; 0 clears it. */
  badge?: number;
  /** The application's durable revision for this exact count, shared with the page. */
  badgeVersion?: number;
  /** The account or other application-defined scope of the count and its revisions. */
  badgeScope?: string;
  /** Device diagnostics need an explicit failure when the device cannot be reached. */
  requireDelivery?: boolean;
  beforeSend?: { name: string; context?: unknown };
}
export const PushMessage: z.ZodType<WebPushMessage> = z.object({
  to: z.array(z.object({ id: z.string(), userId: z.string() })).min(1),
  title: z.string().max(200),
  body: z.string().optional(),
  url: z.string().max(4096),
  dedupeKey: z.string().max(512),
  badge: z.number().int().min(0).max(1_000_000).optional(),
  badgeVersion: z.number().int().min(0).optional(),
  badgeScope: z.string().max(128).optional(),
  urgency: z.enum(['very-low', 'low', 'normal', 'high']).optional(),
  ttl: z.number().int().min(0).max(2_419_200).optional(),
  requireDelivery: z.boolean().optional(),
  beforeSend: z.object({ name: z.string(), context: z.unknown() }).optional(),
});
export interface PreparedPush {
  device: { id: string; userId: string };
  message: Omit<WebPushMessage, 'to'>;
}
/** Runs on every attempt, after resolving the current enabled device. Missing hooks fail closed. */
export type BeforePush = (
  input: PreparedPush,
  device: SubscriptionRow,
  signal: AbortSignal,
) => Promise<false | Partial<Omit<WebPushMessage, 'to' | 'beforeSend'>>>;
/** Runs after an authenticated device subscription has been saved. */
export type AfterSubscribe = (userId: string, device: Device) => Promise<void>;
export interface WebPushDependencies {
  subscriptions: Subscriptions;
  notifications: () => NotificationService;
  transport: (
    subscription: ReturnType<Subscriptions['open']>,
    payload: object,
    signal: AbortSignal,
    options?: PushDeliveryOptions,
  ) => Promise<number>;
  base: string;
  /** The configured `web-push` channel device tests use, read on each test. */
  channel?: string | (() => string);
  i18n?: I18nRuntime;
  /** Shares the device test cooldown across application instances; in-process memory without it. */
  testLimiter?: PushTestLimiter;
  /** Whether pushes can be signed, and whether the contact is still the template placeholder. */
  readiness?: () => PushReadiness;
}
export interface PushReadiness {
  /** `WEB_PUSH_PRIVATE_KEY` is set. */
  readonly privateKey: boolean;
  /** The secrets store that encrypts device subscriptions is ready. */
  readonly keyStore: boolean;
  /** The contact still names `example.com`. */
  readonly placeholderContact: boolean;
  /** The contact with a mailbox's name masked, such as `mailto:o***@company.test`. */
  readonly contact?: string;
  /** The proxy's scheme and host, never its credentials. */
  readonly proxy?: string;
}
/** One device test per person per cooldown. */
export interface PushTestLimiter {
  /** Reserves the person's test; `false` while a previous one is still cooling down. */
  take(userId: string): Promise<boolean>;
  /** Releases a reservation whose test failed, so the person can retry at once. */
  release(userId: string): Promise<void>;
}
export const PUSH_TEST_COOLDOWN_MS = 30_000;
/** A bounded least-recently-used cooldown in this process's memory. */
export function memoryTestLimiter(
  cooldown: number = PUSH_TEST_COOLDOWN_MS,
  capacity: number = 2048,
): PushTestLimiter {
  const testing = new Map<string, number>();
  return {
    async take(userId) {
      const now = Date.now();
      const last = testing.get(userId);
      if (last !== undefined && now - last < cooldown) return false;
      testing.delete(userId);
      testing.set(userId, now);
      if (testing.size > capacity) testing.delete(testing.keys().next().value!);
      return true;
    },
    async release(userId) {
      testing.delete(userId);
    },
  };
}
/** `path` inside the application at `base`: `/approvals/1` under `/main` is `/main/approvals/1`. */
export function appPath(base: string, path = '/'): string {
  return `${base.replace(/\/+$/u, '')}/${path.replace(/^\/+/u, '')}`;
}
/** Constrain even malformed/absolute click URLs to the application's path; the worker rechecks origin. */
export function pushTarget(value: string, base: string): string {
  const scope = `${base.replace(/\/+$/u, '')}/`;
  const origin = 'https://web-push.invalid';
  if (
    !value.startsWith('/') ||
    value.startsWith('//') ||
    [...value].some(
      (character) =>
        character <= ' ' || character === '\x7f' || character === '\\',
    )
  )
    throw new PushError('endpoint');
  const url = new URL(value, origin + scope);
  if (url.origin !== origin || !url.pathname.startsWith(scope))
    throw new PushError('endpoint');
  return url.pathname + url.search + url.hash;
}
/** RFC 8291 aes128gcm adds an 86-byte header and 17-byte record overhead to the 4096-byte body. */
export const MAX_WEB_PUSH_PAYLOAD_BYTES = 3993;
export interface WebPushPayload {
  title: string;
  body: string;
  url: string;
  dedupeKey: string;
  badge?: number;
  badgeVersion?: number;
  badgeScope?: string;
}
function payloadOf(
  message: Omit<WebPushMessage, 'to'>,
  base: string,
): WebPushPayload {
  return {
    title: message.title,
    body: message.body ?? '',
    url: pushTarget(message.url, base),
    dedupeKey: message.dedupeKey,
    ...(Number.isSafeInteger(message.badge) &&
    message.badge! >= 0 &&
    Number.isSafeInteger(message.badgeVersion) &&
    message.badgeVersion! >= 0
      ? {
          badge: message.badge,
          badgeVersion: message.badgeVersion,
          badgeScope: message.badgeScope ?? '',
        }
      : {}),
  };
}
const payloadBytes = (payload: WebPushPayload): number =>
  Buffer.byteLength(JSON.stringify(payload), 'utf8');
export function pushPayload(
  message: Omit<WebPushMessage, 'to'>,
  base: string,
): WebPushPayload {
  const payload = payloadOf(message, base);
  if (payloadBytes(payload) > MAX_WEB_PUSH_PAYLOAD_BYTES)
    throw new PushError('payload');
  return payload;
}
/** The longest prefix of `text` that `fits`, ending in an ellipsis, cut between code points so emoji stay whole. */
function clip(text: string, fits: (value: string) => boolean): string {
  if (fits(text)) return text;
  const characters = Array.from(text);
  let low = 0;
  let high = characters.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(`${characters.slice(0, middle).join('')}…`)) low = middle;
    else high = middle - 1;
  }
  const clipped = `${characters.slice(0, low).join('')}…`;
  return fits(clipped) ? clipped : '';
}
/**
 * Shortens the body, then the title, until the browser payload fits the Web Push size limit, and the title to its
 * 200 UTF-16 units. Notifications composed from long content arrive shortened rather than failing.
 */
export function fitPushText<T extends Omit<WebPushMessage, 'to'>>(
  message: T,
  base: string,
): T {
  const title = clip(message.title, (value) => value.length <= 200);
  const fits = (candidate: Omit<WebPushMessage, 'to'>) =>
    payloadBytes(payloadOf(candidate, base)) <= MAX_WEB_PUSH_PAYLOAD_BYTES;
  let fitted: T = { ...message, title };
  if (fitted.body && !fits(fitted))
    fitted = {
      ...fitted,
      body: clip(fitted.body, (body) => fits({ ...fitted, body })),
    };
  if (!fits(fitted))
    fitted = {
      ...fitted,
      title: clip(fitted.title, (value) => fits({ ...fitted, title: value })),
    };
  return fitted;
}
export interface WebPushService {
  readonly subscriptions: Subscriptions;
  /** The application's public base path, which every click URL stays inside. */
  readonly base: string;
  /** What an administrator still has to configure, for the channel's diagnosis. */
  readiness(): PushReadiness;
  validateMessage(input: unknown): WebPushMessage;
  beforeSend(name: string, hook: BeforePush): () => void;
  afterSubscribe(name: string, hook: AfterSubscribe): () => void;
  subscribe(userId: string, input: SubscriptionInputValue): Promise<Device>;
  test(userId: string, id: string): Promise<void>;
  deliver(
    input: PreparedPush,
    signal: AbortSignal,
  ): Promise<ProviderSendResult>;
}
/** The stable code of a push that did not reach the browser, kept in the delivery log. */
export type PushErrorCode =
  | 'PUSH_ABORTED'
  | 'PUSH_AUTH_REJECTED'
  | 'PUSH_DEVICE_UNAVAILABLE'
  | 'PUSH_HOOK_UNAVAILABLE'
  | 'PUSH_KEY_CHANGED'
  | 'PUSH_NOT_CONFIGURED'
  | 'PUSH_PAYLOAD_INVALID'
  | 'PUSH_RATE_LIMITED'
  | 'PUSH_REJECTED'
  | 'PUSH_SERVICE_UNAVAILABLE'
  | 'PUSH_SUBSCRIPTION_EXPIRED'
  | 'PUSH_UNCONFIRMED'
  | 'PUSH_UNREACHABLE';

/** What the push service's HTTP status says about a push it refused. */
function rejection(status: number): {
  readonly code: PushErrorCode;
  readonly category: NotificationProviderErrorCategory;
} {
  if (status === 404 || status === 410)
    return { code: 'PUSH_SUBSCRIPTION_EXPIRED', category: 'recipient' };
  if (status === 401 || status === 403)
    return { code: 'PUSH_AUTH_REJECTED', category: 'authentication' };
  if (status === 413)
    return { code: 'PUSH_PAYLOAD_INVALID', category: 'provider' };
  if (status === 429)
    return { code: 'PUSH_RATE_LIMITED', category: 'rate_limit' };
  return {
    code: status >= 500 ? 'PUSH_SERVICE_UNAVAILABLE' : 'PUSH_REJECTED',
    category: 'provider',
  };
}

function testFailure(
  category?: NotificationProviderErrorCategory,
): PushError['code'] {
  switch (category) {
    case 'configuration':
      return 'unavailable';
    case 'authentication':
      return 'gateway_auth';
    case 'network':
    case 'timeout':
      return 'network';
    case 'rate_limit':
      return 'gateway_limited';
    default:
      return 'gateway';
  }
}

export function createWebPushService(
  deps: WebPushDependencies,
): WebPushService {
  const hooks = new Map<string, BeforePush>();
  const subscribed = new Map<string, AfterSubscribe>();
  const limiter = deps.testLimiter ?? memoryTestLimiter();
  const channel = () =>
    (typeof deps.channel === 'function' ? deps.channel() : deps.channel) ??
    'webPush';
  return {
    subscriptions: deps.subscriptions,
    base: deps.base,
    readiness: () =>
      deps.readiness?.() ?? {
        privateKey: true,
        keyStore: true,
        placeholderContact: false,
      },
    validateMessage(input: unknown): WebPushMessage {
      const message = PushMessage.parse(input);
      return { ...message, ...pushPayload(message, deps.base) };
    },
    afterSubscribe(name: string, hook: AfterSubscribe): () => void {
      if (subscribed.has(name))
        throw new Error('Duplicate Web Push subscription hook.');
      subscribed.set(name, hook);
      return () => {
        subscribed.delete(name);
      };
    },
    async subscribe(
      userId: string,
      input: SubscriptionInputValue,
    ): Promise<Device> {
      const device = await deps.subscriptions.save(userId, input);
      for (const hook of subscribed.values()) await hook(userId, device);
      return device;
    },
    beforeSend(name: string, hook: BeforePush): () => void {
      if (hooks.has(name)) throw new Error('Duplicate Web Push hook.');
      hooks.set(name, hook);
      return () => {
        hooks.delete(name);
      };
    },
    async test(userId: string, id: string): Promise<void> {
      const row = await deps.subscriptions.get(userId, id);
      if (!row) throw new PushError('missing');
      if (!row.enabled) throw new PushError('paused');
      if (!(await limiter.take(userId))) throw new PushError('limited');
      try {
        await send();
      } catch (error) {
        // A test that did not reach the browser does not spend the person's cooldown.
        await limiter.release(userId).catch(() => undefined);
        throw error;
      }
      async function send(): Promise<void> {
        const locale =
          resolveSupportedLocale(row!.locale, Object.keys(locales)) ?? 'en-US';
        let title: string;
        if (deps.i18n) {
          await deps.i18n.ensureLocaleLoaded(locale);
          title = deps.i18n.getFixedT(
            '@nocobase/app-plugin-notification-web-push',
            locale,
          )('testNotification');
        } else {
          // Standalone service users can load the same catalogue without an application container.
          const resource = (await locales[locale]()) as {
            default: WebPushServerResource;
          };
          title = resource.default.testNotification;
        }
        const dedupeKey = `test:${randomUUID()}`;
        const {
          results: [result],
        } = await deps.notifications().sendDirect({
          to: { channel: channel() },
          message: {
            to: [{ id, userId }],
            title,
            body: '',
            url: appPath(deps.base),
            dedupeKey,
            requireDelivery: true,
          },
        });
        if (result?.status !== 'accepted') {
          const category = result?.error.category;
          if (category === 'recipient') {
            // The transient sender keeps the failure category and strips provider-specific details.
            const current = await deps.subscriptions.get(userId, id);
            throw new PushError(
              current?.enabled === false ? 'paused' : 'expired',
            );
          }
          throw new PushError(testFailure(category));
        }
      }
    },
    async deliver(
      input: PreparedPush,
      signal: AbortSignal,
    ): Promise<ProviderSendResult> {
      const row = await deps.subscriptions.get(
        input.device.userId,
        input.device.id,
      );
      if (!row?.enabled) {
        if (!input.message.requireDelivery) return { status: 'accepted' };
        return {
          status: 'failed',
          disposition: 'never',
          error: {
            code: 'PUSH_DEVICE_UNAVAILABLE',
            category: 'recipient',
            message: 'Web Push device is paused or removed.',
          },
        };
      }
      // Made for an earlier VAPID key: the push service would refuse it. The device stays for its browser to renew in
      // place the next time it opens the application.
      if (deps.subscriptions.stale?.(row))
        return {
          status: 'failed',
          disposition: 'never',
          error: {
            code: 'PUSH_KEY_CHANGED',
            category: 'recipient',
            message:
              'Web Push device subscribed with an earlier VAPID key and must subscribe again.',
          },
        };
      let message = input.message;
      if (message.beforeSend) {
        const hook = hooks.get(message.beforeSend.name);
        if (!hook)
          return {
            status: 'failed',
            disposition: 'never',
            error: {
              code: 'PUSH_HOOK_UNAVAILABLE',
              category: 'provider',
              message: 'Web Push authorization hook unavailable.',
            },
          };
        const prepared = await hook(input, row, signal);
        if (prepared === false) return { status: 'accepted' };
        message = { ...message, ...prepared };
      }
      if (signal.aborted)
        return {
          status: 'failed',
          disposition: 'never',
          error: {
            code: 'PUSH_ABORTED',
            category: 'timeout',
            message: 'Web Push send cancelled.',
          },
        };
      let payload: WebPushPayload;
      try {
        payload = pushPayload(message, deps.base);
      } catch {
        return {
          status: 'failed',
          disposition: 'never',
          error: {
            code: 'PUSH_PAYLOAD_INVALID',
            category: 'provider',
            message: 'Web Push payload or click URL is invalid.',
          },
        };
      }
      try {
        const status = await deps.transport(
          deps.subscriptions.open(row),
          payload,
          signal,
          { ttl: message.ttl, urgency: message.urgency },
        );
        if (status === 404 || status === 410)
          // The push service already said this endpoint is gone; failing to delete it now changes nothing.
          try {
            await deps.subscriptions.expire(row);
          } catch {
            // Cleanup is retried by the next push that meets the same answer.
          }
        if (status >= 200 && status < 300) return { status: 'accepted' };
        return {
          status: 'failed',
          disposition:
            status === 429 || status >= 500 ? 'same_provider' : 'never',
          error: {
            ...rejection(status),
            message: `Web Push service rejected the request (${status}).`,
          },
        };
      } catch (error) {
        if (error instanceof PushError && error.code === 'unavailable') {
          return {
            status: 'failed',
            disposition: 'never',
            error: {
              code: 'PUSH_NOT_CONFIGURED',
              category: 'configuration',
              message: 'Web Push is not configured.',
            },
          };
        }
        if (error instanceof PushTransportError && !error.sent)
          return {
            status: 'failed',
            disposition: 'same_provider',
            error: {
              code: 'PUSH_UNREACHABLE',
              category: 'network',
              message: 'Web Push service could not be reached.',
            },
          };
        return {
          status: 'submission_unknown',
          error: {
            code: 'PUSH_UNCONFIRMED',
            category: 'network',
            message: 'Web Push delivery could not be confirmed.',
          },
        };
      }
    },
  };
}
