import { userScopeTypesToken } from '@nocobase/app-plugin-users/client';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import { addPeople } from '../people.js';

export class PeopleProvider extends ServiceProvider<{
  container: ServiceContainer;
}> {
  public readonly name: string = '@nocobase/app-plugin-department/people';
  private dispose?: () => void;
  public override async boot(): Promise<void> {
    this.dispose = addPeople(this.app.container.resolve(userScopeTypesToken));
  }
  public override async shutdown(): Promise<void> {
    this.dispose?.();
  }
}
