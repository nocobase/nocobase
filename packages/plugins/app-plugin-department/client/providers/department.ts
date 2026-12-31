import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import {
  departmentClientExtensionsToken,
  createClientExtensions,
} from '../extensions.js';
export class DepartmentServiceProvider extends ServiceProvider<{
  container: ServiceContainer;
}> {
  public readonly name: string = '@nocobase/app-plugin-department';
  public override register(): void {
    this.app.container.singleton(
      departmentClientExtensionsToken,
      createClientExtensions,
    );
  }
}
