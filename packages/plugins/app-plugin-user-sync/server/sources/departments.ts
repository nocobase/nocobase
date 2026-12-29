import { databaseManagerToken } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';

/** What user sync needs from the department plugin, which is optional. */
export interface DepartmentDirectory {
  /** The departments that exist, each with its ancestors. */
  find(ids: readonly string[]): Promise<ReadonlyMap<string, readonly string[]>>;
  /** Every department, in no particular order. */
  list(): Promise<
    readonly {
      readonly id: string;
      readonly name: string;
      readonly ancestorIds: readonly string[];
    }[]
  >;
}

/** The department plugin's directory, or `undefined` while the application does not have or enable the plugin. */
export async function connectDepartments(
  container: ServiceContainer,
): Promise<DepartmentDirectory | undefined> {
  const loaded = await Promise.all([
    import('@nocobase/app-plugin-department/server/tokens'),
    import('@nocobase/app-plugin-department/server/directory-operations'),
  ]).catch((error: unknown) => {
    if (isNotInstalled(error)) return undefined;
    throw error;
  });
  if (!loaded) return undefined;
  const [
    { departmentExtensionsToken, departmentQueryServiceToken },
    { readDirectory },
  ] = loaded;
  if (!container.has(departmentExtensionsToken)) return undefined;
  return {
    async find(ids) {
      if (ids.length === 0) return new Map();
      const found = await container
        .resolve(departmentQueryServiceToken)
        .departmentsById(ids);
      return new Map(
        Object.values(found).map(({ id, ancestorIds }) => [id, ancestorIds]),
      );
    },
    async list() {
      const { departments } = await readDirectory(
        container,
        container.resolve(databaseManagerToken).connection(),
      );
      return [...departments.values()];
    },
  };
}

function isNotInstalled(error: unknown): boolean {
  return (
    error instanceof Error &&
    'code' in error &&
    (error.code === 'ERR_MODULE_NOT_FOUND' ||
      error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED') &&
    error.message.includes('@nocobase/app-plugin-department')
  );
}
