// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import {
  NotificationRegistry as Registry,
  type NotificationChannelDefinition,
  type NotificationProviderDefinition,
} from '@nocobase/notification';
/** @deprecated Use @nocobase/notification. */
export class NotificationRegistry extends Registry {
  /** @deprecated Register a ChannelInstance class with registerChannelType instead. */
  registerChannel(definition: NotificationChannelDefinition): this {
    if (this.channelDefinitions.has(definition.type))
      throw new Error(
        `Notification message type "${definition.type}" is already registered.`,
      );
    this.channelDefinitions.set(definition.type, definition);
    return this;
  }

  /** @deprecated Register a ChannelInstance class with registerChannelType instead. */
  registerProvider(definition: NotificationProviderDefinition): this {
    if (
      !definition.type?.trim() ||
      definition.type !== definition.type.trim() ||
      !definition.messageType?.trim()
    )
      throw new Error(
        'Notification Provider requires a non-empty identifier and message type.',
      );
    if (
      this.providerDefinitions.has(definition.type) ||
      this.channelType(definition.type)
    )
      throw new Error(
        `Notification Provider "${definition.type}" is already registered.`,
      );
    this.providerDefinitions.set(definition.type, definition);
    return this;
  }
}
/** @deprecated Use @nocobase/notification. */
export function createNotificationRegistry(): NotificationRegistry {
  return new NotificationRegistry();
}
