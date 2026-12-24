import type { CollectionBuilder } from '../../../collection/builder/builder.js';
import type { ConnectionCollections } from '../../../collection/registry/types.js';
import type { CollectionMetadataService } from '../../../metadata/service.js';
import type { QueryAdapter } from '../../../query/types.js';
import type {
  ExplainRepositoryEventsOptions,
  RepositoryEventsExplanation,
  RepositoryMutationListeners,
  RepositoryMutationSubscriptionOptions,
} from '../../../repository/events/types.js';
import type {
  DatabaseCapabilities,
  SchemaAdapter,
} from '../../../schema/adapter.js';
import type { SchemaInspector } from '../../../schema/inspector/types.js';
import type { DatabaseDriver, SchemaManagementMode } from '../../config.js';
import type { DatabaseConnection } from '../../connection.js';
import type { DatabaseDriverRuntime } from '../../runtime.js';

export abstract class ConnectionDelegate<T extends DatabaseConnection> {
  constructor(protected readonly inner: T) {}

  get name(): string {
    return this.inner.name;
  }
  get driver(): DatabaseDriver {
    return this.inner.driver;
  }
  get dialect(): string {
    return this.inner.dialect;
  }
  get schemaManagement(): SchemaManagementMode {
    return this.inner.schemaManagement;
  }
  get capabilities(): DatabaseCapabilities {
    return this.inner.capabilities;
  }
  get runtime(): DatabaseDriverRuntime {
    return this.inner.runtime;
  }
  get builder(): CollectionBuilder {
    return this.inner.builder;
  }
  get collections(): ConnectionCollections {
    return this.inner.collections;
  }
  get collectionMetadata(): CollectionMetadataService {
    return this.inner.collectionMetadata;
  }
  get query(): QueryAdapter {
    return this.inner.query;
  }
  get schema(): SchemaAdapter {
    return this.inner.schema;
  }
  get schemaInspector(): SchemaInspector {
    return this.inner.schemaInspector;
  }

  async client<T = unknown>(): Promise<T> {
    return this.inner.client<T>();
  }

  async connect(): Promise<this> {
    await this.inner.connect();
    return this;
  }

  async disconnect(): Promise<void> {
    return this.inner.disconnect();
  }

  async reconnect(): Promise<this> {
    await this.inner.reconnect();
    return this;
  }

  async resetManagedSchema(): Promise<void> {
    return this.inner.resetManagedSchema();
  }

  notifySchemaChange<T>(operation: () => Promise<T>): Promise<T> {
    return this.inner.notifySchemaChange(operation);
  }

  afterCommit(callback: () => void | Promise<void>): void {
    this.inner.afterCommit(callback);
  }

  afterRollback(callback: (error: unknown) => void | Promise<void>): void {
    this.inner.afterRollback(callback);
  }

  onRepositoryMutation(
    options: RepositoryMutationSubscriptionOptions,
    listeners: RepositoryMutationListeners,
  ): () => void {
    return this.inner.onRepositoryMutation(options, listeners);
  }

  explainRepositoryEvents(
    options: ExplainRepositoryEventsOptions,
  ): Promise<RepositoryEventsExplanation> {
    return this.inner.explainRepositoryEvents(options);
  }
}
