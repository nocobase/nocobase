import { ServiceContainer } from '@nocobase/service-provider';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createLogger } from '@nocobase/logging';
import { NotificationServiceFacade } from './runtime.js';
import { InlineJobExecutor } from './inline-job-executor.js';
import { MemoryNotificationDeliveryStore } from './memory-delivery.js';
import type {
  NotificationPreferenceStore,
  NotificationPreferenceRecord,
} from './preferences.js';
import type {
  NotificationTemplateStore,
  NotificationTemplateKey,
  NotificationTemplateOverride,
  NotificationTemplateSaveInput,
} from './template-store.js';
import type {
  ChannelTypeClass,
  ChannelContext,
  NotificationContent,
  ChannelSendInput,
  ChannelPreparationInput,
} from './channel-type.js';
import type { NotificationConfigInput, ProviderSendResult } from './types.js';
import type {
  NotificationDirectSendInput,
  NotificationDirectSendResult,
} from './contracts.js';
export { MemoryNotificationDeliveryStore };
export class MemoryNotificationPreferenceStore implements NotificationPreferenceStore {
  private readonly rows = new Map<string, NotificationPreferenceRecord>();
  async listForKind(
    kind: string,
    ids: readonly string[],
  ): Promise<NotificationPreferenceRecord[]> {
    return [...this.rows.values()].filter(
      (r) => r.kind === kind && ids.includes(r.userId),
    );
  }
  async listForUser(userId: string): Promise<NotificationPreferenceRecord[]> {
    return [...this.rows.values()].filter((r) => r.userId === userId);
  }
  async save(
    userId: string,
    items: readonly Omit<NotificationPreferenceRecord, 'userId'>[],
  ): Promise<void> {
    for (const item of items)
      this.rows.set(JSON.stringify([userId, item.kind, item.channelType]), {
        ...item,
        userId,
      });
  }
}
export class MemoryNotificationTemplateStore implements NotificationTemplateStore {
  private readonly rows = new Map<
    string,
    NotificationTemplateKey & NotificationTemplateOverride
  >();
  private id(key: NotificationTemplateKey) {
    return JSON.stringify([key.templateId, key.channelType, key.locale]);
  }
  async get(
    key: NotificationTemplateKey,
  ): Promise<NotificationTemplateOverride | undefined> {
    return this.rows.get(this.id(key));
  }
  async list(
    templateId: string,
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  > {
    return this.listMany([templateId]);
  }
  async listMany(
    templateIds: readonly string[],
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  > {
    return [...this.rows.values()].filter((row) =>
      templateIds.includes(row.templateId),
    );
  }
  async save(
    key: NotificationTemplateKey,
    input: NotificationTemplateSaveInput,
  ): Promise<'saved' | 'conflict'> {
    const id = this.id(key);
    if ((this.rows.get(id)?.revision ?? 0) !== input.expectedRevision)
      return 'conflict';
    this.rows.set(id, {
      templateId: key.templateId,
      channelType: key.channelType,
      locale: key.locale,
      title: input.title,
      body: input.body,
      revision: input.expectedRevision + 1,
      updatedById: input.updatedById ?? null,
      updatedAt: new Date().toISOString(),
    });
    return 'saved';
  }
}
interface Sent extends NotificationContent {
  mode: 'direct' | 'reliable';
  channel: string;
  channelType: string;
  content: NotificationContent;
  recipient: object;
}
interface FakeOptions {
  type: string;
  users?: Readonly<Record<string, readonly object[]>>;
  parseExternal?: (address: string) => object;
  result?: ProviderSendResult;
}
interface Message {
  content: NotificationContent;
  recipients: readonly object[];
}
const outbox = new WeakMap<object, Sent[]>();
const direct = new AsyncLocalStorage<boolean>();
export function createFakeChannel(options: FakeOptions): {
  ChannelClass: ChannelTypeClass;
  sent: readonly Sent[];
  composed: readonly Message[];
} {
  const sent: Sent[] = [];
  const composed: Message[] = [];
  class Fake {
    static readonly type = options.type;
    constructor(private readonly context: ChannelContext) {}
    async resolveUsers(ids: readonly string[]) {
      return new Map(ids.map((id) => [id, options.users?.[id] ?? []]));
    }
    resolveExternalRecipients = options.parseExternal
      ? (addresses: readonly string[]) => addresses.map(options.parseExternal!)
      : undefined;
    compose(content: NotificationContent, recipients: readonly object[]) {
      const message = { content, recipients };
      composed.push(message);
      return message;
    }
    validateMessage(input: unknown) {
      const m = input as Message;
      return {
        message: m.content ?? (input as object),
        recipients: m.recipients?.length ? m.recipients : [{}],
      };
    }
    async prepare({ message, recipient }: ChannelPreparationInput) {
      return { content: message, recipient };
    }
    async send(input: ChannelSendInput): Promise<ProviderSendResult> {
      const { content, recipient } = input.message as Sent;
      const row: Sent = {
        ...content,
        recipient,
        content,
        mode: direct.getStore() ? 'direct' : 'reliable',
        channel: this.context.channelName,
        channelType: options.type,
      };
      sent.push(row);
      outbox.get(this.context.container)?.push(row);
      return options.result ?? { status: 'accepted' };
    }
  }
  return { ChannelClass: Fake, sent, composed };
}
export class TestNotificationRuntime extends NotificationServiceFacade {
  readonly sent: readonly Sent[] = [];
  override sendDirect(
    input: NotificationDirectSendInput,
  ): Promise<NotificationDirectSendResult> {
    return direct.run(true, () => super.sendDirect(input));
  }
}
interface TestOptions {
  preset?: 'default';
  channels?: NotificationConfigInput['channels'];
  channelTypes?: readonly ChannelTypeClass[];
  userLocales?: Record<string, string>;
  defaultLocale?: string;
  users?: Record<string, { email?: string; locale?: string }>;
}
export function createTestNotificationRuntime(
  options: TestOptions = {},
): TestNotificationRuntime {
  const preset = options.preset === 'default';
  const users = Object.entries(options.users ?? {});
  const locales = new Map([
    ...users.flatMap(([id, u]) => (u.locale ? [[id, u.locale] as const] : [])),
    ...Object.entries(options.userLocales ?? {}),
  ]);
  const container = new ServiceContainer();
  const runtime = new TestNotificationRuntime({
    container,
    config: {
      channels:
        options.channels ??
        (preset
          ? { 'in-app': { type: 'in-app' }, email: { type: 'email' } }
          : {}),
    },
    executor: new InlineJobExecutor(),
    logger: createLogger({ level: 'silent' }),
    localeResolver: () => ({ resolve: async () => locales }),
    defaultLocale: () => options.defaultLocale ?? 'en-US',
  });
  runtime.useDeliveryStore(() => new MemoryNotificationDeliveryStore());
  runtime.usePreferenceStore(() => new MemoryNotificationPreferenceStore());
  runtime.useTemplateStore(() => new MemoryNotificationTemplateStore());
  if (preset) {
    runtime.channels.registerChannelType(
      createFakeChannel({
        type: 'in-app',
        users: Object.fromEntries(
          users.map(([userId]) => [userId, [{ userId }]]),
        ),
      }).ChannelClass,
    );
    runtime.channels.registerChannelType(
      createFakeChannel({
        type: 'email',
        users: Object.fromEntries(
          users.map(([id, u]) => [id, u.email ? [{ address: u.email }] : []]),
        ),
        parseExternal: (address) => ({ address }),
      }).ChannelClass,
    );
  }
  for (const channel of options.channelTypes ?? [])
    runtime.channels.registerChannelType(channel);
  outbox.set(container, runtime.sent as Sent[]);
  return runtime;
}

export { InlineJobExecutor };
