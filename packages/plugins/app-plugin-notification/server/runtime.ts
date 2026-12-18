import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  NotificationPreferenceChange,
  NotificationPreferencesView,
} from '../shared/preferences.js';
import type { NotificationSettingsGroup } from './channel-type.js';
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
