import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';

import databaseExplorerListConnections from './connections/list.js';
import databaseExplorerListCollections from './collections/list.js';
import databaseExplorerGetCollection from './collections/get.js';
import databaseExplorerGetPhysicalSchema from './collections/get-physical-schema.js';
export { DATABASE_EXPLORER_PAGE } from '../route-kit.js';
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  databaseExplorerListConnections,
  databaseExplorerListCollections,
  databaseExplorerGetCollection,
  databaseExplorerGetPhysicalSchema,
];
export default routes;
