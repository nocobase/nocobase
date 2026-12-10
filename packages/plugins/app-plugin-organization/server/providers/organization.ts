import { beforeUserRemovalToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  endUserAssignments,
  ORGANIZATION_NAMESPACE,
  ORGANIZATION_SETTINGS,
  ORGANIZATION_SETTING_ACTIONS,
} from '../../shared/index.js';
import { summariesFor } from '../locales.js';
import { serverBusinessDate } from '../route-kit.js';
import { DefaultOrganizationService } from '../services/pipeline.js';
import { organizationServiceToken } from '../tokens.js';

export class OrganizationProvider extends ServiceProvider<AppPluginApplication> {
  readonly name: string = ORGANIZATION_NAMESPACE;

  override register(): void {
    this.app.container.singleton(
      organizationServiceToken,
      (container) =>
        new DefaultOrganizationService(
          container.resolve(databaseManagerToken).connection(),
        ),
    );
  }

  override boot(): Promise<void> {
    const organization = this.app.container.resolve(
      organizationServiceToken,
    ) as DefaultOrganizationService;
    this.app.container
      .resolve(beforeUserRemovalToken)
      .add(async ({ connection, user, actorId, locale }) => {
        if (user.kind !== 'person') return;
        await organization.mutateDuringUserRemoval(
          connection,
          { actorId, summary: summariesFor(locale).removeUser(user.name) },
          (model, { now }) =>
            endUserAssignments(model, user.id, serverBusinessDate(now)),
        );
      });
    const authz = this.app.container.resolve(authorizationToken);
    const title = {
      ns: ORGANIZATION_NAMESPACE,
      key: 'title',
      defaultValue: 'Organization',
    };
    authz.ui.sections.add({
      name: ORGANIZATION_SETTINGS,
      parent: 'administration',
      title,
    });
    authz.settings.add({
      id: ORGANIZATION_SETTINGS,
      title,
      actions: ORGANIZATION_SETTING_ACTIONS.map((name) => ({ name })),
    });
    authz.ui.place(
      { type: 'settings', id: ORGANIZATION_SETTINGS },
      { section: ORGANIZATION_SETTINGS },
    );
    return Promise.resolve();
  }
}
