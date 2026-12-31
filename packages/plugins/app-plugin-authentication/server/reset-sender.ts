import type {
  MailResult,
  MailSender,
  MailSenderFactory,
} from '@nocobase/app-server/mailers';
import { resolveChannelType } from '@nocobase/app-server/config';
import {
  isMailChannelConfig,
  type EmailChannelConfig,
} from '@nocobase/mailer/config';
import { assertAuthEmailConfig, type AuthEmailConfig } from './email-config.js';
import type { PasswordResetConfig } from './password-reset.js';

export interface PasswordResetSenderSelection {
  readonly sender?: MailSender;
  /** Selected through a deprecated notification channel, which the policy announces once. */
  readonly legacy: boolean;
}

/**
 * Pick and create the built-in reset sender at an assembly boundary. Precedence: `auth.passwordReset.mailer`, explicit `passwordReset.emailChannel`,
 * inline `auth.email`, `mailers.default`, then the implicit `system-email` channel. A custom
 * `sendResetPassword` still wins inside the policy; an invalid explicit reference throws even then. Creation is lazy
 * and allocates no transport until the first send. The caller owns and closes the returned sender.
 */
export function createPasswordResetSender(
  factory: MailSenderFactory,
  options: {
    readonly email?: AuthEmailConfig;
    readonly passwordReset?: PasswordResetConfig;
    readonly legacyChannels?: Readonly<Record<string, unknown>>;
  },
): PasswordResetSenderSelection {
  const { email, passwordReset, legacyChannels } = options;
  if (
    passwordReset?.mailer !== undefined &&
    passwordReset.emailChannel !== undefined
  )
    throw new Error(
      'auth.passwordReset.mailer and emailChannel are mutually exclusive.',
    );
  assertAuthEmailConfig(email);
  if (passwordReset?.mailer !== undefined)
    return {
      sender: factory.create(passwordReset.mailer, 'auth.passwordReset.mailer'),
      legacy: false,
    };
  if (passwordReset?.emailChannel !== undefined)
    return {
      sender: legacySender(
        factory,
        legacyChannels?.[passwordReset.emailChannel],
      ),
      legacy: true,
    };
  if (email)
    return {
      sender: factory.createFromConfig(email),
      legacy: false,
    };
  if (factory.defaultMailer) return { sender: factory.create(), legacy: false };
  return {
    sender: legacySender(factory, legacyChannels?.['system-email']),
    legacy: true,
  };
}

/** Preserve legacy channel aliases, validation and enablement. */
function legacyEmailConfig(channel: object): EmailChannelConfig | undefined {
  try {
    const type: unknown = Reflect.get(channel, 'type');
    const provider: unknown = Reflect.get(channel, 'provider');
    const { type: _type, ...inline } = channel as Record<string, unknown>;
    const normalized = {
      ...inline,
      provider: resolveChannelType({ type, provider }),
    };
    return isMailChannelConfig(normalized) && normalized.enabled !== false
      ? normalized
      : undefined;
  } catch {
    return undefined;
  }
}

function legacySender(
  factory: MailSenderFactory,
  channel: unknown,
): MailSender | undefined {
  if (!channel || typeof channel !== 'object') return undefined;
  const enabled: unknown = Reflect.get(channel, 'enabled');
  if (
    enabled === false ||
    (enabled !== undefined && typeof enabled !== 'boolean')
  )
    return undefined;
  let type: string;
  try {
    type = resolveChannelType({
      type: Reflect.get(channel, 'type') as unknown,
      provider: Reflect.get(channel, 'provider') as unknown,
    });
  } catch {
    return undefined;
  }
  if (type === 'email') {
    if (
      Object.keys(channel).some(
        (key) => !['type', 'provider', 'enabled', 'mailer'].includes(key),
      )
    )
      throw new Error(
        'auth.passwordReset.emailChannel: Reference channel cannot include inline fields.',
      );
    const name: unknown = Reflect.get(channel, 'mailer');
    factory.assertReference(
      name ?? factory.defaultMailer,
      'auth.passwordReset.emailChannel',
    );
    return factory.create(name as string | undefined);
  }
  const config = legacyEmailConfig(channel);
  return config ? factory.createFromConfig(config) : undefined;
}

/** What the reset sender is selected from: the `auth` settings it reads and the legacy notification channels. */
export interface ResetSenderSources {
  readonly email?: AuthEmailConfig;
  readonly passwordReset?: PasswordResetConfig;
  readonly legacyChannels?: Readonly<Record<string, unknown>>;
}

/**
 * The application's built-in email sender, for password reset and email verification, selected again from the
 * configuration as it is at each send. Adding the first mailer, changing the default or choosing another one on a
 * settings page is used by the next email without a restart; emails already being sent finish on the sender they
 * started with, which then closes.
 */
export interface LiveResetSender extends MailSender {
  /** Selects again when the sources changed; tells whether a sender is selected and whether it is a legacy channel. */
  refresh(): { readonly available: boolean; readonly legacy: boolean };
}

const noSender = (): MailResult => ({
  status: 'failed',
  disposition: 'never',
  error: {
    category: 'configuration',
    message: 'No mail sender is configured.',
  },
});

/**
 * Creates the live sender. The first selection happens now, so an invalid explicit reference fails startup as it
 * always did; a later invalid selection only leaves no sender until the configuration is fixed.
 */
export function createLiveResetSender(
  factory: MailSenderFactory,
  read: () => ResetSenderSources,
): LiveResetSender {
  let current:
    | {
        readonly key: string;
        readonly selection: PasswordResetSenderSelection;
      }
    | undefined;
  let closing: Promise<void> | undefined;
  const running = new Map<MailSender, Set<Promise<MailResult>>>();
  const retired = new Set<Promise<void>>();
  const retire = (sender: MailSender): void => {
    const done = Promise.allSettled([...(running.get(sender) ?? [])])
      .then(() => {
        running.delete(sender);
        return sender.close();
      })
      .catch(() => undefined);
    retired.add(done);
    void done.then(() => retired.delete(done));
  };
  const select = (initial: boolean): PasswordResetSenderSelection => {
    const sources = read();
    const key = selectionKey(factory, sources);
    if (current?.key === key) return current.selection;
    let selection: PasswordResetSenderSelection;
    try {
      selection = createPasswordResetSender(factory, sources);
    } catch (error) {
      if (initial) throw error;
      selection = { legacy: false };
    }
    const previous = current?.selection.sender;
    current = { key, selection };
    if (previous) retire(previous);
    return selection;
  };
  select(true);
  return {
    refresh() {
      const selection = closing ? { legacy: false } : select(false);
      return {
        available: selection.sender !== undefined,
        legacy: selection.legacy,
      };
    },
    send(message, options) {
      if (closing) return Promise.resolve(noSender());
      const { sender } = select(false);
      if (!sender) return Promise.resolve(noSender());
      const completion = sender.send(message, options);
      let active = running.get(sender);
      if (!active) {
        active = new Set();
        running.set(sender, active);
      }
      const set = active;
      set.add(completion);
      const cleanup = (): void => {
        set.delete(completion);
      };
      void completion.then(cleanup, cleanup);
      return completion;
    },
    close() {
      closing ??= Promise.allSettled([
        Promise.resolve(current?.selection.sender?.close()),
        ...retired,
      ]).then((results) => {
        const failures = results.flatMap((result) =>
          result.status === 'rejected' ? [result.reason as unknown] : [],
        );
        if (failures.length)
          throw new AggregateError(failures, 'Mail sender shutdown failed.');
      });
      return closing;
    },
  };
}

/**
 * What decides the selection, so the same sources keep the same sender: the choice the precedence makes and, for a
 * mailer, whether it can send. A sender that follows a mailer already follows its changed settings and a changed
 * default by itself; inline and legacy senders are rebuilt when their settings change.
 */
function selectionKey(
  factory: MailSenderFactory,
  { email, passwordReset, legacyChannels }: ResetSenderSources,
): string {
  const mailer = (name: string | undefined) => ({
    mailer: name ?? null,
    ready: factory.provider(name) !== undefined,
  });
  if (passwordReset?.mailer !== undefined)
    return JSON.stringify(mailer(passwordReset.mailer));
  if (passwordReset?.emailChannel !== undefined)
    return JSON.stringify({
      channel: legacyChannels?.[passwordReset.emailChannel] ?? null,
      default: legacyDefaultKey(factory),
    });
  if (email) return JSON.stringify({ email });
  if (factory.defaultMailer) return JSON.stringify(mailer(undefined));
  return JSON.stringify({
    channel: legacyChannels?.['system-email'] ?? null,
    default: legacyDefaultKey(factory),
  });
}

/** A legacy `email` channel without a mailer of its own sends through the default. */
function legacyDefaultKey(factory: MailSenderFactory): string | null {
  return factory.defaultMailer ?? null;
}
