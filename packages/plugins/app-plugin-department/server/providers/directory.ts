import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';
import { databaseManagerToken } from '@nocobase/db';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import { registerDirectory } from '../directory/register.js';
import { departmentRules } from '../directory/record-access.js';
import { declarePeople, registerPeople } from '../directory/people.js';
import {
  departmentQueryServiceToken,
  departmentScopeServiceToken,
} from '../tokens.js';

export class DirectoryProvider extends ServiceProvider<{
  container: ServiceContainer;
}> {
  public readonly name: string = '@nocobase/app-plugin-department/directory';
  private dispose?: () => void;
  public override register(): void {
    registerDirectory(this.app.container);
    declarePeople(this.app.container);
  }
  public override async boot(): Promise<void> {
    const { container } = this.app;
    const authz = container.resolve(authorizationToken);
    for (const rule of departmentRules(
      () => container.resolve(databaseManagerToken).connection(),
      container.resolve(departmentScopeServiceToken),
    ))
      authz.recordAccess.define(rule);
    this.dispose = registerPeople(
      container.resolve(departmentQueryServiceToken),
      container.resolve(userScopeServiceToken),
    );
  }
  public override async shutdown(): Promise<void> {
    this.dispose?.();
  }
}
