import authentication, {
  defineAuthConfig,
} from '@nocobase/app-plugin-authentication/server';
import authorization from '@nocobase/app-plugin-authorization/server';
import {
  AppConfig,
  configStoreRegistryToken,
  defaultAppConfigs,
  defineAppConfig,
  type AppIdentityConfig,
} from '@nocobase/app-server/config';
import { defineAppDatabaseConfig } from '@nocobase/app-server/database';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import {
  defineAppRuntime,
  type AppRuntimeDefinition,
} from '@nocobase/app-server/runtime';
import { auditServiceToken, type AuditEvent } from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

import notification from '../../../../server/index.js';
import type {
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendInput,
  NotificationContent,
} from '@nocobase/notification';
import { notificationTemplateRegistryToken } from '../../../../server/templates.js';
import { notificationExtensionRegistryToken } from '../../../../server/tokens.js';
import type { NotificationConfigInput } from '@nocobase/notification';

/** The audit events the application recorded, for assertions. */
export const fixtureAudit: AuditEvent[] = [];

/** A kind whose text the application edits; its save ignores who saved, as owners written before it was passed do. */
export const fixtureTemplate: {
  revision: number;
  overrides: { title?: string; body?: string };
} = { revision: 0, overrides: {} };

/** What the fixture channel sent and the token of the channel instance that sent it, for assertions. */
export const fixtureSent: {
  recipient: object;
  title: string;
  token?: string;
}[] = [];

interface FixtureMessage {
  readonly to: readonly { readonly userId: string }[];
  readonly title: string;
}

/** Reaches every user by id; a title starting with `fail` fails, so the delivery log has a failure to retry. */
class FixtureUserChannel implements ChannelInstance<FixtureMessage> {
  static readonly type = 'fixture-user';
  static readonly contributor = '@nocobase/fixture-channel';
  static readonly fields = [
    { key: 'token', label: 'Token', input: 'secret' as const, required: true },
  ];
  constructor(
    _context: unknown,
    private readonly config: { readonly token?: string },
  ) {}
  static summarize(config: { readonly token?: string }) {
    return [
      {
        // A translation key of a namespace with server locales, resolved in the request's language.
        label: {
          ns: '@nocobase/app-plugin-notification',
          key: 'test.title',
          defaultValue: 'Token',
        },
        value: config.token ? '••••' : 'not set',
        status: config.token ? ('set' as const) : ('unset' as const),
      },
    ];
  }
  diagnose() {
    return [{ message: 'Rotate the fixture token yearly.' }];
  }
  validateMessage(value: unknown) {
    const message = value as FixtureMessage;
    return { message, recipients: message.to };
  }
  async prepare({ recipient, message }: ChannelPreparationInput) {
    return { ...(message as object), recipient };
  }
  async send({ message }: ChannelSendInput) {
    const { recipient, title } = message as {
      recipient: object;
      title: string;
    };
    if (title.startsWith('fail'))
      return {
        status: 'failed' as const,
        error: { code: 'FIXTURE_FAILED', message: 'Fixture failure.' },
        disposition: 'never' as const,
      };
    fixtureSent.push({ recipient, title, token: this.config.token });
    return { status: 'accepted' as const };
  }
  async resolveUsers(userIds: readonly string[]) {
    return new Map(userIds.map((userId) => [userId, [{ userId }]]));
  }
  compose(
    content: NotificationContent,
    recipients: readonly { readonly userId: string }[],
  ): FixtureMessage {
    return { to: recipients, title: content.title };
  }
}

class FixtureChannelProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'notification-fixture-channel';
  public override register(): void {
    // A configuration store in memory, which a test selects with `config.store.type: memory`.
    let snapshot = { revision: '0', entries: {} as Record<string, unknown> };
    this.app.container
      .resolve(configStoreRegistryToken)
      .register('memory', () => ({
        name: 'memory',
        shared: false,
        read: async () => snapshot,
        write: async (changes) => {
          const entries = { ...snapshot.entries };
          for (const change of changes)
            if (change.op === 'set') entries[change.path] = change.value;
            else delete entries[change.path];
          snapshot = {
            revision: String(Number(snapshot.revision) + 1),
            entries,
          };
          return snapshot;
        },
      }));
    this.app.container.resolve(auditServiceToken).registerDriver({
      name: 'memory',
      createTransport: () => ({
        write(event) {
          fixtureAudit.push(event);
        },
      }),
    });
  }

  public override boot(): void {
    this.app.container
      .resolve(notificationExtensionRegistryToken)
      .registerChannelType(FixtureUserChannel as never);
    this.app.container.resolve(notificationTemplateRegistryToken).register({
      id: 'fixture.editable',
      contributor: '@nocobase/fixture-channel',
      category: 'Tasks',
      name: 'Task reminder',
      trigger: 'A task is due',
      recipients: 'The assignee',
      businessRule: 'Every reminder',
      locales: ['en-US'],
      languagePolicy: 'English',
      variables: [],
      // A template its owner sends itself: no personal preference, so the other tests' kinds stay alone.
      channels: () => [],
      render: () => ({ title: 'Reminder', body: 'Body' }),
      content: () => ({ title: 'Reminder', body: 'Body' }),
      applicationTemplate: {
        read: async () => ({
          revision: fixtureTemplate.revision,
          defaults: { title: 'Reminder', body: 'Body' },
          overrides: fixtureTemplate.overrides,
        }),
        save: async (_locale, overrides, revision) => {
          if (revision !== fixtureTemplate.revision) return 'conflict';
          fixtureTemplate.overrides = overrides;
          fixtureTemplate.revision += 1;
          return 'saved';
        },
        sample: (_locale, source) => source,
      },
    });
    this.app.container.resolve(notificationTemplateRegistryToken).register({
      id: 'fixture.assigned',
      contributor: '@nocobase/fixture-channel',
      category: 'Tasks',
      name: 'Task assigned',
      trigger: 'A task is assigned',
      recipients: 'The assignee',
      businessRule: 'Every assignment',
      locales: ['en-US'],
      languagePolicy: 'English',
      variables: [{ name: 'title', description: 'Task title' }],
      channels: { 'fixture-user': 'on' },
      content: ({ data }) => ({ title: String(data.title), body: 'Body' }),
      sample: { title: 'Sample task' },
    });
  }
}

const runtime: AppRuntimeDefinition = defineAppRuntime({
  createAppConfig(context) {
    const config = new AppConfig();
    const configPath =
      context.configPath ?? context.environment.APP_CONFIG_FILE;
    if (configPath) config.loadFile(context.paths.root(configPath));
    return config;
  },
  defaultConfigs: defaultAppConfigs({
    app: defineAppConfig<AppIdentityConfig>({
      defaults: {
        name: 'main',
        publicBasePath: '/main',
        internalBasePath: '',
        publicApiUrl: '/main/api',
        publicOrigin: 'http://localhost',
      },
    }),
    auth: defineAuthConfig({
      defaults: {
        secret: 'notification-test-secret-at-least-32-characters',
        trustedOrigins: ['http://localhost'],
        emailAndPassword: { enabled: true, autoSignIn: false },
      },
    }),
    logging: defineAppConfig({
      defaults: {
        level: 'error',
        file: { enabled: false },
        console: { enabled: false },
      },
    }),
    caching: defineAppConfig({
      defaults: {
        default: 'memory',
        providers: { memory: { driver: 'memory' } },
      },
    }),
    snowflake: defineAppConfig({ defaults: { workerId: 1 } }),
    audit: defineAppConfig({
      // Body capture on for every route, so a route that must not keep bodies shows that it opts out.
      defaults: {
        enabled: true,
        captureBody: true,
        transports: { capture: { driver: 'memory' } },
      },
    }),
    notification: defineAppConfig<NotificationConfigInput>({
      defaults: {
        channels: { fixture: { type: 'fixture-user', token: 'secret-token' } },
      },
      // As `defineMailChannelsConfig` declares them: channels, retries and rate limits are saved on the page and read on
      // use.
      variants: {
        'channels.*': {
          by: 'type',
          fields: { 'fixture-user': ['enabled', 'token'] },
        },
      },
      dynamicEntries: { 'channels.*': { keyPattern: '^[a-z]+$' } },
      writable: [
        'channels.*.type',
        'channels.*.enabled',
        'channels.*.token',
        'logs.retentionDays',
        'logs.pruneBatchSize',
        'retry.maxAttempts',
        'retry.intervalMs',
        'rateLimits.channelTest.max',
        'rateLimits.channelTest.windowMs',
      ],
      secret: ['channels.*.token'],
      apply: {
        '*': 'restart',
        'channels.**': 'live',
        'logs.**': 'live',
        'retry.**': 'live',
        'rateLimits.**': 'live',
      },
      liveMode: 'read-on-use',
    }),
    database: defineAppDatabaseConfig(() => ({
      default: 'main',
      connections: {},
    })),
    secrets: defineAppConfig({
      defaults: { keys: [{ version: 1, key: 'a'.repeat(64) }] },
    }),
  }),
  plugins: defineServerPlugins([authentication, authorization, notification]),
  serviceProviders: [FixtureChannelProvider],
  routes: [],
});

export default runtime;
