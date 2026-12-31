import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  beforeUserRemovalToken,
  type UserRemovalHook,
} from '@nocobase/app-plugin-authentication/server';
import { departmentOperations } from '../directory-operations/index.js';
import { applyRemovals } from '../removal.js';
import { mutate } from '../directory.js';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import { registry } from '../../shared/contracts.js';
import {
  departmentExtensionsToken,
  type DepartmentExtensions,
  type DirectoryChangeListener,
  type RemovalHook,
} from '../tokens.js';

function createExtensions(container: ServiceContainer): DepartmentExtensions {
  const hooks = new Set<RemovalHook>();
  const listeners = new Set<DirectoryChangeListener>();
  return {
    superiorEdges: registry(),
    memberEditor: registry(),
    onUserRemoved: {
      add(hook) {
        if (hooks.has(hook))
          throw new Error('Duplicate department removal hook');
        hooks.add(hook);
        return () => {
          hooks.delete(hook);
        };
      },
      list: () => Array.from(hooks),
    },
    changeListeners: {
      add(listener) {
        if (listeners.has(listener))
          throw new Error('Duplicate department change listener');
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      list: () => Array.from(listeners),
    },
    removeDepartments: applyRemovals,
    removeDepartment: departmentOperations.removeDepartment,
    mutate: (actor, fn, options) =>
      mutate(container, actor, fn, { operation: options?.operation }),
  };
}

export class DepartmentProvider extends ServiceProvider<{
  container: ServiceContainer;
  registeredServerPlugins?: readonly { packageName: string }[];
}> {
  public readonly name: string = '@nocobase/app-plugin-department';
  public override register(): void {
    // All plugins are known here. Database boot runs migrations before our boot hook.
    if (
      this.app.registeredServerPlugins?.some((p) =>
        [
          '@nocobase/app-plugin-organization',
          '@nocobase/app-plugin-organization-pro',
        ].includes(p.packageName),
      )
    )
      throw new Error(
        'Disable Organization and Organization Pro before enabling Departments.',
      );
    this.app.container.singleton(departmentExtensionsToken, () =>
      createExtensions(this.app.container),
    );
  }
  private cleanup?: () => void;
  override async boot(): Promise<void> {
    const { container } = this.app;
    const authz = container.resolve(authorizationToken);
    const title = (key: string) => ({ key, ns: this.name });
    authz.resources.define({
      id: 'department',
      surface: 'settings',
      title: title('Departments'),
      usedOn: ['settings.department'],
      actions: {
        read: { title: title('Read') },
        manage: { title: title('Manage'), risk: 'high' },
      },
    });
    const hooks = container.resolve(beforeUserRemovalToken);
    const hook: UserRemovalHook = async ({ user, actorId, connection }) => {
      if (user.kind !== 'person') return;
      await mutate(
        container,
        actorId,
        async (plan, db) => {
          plan.assignments.delete(user.id);
          for (const map of plan.superiorEdges.values()) {
            map.delete(user.id);
            for (const [id, list] of map)
              map.set(
                id,
                list.filter((x) => x !== user.id),
              );
          }
          for (const remove of container
            .resolve(departmentExtensionsToken)
            .onUserRemoved.list())
            await remove(user.id, db);
        },
        {
          connection,
          users: [user.id],
          removed: user.id,
          operation: 'userRemoval',
        },
      );
    };
    hooks.add(hook);
    this.cleanup = () => hooks.delete(hook);
  }
  override async shutdown(): Promise<void> {
    this.cleanup?.();
  }
}
