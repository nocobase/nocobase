import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import {
  NOTIFICATION_ACCESS_NAMESPACE,
  NOTIFICATION_SETTINGS_ID,
} from '../../shared/access.js';

/** The permission workspace subsection (under administration) that lists the messaging settings items. */
export const MESSAGES_SETTINGS_SECTION = 'messages';

const text = (key: string) => ({
  key: `authorization.${key}`,
  ns: NOTIFICATION_ACCESS_NAMESPACE,
});

/** Registers the `notification` settings item with its `read`, `manage` and `configure` actions. */
export class NotificationAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${NOTIFICATION_ACCESS_NAMESPACE}/authorization`;

  public override boot(): Promise<void> {
    // An application may be assembled without authorization, as a mail-only host is: there is no catalog to list in.
    if (!this.app.container.has(authorizationToken)) return Promise.resolve();
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: NOTIFICATION_SETTINGS_ID,
      surface: 'settings',
      title: text('title'),
      usedOn: ['settings.notifications'],
      legacyAliases: [{ type: 'settings', id: NOTIFICATION_SETTINGS_ID }],
      actions: {
        read: { title: text('read') },
        manage: { title: text('manage'), risk: 'sensitive' },
        // Apart from `manage`, which only tests channels and retries deliveries: it covers secrets and addresses.
        configure: { title: text('configure'), risk: 'sensitive' },
      },
    });
    return Promise.resolve();
  }
}
