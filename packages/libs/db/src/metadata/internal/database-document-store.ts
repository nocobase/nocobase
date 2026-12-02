import { createHash, randomUUID } from 'node:crypto';
import type { Knex } from 'knex';
import { getDatabaseDriverRuntime } from '../../database/runtime.js';
import type {
  CollectionMetadataStore,
  CollectionMetadataPage,
  CollectionMetadataStoreCapabilities,
  DeleteCollectionMetadataOptions,
  ListCollectionMetadataOptions,
  PutCollectionMetadataOptions,
} from '../document-store.js';
import {
  CollectionMetadataConflictError,
  CollectionMetadataStoreOptionsError,
} from '../document-store-errors.js';
import {
  cloneStoredCollectionMetadata,
  createCollectionMetadataPage,
  resolveCollectionMetadataListOptions,
  validateCollectionMetadataStoreName,
  validateDeleteCollectionMetadataOptions,
  validatePutCollectionMetadataOptions,
} from '../document-store-helpers.js';
import type {
  CollectionMetadataDocument,
  StoredCollectionMetadata,
} from '../document.js';
import { validateCollectionMetadataDocument } from '../validation.js';
import {
  listMetadataNamingSnapshot,
  registerMetadataNamingSnapshot,
  type CollectionMetadataNamingSnapshot,
} from './naming-snapshot.js';

export interface CollectionSchemaVersion {
  readonly sequence: number;
  readonly version: string;
}

interface NamingSnapshotCache {
  generation: number;
  readonly snapshots: Map<string, CollectionMetadataNamingSnapshot>;
}

// Database row locks do not serialize operations using the same transaction.
// Share the queue across Store instances and every savepoint of that transaction.
const transactionWrites = new WeakMap<Knex, Promise<void>>();

export const DEFAULT_COLLECTION_METADATA_TABLE =
  '__nocobase_collection_metadata';

export interface DatabaseCollectionMetadataStoreOptions {
  readonly resolveClient: () => Promise<Knex>;
  readonly tableName?: string;
  readonly schema?: string;
}

interface CollectionMetadataRow {
  readonly name: string;
  readonly document: unknown;
  readonly revision: number | string;
}

export class DatabaseCollectionMetadataStore implements CollectionMetadataStore {
  readonly capabilities: CollectionMetadataStoreCapabilities = Object.freeze({
    writable: true,
    optimisticConcurrency: true,
  });

  private initializationPromise?: Promise<void>;
  private initialized = false;
  private cacheInitialized = false;
  private schemaVersionInitialized = false;
  private transactionGeneration?: number;
  onSchemaWrite?: () => void;

  private readonly versionTableName: string;

  get tableName(): string {
    return this.options.tableName ?? DEFAULT_COLLECTION_METADATA_TABLE;
  }

  isInternalPhysicalCollection(identity: {
    readonly tableName: string;
    readonly schema: string;
  }): boolean {
    return (
      (identity.tableName === this.tableName ||
        identity.tableName === this.versionTableName) &&
      (this.options.schema === undefined ||
        identity.schema === this.options.schema)
    );
  }

  constructor(
    private readonly options: DatabaseCollectionMetadataStoreOptions,
    private readonly namingCache: NamingSnapshotCache = {
      generation: 0,
      snapshots: new Map(),
    },
  ) {
    const hash = createHash('sha256')
      .update(this.tableName)
      .digest('hex')
      .slice(0, 8);
    // PostgreSQL limits identifiers by bytes. Keep whole code points and
    // reserve space for the suffix without changing existing ASCII names.
    let prefix = '';
    for (const character of this.tableName) {
      if (Buffer.byteLength(prefix + character) > 45) break;
      prefix += character;
    }
    this.versionTableName = `${prefix}_cache_${hash}`;
    registerMetadataNamingSnapshot(this, {
      read: () => this.readNamingSnapshot(),
      invalidate: () => this.invalidateNamingSnapshots(),
    });
  }

  withClient(
    resolveClient: () => Promise<Knex>,
  ): DatabaseCollectionMetadataStore {
    const store = new DatabaseCollectionMetadataStore(
      {
        ...this.options,
        resolveClient,
      },
      this.namingCache,
    );
    // Only inherit completed initialization, never a query bound to a parent
    // client that may be waiting for the connection this transaction owns.
    if (this.initialized) {
      store.initialized = true;
      store.cacheInitialized = this.cacheInitialized;
      store.schemaVersionInitialized = this.schemaVersionInitialized;
      store.initializationPromise = Promise.resolve();
    }
    return store;
  }

  /** Capture cache eligibility before BEGIN; savepoints inherit their parent's generation. */
  async prepareTransaction(
    isolated: boolean = false,
  ): Promise<(client: Knex.Transaction) => DatabaseCollectionMetadataStore> {
    await this.initialize();
    const client = await this.options.resolveClient();
    const generation = (client as Knex.Transaction).isTransaction
      ? this.transactionGeneration
      : this.namingCache.generation;
    return (transaction) => {
      const store = this.withClient(async () => transaction);
      store.transactionGeneration = isolated ? undefined : generation;
      return store;
    };
  }

  async initialize(): Promise<void> {
    if (!this.initializationPromise) {
      const initializing = this.createTables().then(() => {
        this.initialized = true;
      });
      this.initializationPromise = initializing.catch((error: unknown) => {
        this.initializationPromise = undefined;
        throw error;
      });
    }
    await this.initializationPromise;
  }

  async reinitialize(): Promise<void> {
    this.initializationPromise = undefined;
    this.initialized = false;
    this.cacheInitialized = false;
    this.schemaVersionInitialized = false;
    this.invalidateNamingSnapshots();
    await this.initialize();
  }

  async get(name: string): Promise<StoredCollectionMetadata | undefined> {
    validateCollectionMetadataStoreName(name);
    await this.initialize();
    const knex = await this.options.resolveClient();
    const row = (await this.table(knex)
      .select(['name', 'document', 'revision'])
      .where({ name })
      .first()) as CollectionMetadataRow | undefined;
    return row ? this.fromRow(row) : undefined;
  }

  async getMany(
    names: readonly string[],
  ): Promise<ReadonlyMap<string, StoredCollectionMetadata>> {
    const records = new Map<string, StoredCollectionMetadata>();
    for (const name of names) validateCollectionMetadataStoreName(name);
    await this.initialize();
    const knex = await this.options.resolveClient();
    for (let offset = 0; offset < names.length; offset += 1000) {
      const rows = (await this.table(knex)
        .select(['name', 'document', 'revision'])
        .whereIn(
          'name',
          names.slice(offset, offset + 1000),
        )) as CollectionMetadataRow[];
      for (const row of rows) records.set(row.name, this.fromRow(row));
    }
    return records;
  }

  async list(
    options: ListCollectionMetadataOptions = {},
  ): Promise<CollectionMetadataPage> {
    const { limit, after } = resolveCollectionMetadataListOptions(options);
    await this.initialize();
    const knex = await this.options.resolveClient();
    let query = this.table(knex)
      .select(['name', 'document', 'revision'])
      .orderBy('name', 'asc')
      .limit(limit + 1);
    if (after) query = query.where('name', '>', after);
    const rows = (await query) as CollectionMetadataRow[];
    return createCollectionMetadataPage(
      rows.map((row) => this.fromRow(row)),
      limit,
    );
  }

  async put(
    input: CollectionMetadataDocument,
    options: PutCollectionMetadataOptions,
  ): Promise<StoredCollectionMetadata> {
    validatePutCollectionMetadataOptions(options);
    if (
      options.expectedRevision !== null &&
      !validDatabaseUpdateRevision(options.expectedRevision)
    ) {
      throw new CollectionMetadataStoreOptionsError(
        'Database Collection Metadata Store put() expectedRevision must be a positive safe integer smaller than Number.MAX_SAFE_INTEGER, or null.',
      );
    }
    const document = validateCollectionMetadataDocument(input);
    await this.initialize();
    return this.write(async (knex) => {
      // The version row serializes metadata writers, including insertions.
      // Check before INSERT so a duplicate does not abort a supplied transaction.
      const actual = await this.actualRevision(knex, document.name);
      if (actual !== options.expectedRevision) {
        throw new CollectionMetadataConflictError(
          document.name,
          options.expectedRevision,
          actual,
        );
      }
      if (options.expectedRevision === null) {
        await this.table(knex).insert({
          name: document.name,
          document: JSON.stringify(document),
          revision: 1,
          created_at: new Date(),
          updated_at: new Date(),
        });
        return cloneStoredCollectionMetadata({ document, revision: 1 });
      }
      const nextRevision = options.expectedRevision + 1;
      const updated = await this.table(knex)
        .where({ name: document.name, revision: options.expectedRevision })
        .update({
          document: JSON.stringify(document),
          revision: nextRevision,
          updated_at: new Date(),
        });
      if (Number(updated) !== 1) {
        throw new CollectionMetadataConflictError(
          document.name,
          options.expectedRevision,
          await this.actualRevision(knex, document.name),
        );
      }
      return cloneStoredCollectionMetadata({
        document,
        revision: nextRevision,
      });
    });
  }

  async delete(
    name: string,
    options: DeleteCollectionMetadataOptions,
  ): Promise<void> {
    validateCollectionMetadataStoreName(name);
    validateDeleteCollectionMetadataOptions(options);
    if (!validDatabaseRevision(options.expectedRevision)) {
      throw new CollectionMetadataStoreOptionsError(
        'Database Collection Metadata Store delete() expectedRevision must be a positive safe integer.',
      );
    }
    await this.initialize();
    await this.write(async (knex) => {
      const deleted = await this.table(knex)
        .where({ name, revision: options.expectedRevision })
        .delete();
      if (Number(deleted) !== 1) {
        throw new CollectionMetadataConflictError(
          name,
          options.expectedRevision,
          await this.actualRevision(knex, name),
        );
      }
    });
  }

  private async write<T>(operation: (client: Knex) => Promise<T>): Promise<T> {
    if (!this.cacheInitialized) {
      throw new CollectionMetadataStoreOptionsError(
        'Initialize the database Collection Metadata Store before opening a transaction that writes metadata.',
      );
    }
    this.onSchemaWrite?.();
    const client = await this.options.resolveClient();
    const execute = async (knex: Knex): Promise<T> => {
      // Lock writers and give concurrent reads in this transaction a temporary
      // token. Their snapshots must not describe the final committed version.
      await this.changeVersion(knex);
      const result = await operation(knex);
      // A fresh token after the document write prevents a concurrently loaded
      // intermediate snapshot from being reused after the write completes.
      await this.changeVersion(knex);
      return result;
    };
    if (!(client as Knex.Transaction).isTransaction)
      return client.transaction(execute);

    // Savepoints have distinct Knex clients but share their parent's row locks.
    let transaction = client as Knex.Transaction;
    while (transaction.parentTransaction)
      transaction = transaction.parentTransaction;
    const previous = transactionWrites.get(transaction) ?? Promise.resolve();
    const result = previous.then(() => execute(client));
    // A handled conflict must not reject the next queued metadata write.
    const settled = result.then(
      () => {},
      () => {},
    );
    transactionWrites.set(transaction, settled);
    try {
      return await result;
    } finally {
      if (transactionWrites.get(transaction) === settled)
        transactionWrites.delete(transaction);
    }
  }

  get cacheGeneration(): number {
    return this.namingCache.generation;
  }

  async readSchemaVersion(): Promise<CollectionSchemaVersion | undefined> {
    if (!this.schemaVersionInitialized) return undefined;
    const client = await this.options.resolveClient();
    const row = (await this.table(client, this.versionTableName)
      .where({ id: 1 })
      .first()) as
      | {
          version: string;
          schema_seq?: number | string;
          schema_changes?: number | string;
        }
      | undefined;
    if (
      !row ||
      row.schema_seq == null ||
      row.schema_changes == null ||
      Number(row.schema_changes) !== 0 ||
      typeof row.version !== 'string' ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(row.version)
    )
      return undefined;
    const sequence = Number(row.schema_seq);
    if (!Number.isSafeInteger(sequence) || sequence < 0) return undefined;
    return { sequence, version: row.version };
  }

  readSchemaNaming(
    version?: CollectionSchemaVersion,
  ): Promise<CollectionMetadataNamingSnapshot> {
    const cached = version && this.namingCache.snapshots.get(version.version);
    return cached ? Promise.resolve(cached) : listMetadataNamingSnapshot(this);
  }

  async changeSchema<T>(operation: () => Promise<T>): Promise<T> {
    await this.initialize();
    if (!this.schemaVersionInitialized) return operation();
    const client = await this.options.resolveClient();
    if ((client as Knex.Transaction).isTransaction) {
      // The version and DDL commit atomically on the supported dialects.
      // Advance first so a failed statement never needs SQL in an aborted trx.
      await this.changeVersion(client);
      return operation();
    }
    await this.updateSchemaChanges(client, 1);
    let result: T;
    try {
      result = await operation();
    } catch (error) {
      // A failed operation may already have committed some of its DDL.
      try {
        await this.updateSchemaChanges(client, -1);
      } catch (notificationError) {
        throw new AggregateError(
          [error, notificationError],
          'Schema change and schema invalidation both failed.',
          { cause: notificationError },
        );
      }
      throw error;
    }
    await this.updateSchemaChanges(client, -1);
    return result;
  }

  private async updateSchemaChanges(
    client: Knex,
    delta: 1 | -1,
  ): Promise<void> {
    const updated = await this.table(client, this.versionTableName)
      .where({ id: 1 })
      .update({
        schema_changes: client.raw('?? + ?', ['schema_changes', delta]),
        schema_seq: client.raw('?? + 1', ['schema_seq']),
        version: randomUUID(),
      });
    if (Number(updated) !== 1)
      throw new Error('Collection Metadata cache version is missing.');
  }

  private async changeVersion(knex: Knex): Promise<void> {
    const updated = await this.table(knex, this.versionTableName)
      .where({ id: 1 })
      .update({
        version: randomUUID(),
        ...(this.schemaVersionInitialized
          ? { schema_seq: knex.raw('?? + 1', ['schema_seq']) }
          : {}),
      });
    if (Number(updated) !== 1)
      throw new Error('Collection Metadata cache version is missing.');
  }

  private invalidateNamingSnapshots(): void {
    this.namingCache.generation += 1;
    this.namingCache.snapshots.clear();
  }

  private async readNamingSnapshot(): Promise<CollectionMetadataNamingSnapshot> {
    await this.initialize();
    if (!this.cacheInitialized) return listMetadataNamingSnapshot(this);
    const client = await this.options.resolveClient();
    if ((client as Knex.Transaction).isTransaction) {
      if (client.client.config.client === 'mssql')
        return listMetadataNamingSnapshot(this);
      // An externally opened transaction may already hold an older read view.
      // Only bindings prepared before BEGIN can safely reuse shared snapshots,
      // and explicit invalidation revokes that permission for the whole tree.
      const generation = this.transactionGeneration;
      if (
        generation !== undefined &&
        generation === this.namingCache.generation
      ) {
        const version = await this.readVersion(client);
        const cached = this.namingCache.snapshots.get(version);
        if (cached && generation === this.namingCache.generation) return cached;
      }
      // Own writes can combine a fresh version row with an older repeatable-read
      // view of other documents. Never publish that view outside the transaction.
      return listMetadataNamingSnapshot(this);
    }
    let snapshot: CollectionMetadataNamingSnapshot = [];
    // Do not publish a snapshot assembled across different committed versions.
    // Under sustained writes, retain the existing uncached listing behavior.
    for (let attempt = 0; attempt < 3; attempt++) {
      const generation = this.namingCache.generation;
      const version = await this.readVersion(client);
      const cached = this.namingCache.snapshots.get(version);
      if (cached) return cached;
      snapshot = await listMetadataNamingSnapshot(this);
      if (
        version === (await this.readVersion(client)) &&
        generation === this.namingCache.generation
      ) {
        this.namingCache.snapshots.set(version, snapshot);
        // Keep both sides of one concurrent edit without retaining every
        // committed version indefinitely.
        if (this.namingCache.snapshots.size > 2) {
          const oldest = this.namingCache.snapshots.keys().next().value;
          if (oldest !== undefined) this.namingCache.snapshots.delete(oldest);
        }
        return snapshot;
      }
    }
    return snapshot;
  }

  private async readVersion(knex: Knex): Promise<string> {
    const row = (await this.table(knex, this.versionTableName)
      .select('version')
      .where({ id: 1 })
      .first()) as { version: string } | undefined;
    if (!row) throw new Error('Collection Metadata cache version is missing.');
    return row.version;
  }

  private async createTables(): Promise<void> {
    validateCollectionMetadataStoreName(this.tableName);
    if (this.options.schema !== undefined) {
      validateCollectionMetadataStoreName(this.options.schema);
    }
    const knex = await this.options.resolveClient();
    if ((knex as Knex.Transaction).isTransaction) {
      // DDL can implicitly commit the caller's work. An already-open
      // transaction may read legacy metadata without upgrading its tables.
      if (!(await this.schema(knex).hasTable(this.tableName))) {
        throw new CollectionMetadataStoreOptionsError(
          'Initialize the database Collection Metadata Store before opening a transaction.',
        );
      }
      this.cacheInitialized =
        (await this.schema(knex).hasTable(this.versionTableName)) &&
        Boolean(
          await this.table(knex, this.versionTableName)
            .where({ id: 1 })
            .first(),
        );
      return;
    }
    await this.createTable();
    const tableName = this.versionTableName;
    if (!(await this.schema(knex).hasTable(tableName))) {
      try {
        await this.schema(knex).createTable(tableName, (table) => {
          table.integer('id').primary();
          table.string('version', 36).notNullable();
        });
      } catch (error) {
        if (!(await this.schema(knex).hasTable(tableName))) throw error;
      }
    }
    if (!(await this.table(knex, tableName).where({ id: 1 }).first())) {
      try {
        // Isolate a concurrent initializer's duplicate INSERT from the
        // subsequent existence check on PostgreSQL.
        await knex.transaction(async (transaction) => {
          await this.table(transaction, tableName).insert({
            id: 1,
            version: randomUUID(),
          });
        });
      } catch (error) {
        if (!(await this.table(knex, tableName).where({ id: 1 }).first()))
          throw error;
      }
    }
    this.cacheInitialized = true;
    const dialect = getDatabaseDriverRuntime(knex)?.dialect;
    const supportsSchemaVersions = dialect
      ? dialect === 'postgres' || dialect === 'sqlite'
      : ['pg', 'better-sqlite3'].includes(knex.client.config.client);
    if (supportsSchemaVersions) {
      await this.ensureVersionColumn(knex, 'schema_seq');
      await this.ensureVersionColumn(knex, 'schema_changes');
      this.schemaVersionInitialized = true;
    }
  }

  private async ensureVersionColumn(knex: Knex, column: string): Promise<void> {
    if (await this.schema(knex).hasColumn(this.versionTableName, column))
      return;
    try {
      await this.schema(knex).alterTable(this.versionTableName, (table) => {
        table.bigInteger(column).notNullable().defaultTo(0);
      });
    } catch (error) {
      if (!(await this.schema(knex).hasColumn(this.versionTableName, column)))
        throw error;
    }
  }

  private async createTable(): Promise<void> {
    const knex = await this.options.resolveClient();
    const tableName = this.tableName;
    if (await this.schema(knex).hasTable(tableName)) return;
    try {
      await this.schema(knex).createTable(tableName, (table) => {
        table.string('name', 191).primary();
        table.text('document').notNullable();
        table.bigInteger('revision').notNullable();
        table.dateTime('created_at').notNullable();
        table.dateTime('updated_at').notNullable();
      });
    } catch (error) {
      if (!(await this.schema(knex).hasTable(tableName))) throw error;
    }
  }

  private table(
    knex: Knex,
    tableName: string = this.tableName,
  ): Knex.QueryBuilder {
    return this.options.schema
      ? knex.withSchema(this.options.schema).table(tableName)
      : knex(tableName);
  }

  private schema(knex: Knex): Knex.SchemaBuilder {
    return this.options.schema
      ? knex.schema.withSchema(this.options.schema)
      : knex.schema;
  }

  private async actualRevision(
    knex: Knex,
    name: string,
  ): Promise<number | null> {
    // Write preconditions need the current row even if a repeatable-read
    // transaction has already established an older document snapshot.
    // The primary key bounds the result to one row. A SQL limit would wrap
    // Oracle's locking SELECT in a subquery, where FOR UPDATE is invalid.
    const [row] = (await this.table(knex)
      .select('revision')
      .where({ name })
      .forUpdate()) as Pick<CollectionMetadataRow, 'revision'>[];
    return row ? parseDatabaseRevision(name, row.revision) : null;
  }

  private fromRow(row: CollectionMetadataRow): StoredCollectionMetadata {
    const parsed =
      typeof row.document === 'string'
        ? (JSON.parse(row.document) as unknown)
        : row.document;
    const document = validateCollectionMetadataDocument(parsed);
    if (document.name !== row.name) {
      throw new Error(
        `Collection Metadata row name "${row.name}" does not match document name "${document.name}".`,
      );
    }
    const revision = parseDatabaseRevision(row.name, row.revision);
    return { document, revision };
  }
}

function validDatabaseRevision(revision: unknown): revision is number {
  return (
    typeof revision === 'number' &&
    Number.isSafeInteger(revision) &&
    revision > 0
  );
}

function validDatabaseUpdateRevision(revision: unknown): revision is number {
  return validDatabaseRevision(revision) && revision < Number.MAX_SAFE_INTEGER;
}

function parseDatabaseRevision(name: string, input: string | number): number {
  const revision = Number(input);
  if (!validDatabaseRevision(revision)) {
    throw new Error(
      `Collection Metadata row "${name}" has invalid revision "${String(input)}".`,
    );
  }
  return revision;
}
