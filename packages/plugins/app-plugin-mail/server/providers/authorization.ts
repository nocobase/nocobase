import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { MAIL_ACCESS_NAMESPACE, MAIL_RESOURCES } from '../../shared/access.js';

export class MailAuthorizationProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${MAIL_ACCESS_NAMESPACE}/authorization`;

  public override boot(): Promise<void> {
    if (!this.app.container.has(authorizationToken)) return Promise.resolve();
    const authz = this.app.container.resolve(authorizationToken);
    for (const resource of MAIL_RESOURCES) authz.resources.define(resource);
    return Promise.resolve();
  }
}
