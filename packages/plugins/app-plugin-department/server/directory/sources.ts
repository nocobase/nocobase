import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import { registry } from '../../shared/contracts.js';
import type {
  DepartmentSourcesRegistry,
  DepartmentSource,
  DepartmentScopeService,
  DepartmentSummary,
} from '../tokens.js';
import { tree } from './read.js';

export function createSources(
  main: () => DatabaseConnection,
  scopes: DepartmentScopeService,
): DepartmentSourcesRegistry {
  const sources = registry<DepartmentSource>();
  sources.register({ key: 'any', resolve: async () => 'all' });
  for (const key of ['mine', 'mineAndBelow'] as const)
    sources.register({
      key,
      resolve: (id, ctx) => scopes.visibleDepartmentIds(id, key, ctx),
    });
  async function options(
    key: string,
    userId: string,
    connection = main(),
  ): Promise<DepartmentSummary[]> {
    const source = sources.list().find((s) => s.key === key);
    if (!source)
      throw new ApiError({
        status: 'INVALID_ARGUMENT',
        domain: 'department',
        reason: 'INVALID_INPUT',
        message: 'Unknown department source.',
      });
    const allowed = await source.resolve(userId, { connection });
    const nodes = await tree(connection);
    if (allowed === 'all') return [...nodes.values()];
    const ids = new Set(allowed);
    return [...nodes.values()].filter((d) => ids.has(d.id));
  }
  return {
    register: (source) => sources.register(source),
    options,
    async assertSelectable(key, userId, ids, connection) {
      const selectable = new Set(
        (await options(key, userId, connection)).map((d) => d.id),
      );
      const rejected = ids.find((id) => !selectable.has(id));
      if (rejected !== undefined)
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'department',
          reason: 'DEPARTMENT_NOT_SELECTABLE',
          metadata: { departmentId: rejected },
          message: 'The department is not selectable.',
        });
    },
  };
}
