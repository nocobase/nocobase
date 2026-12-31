export { default } from './plugin.js';
export { DATABASE_EXPLORER_PAGE } from './route-kit.js';
export {
  listConnections,
  listCollections,
  readCollection,
  readPhysicalCollection,
  MAX_COLLECTION_PAGE_SIZE,
  INSPECTION_TIMEOUT_MS,
  type ExplorerDatabaseConfig,
  type ReadCollectionOptions,
} from './explorer.js';
export {
  describeConnection,
  describeConnections,
} from './connection-summary.js';
export {
  isCollectionResolutionError,
  isSchemaInspectorError,
  toExplorerError,
} from './errors.js';
export {
  DatabaseExplorerError,
  type CollectionDetail,
  type CollectionEntry,
  type CollectionListResult,
  type ConnectionListResult,
  type ConnectionSummary,
  type DatabaseExplorerErrorCode,
  type ListCollectionsQuery,
  type PhysicalCollectionDetail,
} from './types.js';
