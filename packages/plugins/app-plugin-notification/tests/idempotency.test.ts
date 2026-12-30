import { createHash } from 'node:crypto';

import type { DatabaseManager } from '@nocobase/db';
import { createLogger } from '@nocobase/logging';
import { describe, expect, it } from 'vitest';

import type {
  ChannelInstance,
  ChannelPreparationInput,
} from '@nocobase/notification';
import { createNotificationManager } from '@nocobase/notification';
import { createNotificationRegistry } from '../server/registry.js';
import type { ProviderSendResult } from '@nocobase/notification';
import { FakeNotificationStore } from './helpers/fake-notification-store.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';
import {
  notificationRequestFingerprint,
  notifyRequestFingerprint,
  validateNotificationIdempotencyKey,
} from '@nocobase/notification';

describe('notification idempotency', () => {
  it('normalizes Channel and object key order', () => {
    const first = {
      idempotencyKey: 'approval:42',
      messages: {
        email: { to: 'a@example.com', subject: 'Approved', text: 'Hello' },
        hook: { text: 'Hello' },
      },
    };
    const reordered = {
      idempotencyKey: 'approval:42',
      messages: {
        hook: { text: 'Hello' },
        email: { text: 'Hello', subject: 'Approved', to: 'a@example.com' },
      },
    };
    expect(notificationRequestFingerprint(first)).toBe(
      notificationRequestFingerprint(reordered),
    );
    expect(notificationRequestFingerprint(first)).not.toBe(
      notificationRequestFingerprint({
        ...first,
        messages: { hook: { text: 'Changed' } },
      }),
    );
    expect(notificationRequestFingerprint(first)).toBe(
      notificationRequestFingerprint({
        ...first,
        source: { type: 'application' },
      }),
    );
  });
  it('tells sends apart by kind and by the instant of a date', () => {
    const send = (kind: string | undefined, at: string) => ({
      idempotencyKey: 'approval:42',
      ...(kind === undefined ? {} : { kind }),
      messages: { inbox: { title: 'Due', at: new Date(at) } },
    });
    const base = notificationRequestFingerprint(
      send(undefined, '2026-12-01T00:00:00.000Z'),
    );

    expect(
      notificationRequestFingerprint(
        send(undefined, '2026-12-02T00:00:00.000Z'),
      ),
    ).not.toBe(base);
    expect(
      notificationRequestFingerprint(
        send('approval.requested', '2026-12-01T00:00:00.000Z'),
      ),
    ).not.toBe(base);
    // A date stays apart from its text and from a plain object that looks like one.
    for (const at of [
      '2026-12-01T00:00:00.000Z',
      { $date: '2026-12-01T00:00:00.000Z' },
    ])
      expect(
        notificationRequestFingerprint({
          idempotencyKey: 'approval:42',
          messages: { inbox: { title: 'Due', at } },
        }),
      ).not.toBe(base);
    // Without a kind or a date, the fingerprint is the one earlier releases stored.
    expect(
      notificationRequestFingerprint({
        idempotencyKey: 'approval:42',
        messages: { hook: { text: 'Hello' } },
      }),
    ).toBe(
      'v2:' +
        createHash('sha256')
          .update(
            JSON.stringify({
              messages: { hook: { text: 'Hello' } },
              source: { type: 'application' },
            }),
          )
          .digest('hex'),
    );
  });

  it('replays plain JSON with `$` keys under the fingerprint earlier releases stored', async () => {
    const send = {
      idempotencyKey: 'sms:order-42',
      messages: {
        sms: { to: ['+8613812348000'], params: { $name: 'Alice', $code: 7 } },
      },
    };
    // The fingerprint an earlier release stored for this send: its canonical JSON, keys sorted, hashed.
    const stored =
      'v2:' +
      createHash('sha256')
        .update(
          JSON.stringify({
            messages: {
              sms: {
                params: { $code: 7, $name: 'Alice' },
                to: ['+8613812348000'],
              },
            },
            source: { type: 'application' },
          }),
        )
        .digest('hex');
    expect(notificationRequestFingerprint(send)).toBe(stored);

    // The manager replays the stored send under the same key instead of answering a conflict.
    const store = new FakeNotificationStore();
    const now = await store.now();
    await store.create({
      log: {
        id: 'earlier-send',
        idempotencyKey: send.idempotencyKey,
        requestFingerprint: stored,
        sourceType: 'application',
        messageSnapshot: {},
        status: 'completed',
        createdAt: now,
        updatedAt: now,
      },
      deliveries: [],
    });
    const registry = createNotificationRegistry();
    class SmsChannel implements ChannelInstance {
      static readonly type = 'fake-sms';
      validateMessage(message: unknown) {
        return { message: message as object, recipients: [{}] };
      }
      async prepare({ message }: ChannelPreparationInput): Promise<object> {
        return message;
      }
      async send(): Promise<ProviderSendResult> {
        return { status: 'accepted' };
      }
    }
    registry.registerChannelType(SmsChannel);
    const manager = createNotificationManager({
      database: {} as DatabaseManager,
      executor: new InlineJobExecutor(),
      store,
      registry,
      logger: createLogger({ level: 'silent' }),
      config: { channels: { sms: { type: 'fake-sms' } } },
    });
    try {
      await expect(manager.send(send as never)).resolves.toMatchObject({
        notificationId: 'earlier-send',
        deduplicated: true,
      });
    } finally {
      await manager.close();
    }
  });

  it('requires a trimmed key with a bounded length', () => {
    expect(() =>
      validateNotificationIdempotencyKey('order:42:user:7'),
    ).not.toThrow();
    for (const key of ['', ' padded ', 'x'.repeat(192)])
      expect(() => validateNotificationIdempotencyKey(key)).toThrow();
  });
  it('tells notify() requests apart by every data value, dates included', () => {
    const request = (data: Record<string, unknown>) =>
      notifyRequestFingerprint({ kind: 'reminder', to: ['b', 'a'], data });
    const due = new Date('2026-11-22T09:00:00.000Z');
    expect(request({ due, title: 'Plan' })).toBe(
      request({ title: 'Plan', due: new Date(due.getTime()) }),
    );
    expect(request({ due })).not.toBe(
      request({ due: new Date('2026-11-23T09:00:00.000Z') }),
    );
    // A date never reads like an object that only looks like one.
    expect(request({ due })).not.toBe(
      request({ due: { $date: due.toISOString() } }),
    );
    expect(request({ due: { $object: due } })).not.toBe(
      request({ due: { $date: due.toISOString() } }),
    );
    expect(request({ items: [1, 2] })).not.toBe(request({ items: [2, 1] }));
    expect(request({ note: undefined })).toBe(request({}));
  });

  it('refuses notify() data it cannot compare', () => {
    for (const value of [
      new Map([['a', 1]]),
      new Set([1]),
      new Date(Number.NaN),
      Number.NaN,
      Number.POSITIVE_INFINITY,
      10n,
      () => 1,
      Symbol('x'),
      new (class Due {
        at = 1;
      })(),
      [undefined],
    ])
      expect(() =>
        notifyRequestFingerprint({
          kind: 'reminder',
          to: ['a'],
          data: { value },
        }),
      ).toThrow(/notify\.data\.value/);
  });
});
