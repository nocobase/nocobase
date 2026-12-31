import department from '@nocobase/app-plugin-department/server';
import { ServiceContainer } from '@nocobase/service-provider';

/**
 * An application whose providers can be registered but not started, with the department plugin when asked for. Its
 * container has no database, so a command that reaches for one fails.
 */
export function registrationsApp(options: { readonly department: boolean }) {
  const container = new ServiceContainer();
  const app = {
    container,
    registerProviders() {
      if (!options.department) return;
      for (const Provider of department.serviceProviders ?? [])
        new (Provider as new (app: unknown) => { register(): void })(
          app,
        ).register();
    },
    start: () => Promise.reject(new Error('Must not start.')),
    shutdown: async () => undefined,
  };
  return app;
}

/** Assignees that name people through the department plugin, with the problem each one gives when it is installed. */
export const DEPARTMENT_ASSIGNEES: readonly {
  readonly assignee: { readonly type: string; readonly params: unknown };
  readonly field?: string;
}[] = [
  {
    assignee: {
      type: 'department.leaders',
      params: { from: 'subject', up: 0 },
    },
  },
  {
    assignee: {
      type: 'department.leaders',
      params: { departmentIds: ['sales'] },
    },
  },
  { assignee: { type: 'department.subjectSuperiors', params: { level: 2 } } },
  {
    assignee: { type: 'department.subjectSuperiors', params: { level: 0 } },
    field: '/params/level',
  },
];
