import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  NotificationPreferenceChange,
  NotificationPreferencesView,
} from '../shared/preferences.js';
import type {
  ChannelErrorGuidance,
  ChannelErrorInput,
  NotificationSettingsGroup,
} from './channel-type.js';
import type { NotificationLogs } from './logs.js';
import type {
  NotificationChannelTypeView,
  NotificationChannelView,
  NotificationDeliverySettingsView,
} from './manager.js';
import type { NotificationStore } from './store.js';
import type { NotificationSendResult, NotificationService } from './types.js';

/** Internal lifecycle and route surface. Public consumers use narrower tokens. */
export interface NotificationRuntime extends NotificationService {
  readonly logs: NotificationLogs;
  readonly store: NotificationStore;
  activate(): Promise<void>;
  close(): Promise<void>;
  channels(): Promise<readonly NotificationChannelView[]>;
  deliverySettings(): NotificationDeliverySettingsView;
  /** The channel types the installed plugins provide. */
  channelTypes?(): readonly NotificationChannelTypeView[];
  /** The application-wide settings the installed channel types use. */
  settingsGroups?(): readonly NotificationSettingsGroup[];
  /** What the channel type of a delivery's `providerType` says about a failure; `undefined` when it says nothing. */
  describeError?(
    providerType: string,
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined;
  /** Sends a test and waits a few seconds for its first attempt, so the result usually tells how it went. */
  testChannel(
    name: string,
    input: {
      readonly userId: string;
      readonly title: string;
      readonly body: string;
    },
  ): Promise<NotificationSendResult>;
  preferencesFor(userId: string): Promise<NotificationPreferencesView>;
  savePreferences(
    userId: string,
    changes: readonly NotificationPreferenceChange[],
  ): Promise<NotificationPreferencesView>;
}

export const notificationRuntimeToken: ServiceToken<NotificationRuntime> =
  createServiceToken<NotificationRuntime>(
    '@nocobase/app-plugin-notification/runtime',
  );
