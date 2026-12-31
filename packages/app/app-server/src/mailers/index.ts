import {
  createMailTransport,
  type EmailChannelConfig,
  type EmailMessage,
  type MailResult,
  type MailSendOptions,
  type MailTransport,
} from '@nocobase/mailer';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceResolver,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { AppPluginApplication } from '../plugins/index.js';
import {
  validateResendProviderConfig,
  validateSmtpProviderConfig,
} from '@nocobase/mailer/config';
import {
  assertMailerReference,
  assertMailersConfig,
  type MailersConfig,
} from './config.js';

export * from './config.js';
export type {
  EmailMessage,
  MailResult,
  MailSendOptions,
} from '@nocobase/mailer';

/** What a business service needs: it sends, and its assembly owner closes. */
export interface MailSendView {
  send(message: EmailMessage, options?: MailSendOptions): Promise<MailResult>;
}

/** One exclusive sender. Its creator owns it and closes it after stopping its own work. */
export interface MailSender extends MailSendView {
  close(): Promise<void>;
}

const closedResult = (): MailResult => ({
  status: 'failed',
  disposition: 'never',
  error: { category: 'configuration', message: 'Mail sender is closed.' },
});

const initializationFailure = (): MailResult => ({
  status: 'failed',
  disposition: 'never',
  error: {
    category: 'configuration',
    message: 'Mail transport could not be initialized.',
  },
});

/** Allocate the transport on first send; close cancels supported network work, then waits for its original end. */
function createMailSender(config: EmailChannelConfig): MailSender {
  let transport: MailTransport | undefined;
  let closing: Promise<void> | undefined;
  const active = new Set<Promise<MailResult>>();
  return {
    send(message, options) {
      if (closing) return Promise.resolve(closedResult());
      try {
        transport ??= createMailTransport(config);
      } catch {
        // Initialization has not submitted anything; do not expose provider or configuration details.
        return Promise.resolve(initializationFailure());
      }
      let completion: Promise<MailResult>;
      try {
        completion = Promise.resolve(
          transport.send(message, {
            signal: options?.signal,
            idempotencyKey: options?.idempotencyKey,
            startBy: options?.startBy,
          }),
        );
      } catch (error) {
        completion = Promise.reject(asError(error));
      }
      active.add(completion);
      const cleanup = (): void => {
        active.delete(completion);
      };
      void completion.then(cleanup, cleanup);
      return completion;
    },
    close() {
      closing ??= settleShutdown(
        [
          () => transport?.close(),
          async () => {
            const results = await Promise.allSettled([...active]);
            const failures: unknown[] = [];
            for (const result of results)
              if (result.status === 'rejected') failures.push(result.reason);
            if (failures.length)
              throw new AggregateError(
                failures,
                'Mail submissions failed during shutdown.',
              );
          },
        ],
        'Mail sender shutdown failed.',
      );
      return closing;
    },
  };
}

function settleShutdown(
  operations: readonly (() => void | Promise<void>)[],
  message: string,
): Promise<void> {
  const started = operations.map((operation) => {
    try {
      return Promise.resolve(operation());
    } catch (error) {
      return Promise.reject(asError(error));
    }
  });
  return Promise.allSettled(started).then((results) => {
    const failures: unknown[] = [];
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (failures.length) throw new AggregateError(failures, message);
  });
}

function asError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('Mail shutdown operation failed.', { cause: value });
}

/**
 * A sender that follows its mailer's configuration: each send uses the settings `resolve` gives then. When they change,
 * the next send opens a new transport, and the previous one closes once the sends already running on it finish. A
 * mailer that is missing or disabled by then fails the send as a configuration error.
 */
function createLiveMailSender(
  resolve: () => EmailChannelConfig | undefined,
): MailSender {
  let current:
    { readonly key: string; readonly sender: MailSender } | undefined;
  let closing: Promise<void> | undefined;
  const running = new Map<MailSender, Set<Promise<MailResult>>>();
  const retire = (sender: MailSender): Promise<void> =>
    Promise.allSettled([...(running.get(sender) ?? [])]).then(() => {
      running.delete(sender);
      return sender.close();
    });
  const retired = new Set<Promise<void>>();
  return {
    send(message, options) {
      if (closing) return Promise.resolve(closedResult());
      const config = resolve();
      if (!config) return Promise.resolve(missingMailer());
      const key = JSON.stringify(config);
      if (current?.key !== key) {
        const previous = current?.sender;
        current = { key, sender: createMailSender(structuredClone(config)) };
        if (previous) {
          const done = retire(previous).catch(() => undefined);
          retired.add(done);
          void done.then(() => retired.delete(done));
        }
      }
      const { sender } = current;
      const completion = sender.send(message, options);
      let set = running.get(sender);
      if (!set) {
        set = new Set();
        running.set(sender, set);
      }
      const active = set;
      active.add(completion);
      const cleanup = (): void => {
        active.delete(completion);
      };
      void completion.then(cleanup, cleanup);
      return completion;
    },
    close() {
      closing ??= settleShutdown(
        [
          () => current?.sender.close(),
          async () => {
            await Promise.allSettled([...retired]);
          },
        ],
        'Mail sender shutdown failed.',
      );
      return closing;
    },
  };
}

const missingMailer = (): MailResult => ({
  status: 'failed',
  disposition: 'never',
  error: {
    category: 'configuration',
    message: 'The mailer is missing or disabled.',
  },
});

/**
 * The only place senders are created, from `mailers` as the configuration has it when each send happens, so a mailer
 * added or changed at runtime is used without a restart. The factory keeps no senders: every `create` returns a new
 * exclusive instance owned by the caller.
 */
export class MailSenderFactory {
  readonly #read: () => MailersConfig;

  /** `config` is a fixed configuration, or a function that reads the current one on each use. */
  public constructor(
    config: MailersConfig | (() => MailersConfig | undefined) = {},
  ) {
    if (typeof config === 'function') {
      this.#read = () => config() ?? {};
      return;
    }
    assertMailersConfig(config);
    const snapshot = structuredClone(config);
    this.#read = () => snapshot;
  }

  public get defaultMailer(): string | undefined {
    return this.#read().default;
  }

  /** The provider of a configured, enabled mailer; the default when no name is given. */
  public provider(
    name: string | undefined = this.defaultMailer,
  ): EmailChannelConfig['provider'] | undefined {
    const config = this.#read();
    const selected =
      name && Object.hasOwn(config, name) ? config[name] : undefined;
    return selected &&
      typeof selected === 'object' &&
      selected.enabled !== false
      ? selected.provider
      : undefined;
  }

  public assertReference(name: unknown, path: string): void {
    assertMailerReference(this.#read(), name, path);
  }

  /**
   * A sender for a named mailer, or for `mailers.default` without a name. A missing or disabled reference throws now;
   * afterwards each send follows the mailer's current settings, and without a name the current default.
   */
  public create(name?: string, path: string = 'mailers.default'): MailSender {
    const config = this.#read();
    assertMailerReference(config, name ?? config.default, path);
    return createLiveMailSender(() => {
      const current = this.#read();
      const selected = name ?? current.default;
      try {
        assertMailerReference(current, selected, path);
      } catch {
        return undefined;
      }
      return current[selected!] as EmailChannelConfig;
    });
  }

  /**
   * A sender for a legacy inline configuration recognized by its owning module. Validation matches the transport's
   * own, so configurations that worked before keep working; it runs now rather than at the first send.
   */
  public createFromConfig(config: EmailChannelConfig): MailSender {
    const snapshot = structuredClone(config);
    if (snapshot.provider === 'smtp') validateSmtpProviderConfig(snapshot);
    else validateResendProviderConfig(snapshot);
    return createMailSender(snapshot);
  }
}

export const mailSenderFactoryToken: ServiceToken<MailSenderFactory> =
  createServiceToken<MailSenderFactory>('@nocobase/app-server/mailers');

/**
 * The application's factory, or one built from `config` for hosts composed without it. Use only at an assembly
 * boundary (a Provider or a channel constructor); business services receive a sender.
 */
export function resolveMailSenderFactory(
  container?: Pick<ServiceResolver, 'has' | 'resolve'>,
  config?: MailersConfig,
): MailSenderFactory {
  return container?.has(mailSenderFactoryToken)
    ? container.resolve(mailSenderFactoryToken)
    : new MailSenderFactory(config);
}

/** Registers the factory, which reads `mailers` on each use: a saved mailer applies without a restart. */
export class MailSenderFactoryProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-server/mailers';
  public override register(): void {
    this.app.container.singleton(
      mailSenderFactoryToken,
      () =>
        new MailSenderFactory(() =>
          this.app.config.get<MailersConfig>('mailers'),
        ),
    );
  }
}
