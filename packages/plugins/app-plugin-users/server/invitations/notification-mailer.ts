import {
  matchingEmailChannel,
  sendTemplateMail,
} from '@nocobase/app-plugin-authentication/server';
import { notificationServiceToken } from '@nocobase/notification';
import { isPlaceholderEmail } from '@nocobase/app-plugin-authentication';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  resolveMailSenderFactory,
  type MailSender,
  type MailersConfig,
} from '@nocobase/app-server/mailers';
import { MailExecutions } from '@nocobase/mailer';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import type { UsersConfig } from '../tokens.js';
import { unconfiguredMailer, type InvitationMailer } from './mail.js';
import { selectInvitationEmailChannel } from './channel.js';

function startShutdownOperation(
  operation: () => void | Promise<void>,
): Promise<void> {
  try {
    return Promise.resolve(operation());
  } catch (error) {
    return Promise.reject(asError(error));
  }
}

function asError(value: unknown): Error {
  return value instanceof Error
    ? value
    : new Error('Invitation mail shutdown operation failed.', {
        cause: value,
      });
}

/** The invitation sender as one selection made: its key, and the sender or legacy channel it chose, if any. */
interface InvitationSelection {
  readonly key: string;
  readonly custom?: NonNullable<UsersConfig['invitations']>['send'];
  readonly sender?: MailSender;
  readonly channel?: string;
}

/**
 * The invitation mailer. Which mailer or legacy channel sends is chosen again from the configuration at each
 * invitation, so the first mailer added on a settings page, or a changed default, is used without a restart; an
 * invitation already being sent finishes on the sender it started with, which then closes.
 */
export function createNotificationMailer(
  app: AppPluginApplication,
): InvitationMailer & { close(): Promise<void> } {
  const factory = resolveMailSenderFactory(
    app.container,
    app.config.get<MailersConfig>('mailers') ?? {},
  );
  const logger = app.container.has(loggingToken)
    ? app.container.resolve(loggingToken).getLogger('users')
    : undefined;
  const warned = new Set<string>();
  const warnOnce = (message: string): void => {
    if (warned.has(message)) return;
    warned.add(message);
    logger?.warn({}, message);
  };
  let current: InvitationSelection | undefined;
  const running = new Map<MailSender, Set<Promise<unknown>>>();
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
  /** Selects again when the configuration changed what invitations use. */
  const select = (initial: boolean): InvitationSelection => {
    const config = app.config.get<UsersConfig>('users')?.invitations;
    const explicit = config?.mailer;
    if (explicit !== undefined && config?.emailChannel !== undefined)
      throw new Error(
        'users.invitations.mailer and emailChannel are mutually exclusive.',
      );
    if (config?.send) return { key: 'custom', custom: config.send };
    const selected = selectInvitationEmailChannel(
      config,
      factory.defaultMailer,
    );
    const direct = selected.kind === 'mailer';
    const channel = direct
      ? undefined
      : app.config.get<{
          channels?: Readonly<Record<string, { enabled?: boolean }>>;
        }>('notification')?.channels?.[selected.name];
    const key = JSON.stringify(
      direct
        ? {
            mailer: explicit ?? null,
            ready: factory.provider(explicit) !== undefined,
          }
        : {
            channel: selected.name,
            enabled: channel?.enabled !== false && !!channel,
          },
    );
    if (current?.key === key) return current;
    let next: InvitationSelection;
    if (direct) {
      let sender: MailSender | undefined;
      try {
        // It allocates no transport until the first invitation.
        sender = factory.create(
          explicit,
          explicit === undefined
            ? 'mailers.default'
            : 'users.invitations.mailer',
        );
      } catch (error) {
        if (initial) throw error;
      }
      next = { key, ...(sender ? { sender } : {}) };
    } else {
      next = {
        key,
        ...(channel && channel.enabled !== false
          ? { channel: selected.name }
          : {}),
      };
    }
    if (next.channel)
      warnOnce(
        'Legacy invitation email channels remain supported. Migrate users.invitations.emailChannel to mailers.',
      );
    const previous = current?.sender;
    current = next;
    if (previous) retire(previous);
    return next;
  };
  select(true);
  const executions = new MailExecutions(5, 30_000);
  let closing: Promise<void> | undefined;
  return {
    async send(email) {
      if (isPlaceholderEmail(email.to)) return;
      const { sender, channel: name, custom } = select(false);
      if (!custom && !sender && !name) return unconfiguredMailer.send(email);
      const execution = executions.submit(async (signal) => {
        const { templateData, ...message } = email;
        if (custom) {
          try {
            await custom(message);
            return;
          } catch {
            throw new Error('The invitation email could not be submitted.');
          }
        }
        const notifications = app.container.has(notificationServiceToken)
          ? app.container.resolve(notificationServiceToken)
          : undefined;
        const channel =
          name ??
          matchingEmailChannel(
            app.config.get<{ channels?: Record<string, unknown> }>(
              'notification',
            )?.channels,
            app.config.get<UsersConfig>('users')?.invitations?.mailer ??
              factory.defaultMailer,
            factory.defaultMailer,
          );
        if (notifications && templateData) {
          const result = await sendTemplateMail(
            { notifications, channel },
            sender,
            email.to,
            'users.invitation',
            templateData.locale,
            templateData.data,
            signal,
          ).catch(() => {
            throw new Error('The invitation email could not be submitted.');
          });
          if (result.status !== 'accepted')
            throw new Error('Invitation email submission failed.');
          return;
        }
        if (sender) {
          const result = await sender.send(message, { signal });
          if (result.status !== 'accepted')
            throw new Error(
              `Invitation email ${result.status} (${result.error.category}).`,
            );
          return;
        }
        if (!notifications || !channel)
          throw new Error('The invitation email channel is unavailable.');
        const { results } = await notifications.sendDirect({
          ...(signal && { signal }),
          to: { channel },
          message,
        });
        if (results.length !== 1 || results[0].status !== 'accepted')
          throw new Error('Invitation email submission failed.');
      });
      if (!execution)
        throw new Error('Invitation email submission capacity unavailable.');
      if (sender) {
        // A sender replaced meanwhile closes only after this invitation, even one still waiting for a slot.
        let active = running.get(sender);
        if (!active) {
          active = new Set();
          running.set(sender, active);
        }
        const set = active;
        set.add(execution.completion);
        const cleanup = (): void => {
          set.delete(execution.completion);
        };
        void execution.completion.then(cleanup, cleanup);
      }
      await execution.completion;
    },
    close() {
      closing ??= closeMailer();
      return closing;
    },
  };

  async function closeMailer(): Promise<void> {
    const failures: unknown[] = [];
    try {
      executions.stop();
    } catch (error) {
      failures.push(error);
    }
    const results = await Promise.allSettled([
      startShutdownOperation(() => current?.sender?.close()),
      startShutdownOperation(async () => {
        await Promise.allSettled([...retired]);
      }),
      startShutdownOperation(() => executions.wait()),
    ]);
    for (const result of results)
      if (result.status === 'rejected') failures.push(result.reason);
    if (failures.length)
      throw new AggregateError(failures, 'Invitation mailer shutdown failed.');
  }
}
