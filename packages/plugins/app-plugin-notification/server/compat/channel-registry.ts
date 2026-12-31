// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import { resolveChannelType } from '@nocobase/app-server/config';
import type { Logger } from '@nocobase/logging';
import {
  NotificationRegistry as Registry,
  type ChannelConfig,
  type ChannelTypeClass,
  type NotificationChannelConfigInput,
  type NotificationChannelConfig,
  type NotificationProviderConfig,
  type NotificationI18nText,
  type NotificationProviderCapabilities,
  type NotificationProvider,
  type NotificationChannel,
} from '@nocobase/notification';
/** @deprecated Use ChannelTypeClass from @nocobase/notification. Removed in phase 4. */
export interface NotificationExtensionRegistry {
  registerChannelType<
    TConfig extends ChannelConfig,
    TMessage extends object,
    TRecipient extends object,
    TPrepared extends object,
  >(
    Channel: ChannelTypeClass<TConfig, TMessage, TRecipient, TPrepared>,
  ): NotificationExtensionRegistry;
  /** @deprecated Register a ChannelInstance class with registerChannelType instead. Removed in phase 4. */
  registerChannel(
    definition: NotificationChannelDefinition,
  ): NotificationExtensionRegistry;
  /** @deprecated Register a ChannelInstance class with registerChannelType instead. Removed in phase 4. */
  registerProvider(
    definition: NotificationProviderDefinition,
  ): NotificationExtensionRegistry;
}

/** @deprecated Use ChannelTypeClass from @nocobase/notification. Removed in phase 4. */
export interface NotificationProviderContext {
  readonly logger: Logger;
  now(): Promise<string>;
}

/** @deprecated Use ChannelTypeClass from @nocobase/notification. Removed in phase 4. */
export interface NotificationChannelContext {
  readonly logger: Logger;
}

/** Implement ChannelInstance and register the class with registerChannelType instead. */
/** @deprecated Use ChannelTypeClass from @nocobase/notification. Removed in phase 4. */
export interface NotificationProviderDefinition<
  TConfig extends NotificationProviderConfig = NotificationProviderConfig,
  TPrepared = object,
> {
  readonly type: TConfig['provider'];
  readonly messageType: string;
  readonly label?: string | NotificationI18nText;
  readonly capabilities?: NotificationProviderCapabilities;
  validateConfig?(config: TConfig): void;
  createProvider(
    context: NotificationProviderContext,
    config: TConfig,
  ): Promise<NotificationProvider<TPrepared>>;
}

/** Implement ChannelInstance and register the class with registerChannelType instead. */
/** @deprecated Use ChannelTypeClass from @nocobase/notification. Removed in phase 4. */
export interface NotificationChannelDefinition<
  TConfig extends NotificationChannelConfig = NotificationChannelConfig,
  TRecipient = object,
  TMessage = object,
  TPrepared = object,
> {
  readonly type: string;
  validateConfig?(config: TConfig): void;
  createChannel(
    context: NotificationChannelContext,
    config: TConfig,
  ): Promise<NotificationChannel<TRecipient, TMessage, TPrepared>>;
}

function legacyChannelConfig(
  config: NotificationChannelConfigInput,
): NotificationProviderConfig {
  const { type: _type, ...rest } = config as NotificationChannelConfigInput & {
    readonly type?: string;
  };
  return { ...rest, provider: resolveChannelType(config) };
}

/** @deprecated Use NotificationRegistry from @nocobase/notification. Removed in phase 4. */
export class NotificationRegistry extends Registry {
  private readonly providerDefinitions = new Map<
    string,
    NotificationProviderDefinition
  >();
  /** @deprecated Use channelType() to inspect the registered transport. Removed in phase 4. */
  provider(type: string): NotificationProviderDefinition | undefined {
    return this.providerDefinitions.get(type);
  }
  /** @deprecated Use channelType() to inspect the registered transport. Removed in phase 4. */
  channel(type: string): NotificationChannelDefinition | undefined {
    return this.channelDefinitions.get(type);
  }
  private readonly channelDefinitions = new Map<
    string,
    NotificationChannelDefinition
  >();
  /** @deprecated Register a ChannelInstance class with registerChannelType instead. Removed in phase 4. */
  registerChannel(definition: NotificationChannelDefinition): this {
    if (this.channelDefinitions.has(definition.type))
      throw new Error(
        `Notification message type "${definition.type}" is already registered.`,
      );
    this.channelDefinitions.set(definition.type, definition);
    return this;
  }

  /** @deprecated Register a ChannelInstance class with registerChannelType instead. Removed in phase 4. */
  registerProvider(definition: NotificationProviderDefinition): this {
    if (
      !definition.type?.trim() ||
      definition.type !== definition.type.trim() ||
      !definition.messageType?.trim()
    )
      throw new Error(
        'Notification Provider requires a non-empty identifier and message type.',
      );
    if (this.channelType(definition.type))
      throw new Error(
        `Notification Provider "${definition.type}" is already registered.`,
      );
    const providerDefinition = definition;
    const { type, messageType, label } = definition;
    this.providerDefinitions.set(type, definition);
    const lookupChannel = () => {
      const found = this.channelDefinitions.get(messageType);
      if (!found)
        throw new Error(
          'Notification message type "' + messageType + '" is not registered.',
        );
      return found;
    };
    this.channelTypes.set(type, {
      type,
      messageType,
      label,
      summarize: () => [],
      describeError: () => undefined,
      validateConfig(config) {
        const normalized = legacyChannelConfig(config);
        lookupChannel().validateConfig?.(normalized);
        definition.validateConfig?.(normalized);
      },
      async create(_context, config, services) {
        if (!services)
          throw new Error('Legacy channels require runtime services.');
        const definition = lookupChannel();
        const legacyConfig = legacyChannelConfig(config);
        const channel = await definition.createChannel(
          { logger: services.logger },
          legacyConfig,
        );
        const provider = await providerDefinition.createProvider(
          { logger: services.logger, now: () => services.now() },
          legacyConfig,
        );
        if (provider.type !== type) {
          await provider.close?.();
          throw new Error(
            'Notification Provider runtime type must match its definition.',
          );
        }
        return {
          channel,
          provider: {
            type: provider.type,
            capabilities:
              provider.capabilities ?? providerDefinition.capabilities,
            send: (input) => provider.send(input),
            close: provider.close ? () => provider.close!() : undefined,
          },
        };
      },
    });
    return this;
  }
}
/** @deprecated Use createNotificationRegistry from @nocobase/notification. Removed in phase 4. */
export function createNotificationRegistry(): NotificationRegistry {
  return new NotificationRegistry();
}
