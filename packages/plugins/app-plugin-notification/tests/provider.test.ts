import { AppConfig, defineAppConfig } from '@nocobase/app-server/config';
import {
  NotificationKindNotFoundError,
  NotificationError,
  notificationServiceToken as coreService,
  notificationLocaleResolverToken,
  NotificationTemplateInvalidError,
} from '@nocobase/notification';
import {
  createFakeChannel,
  createTestNotificationRuntime,
  MemoryNotificationDeliveryStore,
  MemoryNotificationTemplateStore,
  MemoryNotificationPreferenceStore,
} from '@nocobase/notification/testing';
import { notificationUserLocalesToken } from '../server/tokens.js';
import {
  authorizationToken,
  type Authorization,
} from '@nocobase/app-plugin-authorization';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken, type DatabaseManager } from '@nocobase/db';
import type { JobExecutorService } from '@nocobase/jobs';
import { createLogger, type Logging } from '@nocobase/logging';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it, vi } from 'vitest';

import type {
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendResult,
} from '@nocobase/notification';
import { NotificationProvider } from '../server/providers/notification.js';
import { notificationRuntimeToken } from '../server/runtime.js';
import {
  notificationExtensionRegistryToken,
  notificationServiceToken,
} from '../server/tokens.js';
import { notificationTemplateRegistryToken } from '../server/templates.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';

describe('@nocobase/app-plugin-notification provider', () => {
  it('allows extension registration before the configuration store attaches', async () => {
    const container = createContainer(true);
    const config = new AppConfig();
    await config.loadAll();
    const warn = vi.fn();
    config.setLogger({ debug: vi.fn(), warn });
    const section = defineAppConfig({
      defaults: { channels: {}, jobs: 'memory' },
      writable: true,
    });
    config.defineSections(new Map([['notification', section.rules!]]));
    config.mergeDefaults({
      config: { store: { type: 'database' } },
      notification: { channels: {}, jobs: 'memory' },
      jobs: { backends: { memory: {}, deliveries: {} } },
    });
    const provider = new NotificationProvider({ container, config });
    provider.register();
    container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(createFakeChannel({ type: 'push' }).ChannelClass);
    await config.attachStore({
      name: 'memory',
      shared: false,
      read: async () => ({
        revision: '1',
        entries: { 'notification.jobs': 'deliveries' },
      }),
      write: vi.fn(),
    });
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('CONFIG_READ_BEFORE_STORE'),
    );
    expect(container.resolveIfCreated(coreService)).toBeUndefined();
    expect(
      container.resolve(coreService).channels.channelType('push'),
    ).toBeDefined();
    expect(
      container.resolve(jobExecutorServiceToken).getJobExecutor,
    ).toHaveBeenCalledWith(provider.name, 'deliveries');
  });

  it('preserves the missing kind error only for legacy notify', async () => {
    const container = createContainer(true);
    new NotificationProvider({
      container,
      config: configSections({}),
    }).register();
    const request = container
      .resolve(notificationServiceToken)
      .notify('missing', { to: ['alice'] });
    await expect(request).rejects.toBeInstanceOf(NotificationKindNotFoundError);
    await expect(request).rejects.toMatchObject({
      code: 'NOTIFICATION_KIND_NOT_FOUND',
      kind: 'missing',
    });
    const send = () =>
      container
        .resolve(coreService)
        .send({ to: { users: ['alice'] }, template: 'missing' });
    expect(send).toThrow(NotificationError);
    expect(send).toThrow(
      expect.objectContaining({ code: 'NOTIFICATION_TEMPLATE_NOT_FOUND' }),
    );
  });
  it('registers, activates, and closes the core manager', async () => {
    const container = createContainer(true);
    const provider = new NotificationProvider({
      config: {
        get: () => ({
          channels: { email: { type: 'fake', enabled: true } },
        }),
      },
      container,
    });

    provider.register();
    expect(container.has(notificationServiceToken)).toBe(true);
    expect(container.has(notificationExtensionRegistryToken)).toBe(true);
    const registry = container.resolve(notificationExtensionRegistryToken);
    class FakeChannel implements ChannelInstance {
      static readonly type = 'fake';
      validateMessage(message: unknown) {
        return { message: message as object, recipients: [{}] };
      }
      async prepare({ message }: ChannelPreparationInput): Promise<object> {
        return message;
      }
      async send(): Promise<ChannelSendResult> {
        return { status: 'accepted' };
      }
    }
    registry.registerChannelType(FakeChannel);
    const notification = container.resolve(notificationRuntimeToken);
    expect(container.resolve(notificationServiceToken)).not.toBe(notification);
    const activate = vi.spyOn(notification, 'activate');
    const start = vi.spyOn(notification, 'start');
    const close = vi.spyOn(notification, 'close');
    const jobs = container.resolve(jobExecutorServiceToken);
    const executor = vi.mocked(jobs.getJobExecutor).mock.results[0]
      ?.value as InlineJobExecutor;
    const registerJob = vi.spyOn(executor, 'registerJob');
    const setup = vi.spyOn(executor, 'setup');
    const executorShutdown = vi.spyOn(executor, 'shutdown');

    await provider.boot();
    await provider.start();
    await provider.shutdown();

    expect(activate).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
    expect(jobs.getJobExecutor).toHaveBeenCalledWith(
      '@nocobase/app-plugin-notification',
      undefined,
    );
    expect(registerJob).toHaveBeenCalledOnce();
    expect(setup).toHaveBeenCalledOnce();
    expect(registerJob.mock.invocationCallOrder[0]).toBeLessThan(
      setup.mock.invocationCallOrder[0]!,
    );
    expect(close).toHaveBeenCalledOnce();
    expect(executorShutdown).toHaveBeenCalledOnce();
    const authorization = container.resolve(authorizationToken);
    expect(authorization.resourceTypes.add).not.toHaveBeenCalled();
  });

  it('runs Deliveries on the jobs configuration notification.jobs names', () => {
    const container = createContainer(true);
    const provider = new NotificationProvider({
      config: configSections({
        notification: { channels: {}, jobs: 'deliveries' },
        jobs: {
          default: 'memory',
          backends: { deliveries: { adapter: 'memory' } },
        },
      }),
      container,
    });

    provider.register();
    container.resolve(notificationRuntimeToken);

    expect(
      container.resolve(jobExecutorServiceToken).getJobExecutor,
    ).toHaveBeenCalledWith('@nocobase/app-plugin-notification', 'deliveries');
  });

  it.each(['typo', 'default'])(
    'refuses to register when notification.jobs names "%s"',
    (name) => {
      const container = createContainer(true);
      const provider = new NotificationProvider({
        config: configSections({
          notification: { channels: {}, jobs: name },
          jobs: {
            default: 'memory',
            backends: { memory: { adapter: 'memory' } },
          },
        }),
        container,
      });

      expect(() => provider.register()).toThrow(
        `notification.jobs names "${name}", which is not a jobs configuration.`,
      );
    },
  );

  it.each([
    ['without a notification section', {}],
    [
      'with a disabled channel that names no type',
      { notification: { channels: { sms: { enabled: false } } } },
    ],
  ])('starts %s and lists kinds', async (_case, sections) => {
    const container = createContainer(true);
    const provider = new NotificationProvider({
      config: configSections(sections),
      container,
    });

    provider.register();
    container.resolve(notificationTemplateRegistryToken).register({
      id: 'example.assigned',
      contributor: '@example/tasks',
      category: 'Tasks',
      name: 'Task assigned',
      trigger: 'A task is assigned',
      recipients: 'The assignee',
      businessRule: 'Every assignment',
      locales: ['en-US'],
      languagePolicy: 'The application language',
      variables: [],
      channels: { 'in-app': 'required', sms: 'on' },
      content: () => ({ title: 'Assigned', body: 'A task is yours.' }),
      sample: {},
    });
    await provider.start();

    expect(
      container.resolve(notificationTemplateRegistryToken).list()[0]?.channels,
    ).toEqual([]);
    await provider.shutdown();
  });

  it('fails fast when the required database dependency is missing', () => {
    const container = createContainer(false);
    const provider = new NotificationProvider({
      config: { get: () => ({ channels: {} }) },
      container,
    });

    expect(() => provider.register()).toThrow(
      'Notification core requires the database manager dependency.',
    );
  });
});

function configSections(sections: Readonly<Record<string, unknown>>): {
  get<T>(key: string): T | undefined;
} {
  return { get: <T>(key: string) => sections[key] as T | undefined };
}

function createContainer(withDatabase: boolean): ServiceContainer {
  const container = new ServiceContainer();
  if (withDatabase) {
    container.instance(databaseManagerToken, {} as DatabaseManager);
  }
  container.instance(loggingToken, {
    getLogger: () => createLogger({ level: 'silent' }),
  } as Logging);
  container.instance(jobExecutorServiceToken, {
    getJobExecutor: vi.fn(() => new InlineJobExecutor()),
    getScheduleExecutor: vi.fn(() => ({
      addJob: vi.fn(),
      setup: vi.fn(),
      shutdown: vi.fn(),
    })),
  } as unknown as JobExecutorService);
  container.instance(authorizationToken, {
    resourceTypes: { add: vi.fn() },
  } as unknown as Authorization);
  return container;
}

it('shares legacy registrations, deliveries and locale resolution with the core service', async () => {
  const container = createContainer(true);
  const warn = vi.fn();
  const logger = createLogger({ level: 'silent' });
  vi.spyOn(logger, 'child').mockReturnValue(logger);
  vi.spyOn(logger, 'warn').mockImplementation(warn);
  vi.spyOn(container.resolve(loggingToken), 'getLogger').mockReturnValue(
    logger,
  );
  const provider = new NotificationProvider({
    container,
    config: configSections({
      notification: {
        channels: { one: { type: 'email' }, two: { type: 'email' } },
      },
    }),
  });
  provider.register();
  const old = container.resolve(notificationServiceToken);
  const service = container.resolve(coreService);
  const response: {
    result: import('@nocobase/notification').ProviderSendResult;
  } = {
    result: {
      status: 'failed',
      disposition: 'never',
      error: { message: 'rejected', category: 'provider' },
    },
  };
  const channel = createFakeChannel({
    get result() {
      return response.result;
    },
    type: 'email',
    users: { alice: [{ address: 'alice@example.test' }] },
  });
  container
    .resolve(notificationExtensionRegistryToken)
    .registerChannelType(channel.ChannelClass);
  const registry = container.resolve(notificationTemplateRegistryToken);
  const definition = {
    id: 'task.created',
    name: 'Task',
    trigger: 'Created',
    recipients: 'Owner',
    businessRule: 'Once',
    category: 'Task',
    contributor: 'tasks',
    languagePolicy: 'User',
    locales: ['en-US', 'zh-CN'],
    variables: [],
    channels: { email: 'on' } as const,
    defaults: (locale: string) => ({ title: locale, body: 'Hello' }),
    sample: {},
  };
  expect(() =>
    registry.register({
      ...definition,
      applicationTemplate: {} as never,
      store: new MemoryNotificationTemplateStore(),
    }),
  ).toThrow(NotificationTemplateInvalidError);
  registry.register(definition);
  expect(service.templates.list()[0].id).toBe(definition.id);
  service.useDeliveryStore(new MemoryNotificationDeliveryStore());
  service.usePreferenceStore(new MemoryNotificationPreferenceStore());
  service.useTemplateStore(new MemoryNotificationTemplateStore());
  container.instance(notificationUserLocalesToken, {
    resolve: async () => new Map([['alice', 'zh-CN']]),
  });
  try {
    await provider.start();
    const sent = await old.notify(definition.id, { to: ['alice'] });
    expect(
      (await service.getNotification(sent.send!.notificationId))?.deliveries,
    ).toHaveLength(1);
    expect(channel.sent[0].content.title).toBe('zh-CN');
    response.result = { status: 'accepted' };
    const delivery = sent.send!.deliveries[0];
    expect(delivery.status).toBe('failed');
    await service.retryDelivery({
      deliveryId: delivery.id,
      reason: 'Provider recovered',
    });
    expect(
      (await service.getNotification(sent.send!.notificationId))?.deliveries[0]
        .status,
    ).toBe('accepted');
    container.instance(notificationLocaleResolverToken, {
      resolve: async () => new Map([['alice', 'en-US']]),
    });
    for (let i = 0; i < 2; i++)
      await service.send({ to: { users: ['alice'] }, template: definition.id });
    expect(channel.sent[2].content.title).toBe('en-US');
    expect(warn).toHaveBeenCalledOnce();
    const message = { title: 'native', body: 'Hello' };
    const batch = await old.send({
      messages: { one: message, two: message },
      idempotencyKey: 'legacy-batch',
    });
    expect(
      (await service.logs.getDispatch(batch.notificationId))?.deliveries,
    ).toHaveLength(2);
    expect(await old.sendTransient({ channel: 'one', message })).toEqual([
      { status: 'accepted' },
    ]);
    expect((await service.logs.listDeliveries({})).items).toHaveLength(5);
  } finally {
    await provider.shutdown();
  }
});
it('resolves an injected core service lazily from the old token', async () => {
  const container = createContainer(true);
  const service = createTestNotificationRuntime({ preset: 'default' });
  container.instance(coreService, service);
  const provider = new NotificationProvider({
    container,
    config: configSections({}),
  });
  provider.register();
  try {
    container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(
        createFakeChannel({ type: 'injected' }).ChannelClass,
      );
    expect(service.channels.channelType('injected')).toBeDefined();
    const result = await container
      .resolve(notificationServiceToken)
      .sendTransient({ channel: 'email', message: { title: 'Test' } });
    expect(result).toEqual([{ status: 'accepted' }]);
    expect(service.sent).toHaveLength(1);
    expect(
      container.resolveIfCreated(notificationRuntimeToken),
    ).toBeUndefined();
  } finally {
    await service.close();
  }
});

it('uses one stable jobs schedule across nodes and reads retention on each firing', async () => {
  type Fire = (context: { signal: AbortSignal }) => Promise<void>;
  const jobs = new Map<string, Fire>();
  const logs = { retentionDays: 90, pruneBatchSize: 5 };
  const providers = [1, 2].map(() => {
    const container = createContainer(true);
    const service = container.resolve(jobExecutorServiceToken);
    vi.mocked(service.getScheduleExecutor).mockImplementation(
      (scope) =>
        ({
          addJob: async ({
            name,
            execute,
          }: {
            name: string;
            execute: Fire;
          }) => {
            jobs.set(scope + '/' + name, execute);
          },
          setup: vi.fn(),
          shutdown: vi.fn(),
        }) as unknown as import('@nocobase/jobs').ScheduleExecutor,
    );
    const provider = new NotificationProvider({
      container,
      config: configSections({ notification: { channels: {}, logs } }),
    });
    provider.register();
    const prune = vi
      .spyOn(container.resolve(coreService).logs, 'prune')
      .mockResolvedValue({ deletedDispatches: 0, deletedDeliveries: 0 });
    return { provider, prune };
  });
  try {
    for (const { provider } of providers) await provider.start();
    expect(jobs.size).toBe(1);
    const [fire] = jobs.values();
    const controller = new AbortController();
    for (const { prune } of providers) {
      prune.mockImplementationOnce(async () => {
        controller.abort();
        return { deletedDispatches: 5, deletedDeliveries: 5 };
      });
    }
    await fire({ signal: controller.signal });
    expect(controller.signal.aborted).toBe(true);
    logs.pruneBatchSize = 501;
    await fire({ signal: new AbortController().signal });
    logs.pruneBatchSize = 5;
    logs.retentionDays = 0;
    await fire({ signal: new AbortController().signal });
    const calls = providers.flatMap(({ prune }) => prune.mock.calls);
    expect(calls).toEqual([
      [{ before: expect.any(String), batchSize: 5 }],
      [{ before: expect.any(String), batchSize: 100 }],
    ]);
  } finally {
    for (const { provider } of providers) await provider.shutdown();
  }
});
