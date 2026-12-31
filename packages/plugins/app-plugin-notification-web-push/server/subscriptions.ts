import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseConnection } from '@nocobase/db';
import type { SecretsService } from '@nocobase/app-server/secrets';
import { z } from 'zod';

export const PUSH_SECRET_PURPOSE = 'web-push/subscription';
export interface SubscriptionInputValue {
  name: string;
  locale: string;
  /**
   * The caller's device this subscription renews, such as after a VAPID key change or a browser renewal. The device
   * keeps its ID, name and paused state and takes the new endpoint; a device that is gone or someone else's is refused.
   */
  replaces?: string;
  subscription: {
    endpoint: string;
    expirationTime?: number | null;
    keys: { p256dh: string; auth: string };
  };
}
export const SubscriptionInput: z.ZodObject<{
  name: z.ZodString;
  locale: z.ZodString;
  replaces: z.ZodOptional<z.ZodString>;
  subscription: z.ZodObject<{
    endpoint: z.ZodString;
    expirationTime: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    keys: z.ZodObject<{ p256dh: z.ZodString; auth: z.ZodString }>;
  }>;
}> = z.strictObject({
  name: z.string().trim().min(1).max(100),
  locale: z.string().trim().min(1).max(100),
  replaces: z.string().uuid().optional(),
  subscription: z.strictObject({
    endpoint: z.string().url().max(4096),
    expirationTime: z.number().nonnegative().nullable().optional(),
    keys: z.strictObject({
      p256dh: z.string().regex(/^[\w-]{87}$/u),
      auth: z.string().regex(/^[\w-]{22}$/u),
    }),
  }),
});
export interface SubscriptionRow {
  id: string;
  userId: string;
  endpointHash: string;
  subscriptionSealed: string;
  name: string;
  locale: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
export type Device = Pick<
  SubscriptionRow,
  'id' | 'name' | 'locale' | 'enabled' | 'createdAt' | 'updatedAt'
>;
export class PushError extends Error {
  constructor(
    public readonly code:
      | 'unavailable'
      | 'endpoint'
      | 'owned'
      | 'missing'
      | 'limited'
      | 'payload'
      | 'paused'
      | 'expired'
      | 'network'
      | 'gateway_auth'
      | 'gateway_limited'
      | 'gateway'
      | 'device_limit_reached',
  ) {
    super(`Web Push ${code}.`);
  }
}
/** A transport failure; `sent` is false when the request never reached the push service, so a retry is safe. */
export class PushTransportError extends Error {
  constructor(
    message: string,
    public readonly sent: boolean,
  ) {
    super(message);
  }
}
/** How many browsers one person may subscribe unless `push.maxDevices` says otherwise. */
export const DEFAULT_MAX_PUSH_DEVICES = 20;
/** A closed set of browser vendors prevents subscription APIs becoming an arbitrary HTTP client. */
export function validateEndpoint(value: string): URL {
  const url = new URL(value);
  const host = url.hostname.toLowerCase();
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    url.hash ||
    !(
      host === 'fcm.googleapis.com' ||
      host === 'updates.push.services.mozilla.com' ||
      host.endsWith('.push.apple.com') ||
      host.endsWith('.notify.windows.com')
    )
  )
    throw new PushError('endpoint');
  return url;
}
export const publicDevice = (row: SubscriptionRow): Device => ({
  id: row.id,
  name: row.name,
  locale: row.locale,
  enabled: row.enabled,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
export interface Subscriptions {
  readonly ready: boolean;
  list(userId: string): Promise<Device[]>;
  enabled(): Promise<SubscriptionRow[]>;
  forUser(userId: string): Promise<SubscriptionRow[]>;
  /** The enabled devices of every user in `userIds`, in one query per hundred users. */
  forUsers(userIds: readonly string[]): Promise<SubscriptionRow[]>;
  get(userId: string, id: string): Promise<SubscriptionRow | null>;
  save(userId: string, input: SubscriptionInputValue): Promise<Device>;
  update(userId: string, id: string, enabled: boolean): Promise<Device>;
  remove(userId: string, id: string): Promise<boolean>;
  /**
   * Removes a device the push service reported gone, only while it still has the endpoint that push went to: a
   * device renewed in place meanwhile keeps its new endpoint when the old one's answer arrives late.
   */
  expire(
    row: Pick<SubscriptionRow, 'id' | 'userId' | 'endpointHash'>,
  ): Promise<boolean>;
  open(row: SubscriptionRow): SubscriptionInputValue['subscription'];
  /**
   * Whether the browser subscribed for another VAPID key than the current one, so the push service would refuse it.
   * The device stays for its browser to renew in place; a device saved before keys were recorded is never stale here.
   */
  stale?(row: SubscriptionRow): boolean;
}
/** Runs `run` while no other new-device save of the same person runs, in this or, with a shared lock, any instance. */
export type PerUserExclusive = <T>(
  userId: string,
  run: () => Promise<T>,
) => Promise<T>;
/** A lock per person in this process's memory, for applications without a shared lock service. */
export function memoryExclusive(): PerUserExclusive {
  const tails = new Map<string, Promise<unknown>>();
  return async (userId, run) => {
    const previous = tails.get(userId) ?? Promise.resolve();
    const current = previous.then(run, run);
    const tail = current.catch(() => undefined);
    tails.set(userId, tail);
    try {
      return await current;
    } finally {
      if (tails.get(userId) === tail) tails.delete(userId);
    }
  };
}
export function createSubscriptions(
  connection: () => DatabaseConnection,
  secrets: Pick<SecretsService, 'ready' | 'seal' | 'open'>,
  /** Read on each new device, so a configuration change applies without a restart. */
  maxDevices: () => number = () => DEFAULT_MAX_PUSH_DEVICES,
  exclusive: PerUserExclusive = memoryExclusive(),
  /** The VAPID public key browsers subscribe with now, read on each use; recorded with each subscription. */
  serverKey: () => string | undefined = () => undefined,
): Subscriptions {
  const rows = () =>
    connection().repository<SubscriptionRow>('webPushSubscriptions');
  /** The sealed subscription with the VAPID key it was made for, which the push service checks on every send. */
  const unseal = (
    row: SubscriptionRow,
  ): { readonly subscription: unknown; readonly serverKey?: string } => {
    const { serverKey: key, ...subscription } = JSON.parse(
      secrets.open(row.subscriptionSealed, {
        purpose: PUSH_SECRET_PURPOSE,
        aad: [row.id, row.userId],
      }),
    ) as Record<string, unknown>;
    return {
      subscription,
      ...(typeof key === 'string' ? { serverKey: key } : {}),
    };
  };
  return {
    get ready(): boolean {
      return secrets.ready;
    },
    async list(userId: string): Promise<Device[]> {
      return (
        await rows().findMany({
          filter: { userId },
          sort: (sort) => [
            sort.field('createdAt').asc(),
            sort.field('id').asc(),
          ],
        })
      ).map(publicDevice);
    },
    async enabled(): Promise<SubscriptionRow[]> {
      return rows().findMany({ filter: { enabled: true } });
    },
    async forUser(userId: string): Promise<SubscriptionRow[]> {
      return rows().findMany({ filter: { userId, enabled: true } });
    },
    async forUsers(userIds: readonly string[]): Promise<SubscriptionRow[]> {
      const found: SubscriptionRow[] = [];
      for (let index = 0; index < userIds.length; index += 100) {
        const batch = userIds.slice(index, index + 100);
        found.push(
          ...(await rows().findMany({
            filter: (f) =>
              f.and([
                f.boolean('enabled').isTrue(),
                f.or(batch.map((id) => f.string('userId').eq(id))),
              ]),
          })),
        );
      }
      return found;
    },
    async get(userId: string, id: string): Promise<SubscriptionRow | null> {
      return (await rows().findOne({ filter: { id, userId } })) ?? null;
    },
    async save(
      userId: string,
      input: z.infer<typeof SubscriptionInput>,
    ): Promise<Device> {
      if (!secrets.ready) throw new PushError('unavailable');
      const key = serverKey();
      const subscription = {
        endpoint: validateEndpoint(input.subscription.endpoint).href,
        keys: input.subscription.keys,
        ...(key ? { serverKey: key } : {}),
      };
      const endpointHash = createHash('sha256')
        .update(subscription.endpoint)
        .digest('hex');
      const now = new Date().toISOString();
      const sealed = (id: string) =>
        secrets.seal(JSON.stringify(subscription), {
          purpose: PUSH_SECRET_PURPOSE,
          aad: [id, userId],
        });
      const values = (id: string, enabled: boolean) => ({
        name: input.name,
        locale: input.locale,
        enabled,
        updatedAt: now,
        subscriptionSealed: sealed(id),
      });
      const renew = async (previous: SubscriptionRow): Promise<Device> => {
        if (previous.userId !== userId) throw new PushError('owned');
        const changed = values(previous.id, previous.enabled);
        const { updatedCount } = await rows().updateMany({
          filter: { id: previous.id, userId },
          values: changed,
        });
        // Removed by a concurrent request since it was read: answering it as saved would keep a device that is gone.
        if (!updatedCount) throw new PushError('missing');
        return publicDevice({ ...previous, ...changed });
      };
      if (input.replaces) {
        const replaces = input.replaces;
        // Only the caller's own device can be renewed; after an account switch the browser's old device is not theirs.
        const target = await rows().findOne({
          filter: { id: replaces, userId },
        });
        if (!target) throw new PushError('missing');
        const move = async (): Promise<Device> => {
          const holder = await rows().findOne({ filter: { endpointHash } });
          if (holder && holder.id !== target.id) {
            if (holder.userId !== userId) throw new PushError('owned');
            // The endpoint already is another of the caller's devices: keep that one and drop the stale one.
            await rows().deleteMany({ filter: { id: target.id, userId } });
            return renew(holder);
          }
          const changed = {
            endpointHash,
            locale: input.locale,
            updatedAt: now,
            subscriptionSealed: sealed(target.id),
          };
          const { updatedCount } = await rows().updateMany({
            filter: { id: target.id, userId },
            values: changed,
          });
          if (!updatedCount) throw new PushError('missing');
          return publicDevice({ ...target, ...changed });
        };
        try {
          return await move();
        } catch (error) {
          if (error instanceof PushError) throw error;
          // A concurrent save took the endpoint first; settle against it.
          return move();
        }
      }
      const previous = await rows().findOne({ filter: { endpointHash } });
      if (previous) return renew(previous);
      // A new browser counts against the person's devices; removing one is theirs to choose, never silent. The count
      // and the insert run under the person's lock, so two browsers cannot both take the last place.
      return exclusive(userId, async () => {
        const raced = await rows().findOne({ filter: { endpointHash } });
        if (raced) return renew(raced);
        if ((await rows().count({ filter: { userId } })) >= maxDevices())
          throw new PushError('device_limit_reached');
        const id = randomUUID();
        const created = values(id, true);
        try {
          await rows().createOne({
            values: { id, userId, endpointHash, createdAt: now, ...created },
          });
        } catch (error) {
          // Another person's save of the same endpoint won the unique hash: settle against it.
          const winner = await rows().findOne({ filter: { endpointHash } });
          if (!winner) throw error;
          return renew(winner);
        }
        return publicDevice({
          id,
          userId,
          endpointHash,
          createdAt: now,
          ...created,
        });
      });
    },
    async update(
      userId: string,
      id: string,
      enabled: boolean,
    ): Promise<Device> {
      const changed = await rows().updateMany({
        filter: { id, userId },
        values: { enabled, updatedAt: new Date().toISOString() },
        select: (select) =>
          select.fields(
            'id',
            'name',
            'locale',
            'enabled',
            'createdAt',
            'updatedAt',
          ),
      });
      if (!changed.updatedCount) throw new PushError('missing');
      return changed.records[0];
    },
    async remove(userId: string, id: string): Promise<boolean> {
      const deleted = await rows().deleteMany({ filter: { id, userId } });
      return deleted.deletedCount > 0;
    },
    async expire({ id, userId, endpointHash }): Promise<boolean> {
      const deleted = await rows().deleteMany({
        filter: { id, userId, endpointHash },
      });
      return deleted.deletedCount > 0;
    },
    open(
      row: SubscriptionRow,
    ): z.infer<typeof SubscriptionInput>['subscription'] {
      return SubscriptionInput.parse({
        name: row.name,
        locale: row.locale,
        subscription: unseal(row).subscription,
      }).subscription;
    },
    stale(row: SubscriptionRow): boolean {
      const current = serverKey();
      const saved = unseal(row).serverKey;
      return current !== undefined && saved !== undefined && saved !== current;
    },
  };
}
