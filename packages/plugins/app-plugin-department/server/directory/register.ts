import { databaseManagerToken } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import {
  departmentQueryServiceToken,
  departmentExtensionsToken,
  departmentScopeServiceToken,
  departmentSourcesToken,
} from '../tokens.js';
import { createQueries } from './queries.js';
import { createScopes } from './scope.js';
import { createSources } from './sources.js';

export function registerDirectory(container: ServiceContainer): void {
  const main = () => container.resolve(databaseManagerToken).connection();
  container.singleton(departmentQueryServiceToken, (r) =>
    createQueries(main, r.resolve(departmentExtensionsToken)),
  );
  container.singleton(departmentScopeServiceToken, () => createScopes(main));
  container.singleton(departmentSourcesToken, (r) =>
    createSources(main, r.resolve(departmentScopeServiceToken)),
  );
}
