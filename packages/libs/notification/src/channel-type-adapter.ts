import { resolveChannelType } from './channel-config.js';
import type { ChannelRuntime } from './channel-manager.js';
import type {
  ChannelConfig,
  ChannelConfigSummaryItem,
  ChannelContext,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelInstance,
  ChannelTypeClass,
  NotificationSettingField,
  ChannelSettingsEntry,
  NotificationSettingsGroup,
} from './channel-type.js';
import type {
  NotificationChannelConfigInput,
  NotificationI18nText,
} from './types.js';

export interface RegisteredChannelType {
  readonly type: string;
  readonly label?: string | NotificationI18nText;
  readonly messageType: string;
  readonly contributor?: string;
  /** What the settings page edits for a channel of the type; absent when it cannot add or change one. */
  readonly fields?: readonly NotificationSettingField[];
  /** Where the fields are saved, when they belong to an entry of another section. */
  readonly settingsEntry?: ChannelSettingsEntry;
  /** Whether a channel of the type can address application users; false for one that posts to a fixed group. */
  readonly reachesUsers?: boolean;
  /** Not offered for a new channel. */
  readonly legacy?: boolean;
  /** The application-wide settings the type uses. */
  readonly settings?: NotificationSettingsGroup;
  summarize(
    config: NotificationChannelConfigInput,
  ): readonly ChannelConfigSummaryItem[];
  validateConfig(config: NotificationChannelConfigInput): void;
  describeError(error: ChannelErrorInput): ChannelErrorGuidance | undefined;
  create(
    context: ChannelContext,
    config: NotificationChannelConfigInput,
    services?: {
      logger: import('@nocobase/logging').Logger;
      now(): Promise<string>;
    },
  ): Promise<ChannelRuntime>;
}

export function channelConfig(
  config: NotificationChannelConfigInput,
): ChannelConfig {
  const { provider: _provider, ...rest } =
    config as NotificationChannelConfigInput & {
      readonly provider?: string;
    };
  return { ...rest, type: resolveChannelType(config) };
}

// Preserve the persisted message-family column and existing response descriptors for built-in types.
// New extensions need only a concrete type; they have no historical message-family identifier.
const historicalMessageTypes: ReadonlyMap<string, string> = new Map([
  ['smtp', 'email'],
  ['resend', 'email'],
  ['feishu-webhook', 'im'],
  ['dingtalk-webhook', 'im'],
  ['wecom-webhook', 'im'],
]);

export function adaptChannelType<
  TConfig extends ChannelConfig,
  TMessage extends object,
  TRecipient extends object,
  TPrepared extends object,
>(
  Channel: ChannelTypeClass<TConfig, TMessage, TRecipient, TPrepared>,
): RegisteredChannelType {
  const messageType =
    Channel.messageType ??
    historicalMessageTypes.get(Channel.type) ??
    Channel.type;
  const methods = Channel.prototype as Partial<ChannelInstance>;
  return {
    type: Channel.type,
    label: Channel.label,
    messageType,
    reachesUsers:
      typeof methods.resolveUsers === 'function' &&
      typeof methods.compose === 'function',
    ...(Channel.contributor ? { contributor: Channel.contributor } : {}),
    ...(Channel.fields ? { fields: Channel.fields } : {}),
    ...(Channel.settingsEntry ? { settingsEntry: Channel.settingsEntry } : {}),
    ...(Channel.legacy ? { legacy: true } : {}),
    ...(Channel.settings ? { settings: Channel.settings } : {}),
    summarize(config) {
      if (!Channel.summarize) return [];
      // A summary is display only: a type that cannot describe a configuration shows none rather than failing the page.
      try {
        return Channel.summarize(channelConfig(config) as TConfig).map(
          ({ label, value, status }) => ({
            label,
            value: String(value),
            ...(status === 'set' || status === 'unset' ? { status } : {}),
          }),
        );
      } catch {
        return [];
      }
    },
    validateConfig(config) {
      Channel.validateConfig?.(channelConfig(config) as TConfig);
    },
    describeError(error) {
      // Guidance is display only: a type that fails to describe an error leaves the category's general text.
      try {
        return Channel.describeError?.(error);
      } catch {
        return undefined;
      }
    },
    async create(context, config) {
      const instance = new Channel(context, channelConfig(config) as TConfig);
      try {
        await instance.initialize?.();
      } catch (error) {
        try {
          await instance.close?.();
        } catch (cleanupError) {
          throw new AggregateError(
            [error, cleanupError],
            'Notification Channel initialization and cleanup failed.',
            { cause: cleanupError },
          );
        }
        throw error;
      }
      return {
        ...(instance.resolveUsers || instance.compose || instance.recipientKey
          ? {
              audience: {
                ...(instance.resolveExternalRecipients && {
                  resolveExternalRecipients:
                    instance.resolveExternalRecipients.bind(instance),
                }),
                ...(instance.recipientKey
                  ? {
                      recipientKey: (recipient: object) =>
                        instance.recipientKey!(recipient as TRecipient),
                    }
                  : {}),
                ...(instance.resolveUsers
                  ? {
                      resolveUsers: (userIds: readonly string[]) =>
                        instance.resolveUsers!(userIds),
                    }
                  : {}),
                ...(instance.compose
                  ? {
                      compose: (
                        content: Parameters<
                          NonNullable<typeof instance.compose>
                        >[0],
                        recipients: readonly object[],
                      ) =>
                        instance.compose!(
                          content,
                          recipients as readonly TRecipient[],
                        ),
                    }
                  : {}),
              },
            }
          : {}),
        ...(instance.diagnose ? { diagnose: () => instance.diagnose!() } : {}),
        channel: {
          type: messageType,
          validateMessage: (input) => instance.validateMessage(input),
          prepare: (input) =>
            instance.prepare({
              notificationId: input.notificationId,
              deliveryId: input.deliveryId,
              signal: input.signal,
              message: input.message as TMessage,
              recipient: input.recipient as TRecipient,
            }),
        },
        provider: {
          type: Channel.type,
          capabilities: instance.capabilities,
          send: (input) =>
            instance.send({ ...input, message: input.message as TPrepared }),
          close: instance.close ? () => instance.close!() : undefined,
        },
      };
    },
  };
}
