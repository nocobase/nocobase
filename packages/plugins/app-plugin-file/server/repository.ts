import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import {
  CollectionResolutionError,
  type CollectionMetadataStore,
  type CollectionMetadataStoreConfig,
  type DatabaseConnection,
  type DatabaseManager,
  type Repository,
  type RepositoryPolicy,
  type RepositoryQuery,
  type ScopedRepository,
} from '@nocobase/db';
import type { driveManagerToken } from '@nocobase/app-server/drive';
import {
  signedUrlsForceDisposition,
  type NocoBaseDriveDisk,
} from '@nocobase/drive';
import type { ServiceToken } from '@nocobase/service-provider';
import type {
  FileRecord,
  UploadOneInput,
  UploadManyInput,
  UploadOneResult,
  UploadManyResult,
} from '../shared/types.js';
import type {
  FileUsageDescription,
  FileUsageStats,
} from '../shared/storage.js';
import { listCollectionMetadata } from './collection-metadata.js';
import {
  FileUsageRegistry,
  type FileUsageConfig,
  type FileUsageDefinition,
} from './usages.js';

// Resolve the Drive type through the application peer that owns the service.
type AppDriveManager =
  typeof driveManagerToken extends ServiceToken<infer T> ? T : never;

export interface FileRepositoryOptions {
  readonly connection?: string;
  /** Enclose file rows in the caller's transaction; remove uploaded objects on rollback. */
  readonly transaction?: DatabaseConnection;
  readonly disk: string;
  /** Static server-owned object directory; defaults to `objects`, `''` selects the disk root. */
  readonly storagePrefix?: string;
  readonly accessPath: string;
  /**
   * The exposure's Policy, already resolved for this request's principal. The
   * Repository is bound to what {@link uploadPolicy} derives from it.
   */
  readonly policy: RepositoryPolicy;
}
export interface FileOperations {
  validateCollection(): Promise<void>;
  uploadOne(input: UploadOneInput): Promise<UploadOneResult>;
  uploadMany(input: UploadManyInput): Promise<UploadManyResult>;
  getUrl(record: Pick<FileRecord, 'id' | 'ext'>): string;
  /**
   * A public URL for a public object, else a five-minute signed URL that asks the storage to download the file under
   * its `filename` (the key's last segment when the record carries none). Only S3 and OSS honor that request; a public
   * URL serves whatever headers the object was stored with.
   */
  getStorageUrl(
    record: Pick<FileRecord, 'disk' | 'key'> &
      Partial<Pick<FileRecord, 'filename'>>,
  ): Promise<string>;
  /**
   * A five-minute signed URL whose response the storage itself sends as `Content-Disposition: attachment`, or `null`
   * when the record's disk cannot guarantee that, such as a local disk, a custom driver or a public URL. The content
   * route redirects only to such a URL and streams everything else itself.
   */
  getDownloadUrl(
    record: Pick<FileRecord, 'disk' | 'key' | 'filename'>,
  ): Promise<string | null>;
  /** Whether a disk is object storage (S3 or OSS), where opening a missing object fails at once and costs a request. */
  isRemoteDisk(disk: string): boolean;
}
export type ServerFileRepository = Repository<FileRecord> & FileOperations;

/**
 * The columns a file Collection must provide, which are also the columns
 * `store()` composes for every upload.
 *
 * A migration should index `disk`, and `(disk, key)` once the Collection is
 * large: the file storage page groups records by disk, and an upload that
 * cannot confirm its commit looks objects up by both.
 *
 * Exported so application code that selects or validates file records can
 * reference the contract instead of repeating it. A migration must still spell
 * its columns out: it is a historical record, and importing this list would let
 * a later release silently change what an already applied migration declares.
 */
export const FILE_COLUMNS = [
  'id',
  'disk',
  'key',
  'filename',
  'ext',
  'mimeType',
  'size',
  'createdAt',
  'updatedAt',
] as const;

/** One of the {@link FILE_COLUMNS} a file Collection must provide. */
export type FileColumn = (typeof FILE_COLUMNS)[number];

/**
 * The Policy the upload path binds, derived from the exposure's own.
 *
 * It is derived rather than used as it stands because an upload supplies no
 * caller fields at all — `store()` composes every value — so a field allowlist
 * has nothing to constrain here and the plugin substitutes its own columns.
 * What is inherited is exactly the two dimensions that do not describe caller
 * input: which rows this principal may produce (`scope`), and what the server
 * stamps onto them (`defaults`). A `create` that is `false` stays `false`, so
 * an exposure that forbids creating rows forbids uploading them too.
 *
 * This is the only place a Policy is widened, and the reason is specific to
 * this path. It licenses nothing elsewhere.
 */
export function uploadPolicy(base: RepositoryPolicy): RepositoryPolicy {
  const create =
    base.create === true || base.create === false
      ? base.create
      : {
          scope: base.create.scope,
          defaults: base.create.defaults,
          fields: FILE_COLUMNS,
          relations: {},
        };
  // `read` serves this path's own returning record and the public byte route,
  // both of which need every column. `update` and `delete` never run here.
  return {
    create,
    read: { scope: true, fields: FILE_COLUMNS, relations: {} },
    update: false,
    delete: false,
  };
}

export class FileRepositoryError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'FileRepositoryError';
  }
}

export function normalizeAccessPath(value: string): string {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+$/.test(value))
    throw new Error(
      'accessPath must be an absolute application path with literal segments and no trailing slash.',
    );
  return value;
}

export function normalizeStoragePrefix(value: string = 'objects'): string {
  // Reject controls before trimming so line breaks and tabs never disappear silently.
  if (
    typeof value !== 'string' ||
    // eslint-disable-next-line no-control-regex -- Reject controls in trusted storage configuration too.
    /[\u0000-\u001f\u007f-\u009f]/.test(value)
  )
    throw new Error(
      'storagePrefix must be a string without control characters.',
    );
  const segments = value.trim().split('/').filter(Boolean);
  if (
    segments.some(
      (segment) =>
        !/^[a-zA-Z0-9._-]+$/.test(segment) ||
        segment === '.' ||
        segment === '..',
    )
  )
    throw new Error(
      'storagePrefix directory segments must contain only ASCII letters, digits, dots, underscores or hyphens; dot path segments are forbidden.',
    );
  return segments.join('/');
}

/** A file Collection holding at least one record on a local (`fs`) disk. */
export interface LocalDiskCollection {
  /** The database connection that holds the Collection. */
  readonly connection: string;
  readonly collection: string;
}

/** Which file Collections keep objects on a disk only this host can read. */
export interface LocalDiskUsage {
  /** The Drive's default disk stores objects on this host's file system. */
  readonly defaultDiskIsLocal: boolean;
  /** File Collections holding at least one record on a local disk. */
  readonly collections: readonly LocalDiskCollection[];
  /** Connections whose Collections could not be read, so their files are of unknown location. */
  readonly uncheckedConnections: readonly string[];
}

/** The part of the Drive configuration {@link ServerFileRepositoryManager.localDiskUsage} reads. */
export interface FileDriveConfig {
  readonly default: string;
  readonly disks: Readonly<Record<string, unknown>>;
}

/** The part of the database configuration that names its connections. */
interface DatabaseConnectionsConfig {
  readonly default?: unknown;
  readonly connections?: Readonly<
    Record<string, { readonly metadataStore?: MetadataStore }>
  >;
  readonly metadataStore?: MetadataStore;
}

type MetadataStore = CollectionMetadataStore | CollectionMetadataStoreConfig;

/** The configured connection names, the default first, so every connection's file Collections are checked. */
function configuredConnections(
  database: DatabaseConnectionsConfig | undefined,
): string[] | undefined {
  const names = Object.keys(database?.connections ?? {});
  if (names.length === 0) return undefined;
  const first =
    typeof database?.default === 'string' ? database.default : undefined;
  return first && names.includes(first)
    ? [first, ...names.filter((name) => name !== first)]
    : names;
}

function isMissingCollection(error: unknown, collection: string): boolean {
  if (
    !(error instanceof CollectionResolutionError) ||
    error.issues.length !== 1
  )
    return false;
  const [issue] = error.issues;
  return (
    issue.code === 'COLLECTION_SCHEMA_DRIFT' &&
    issue.path.length === 2 &&
    issue.path[0] === 'metadata' &&
    issue.path[1] === collection &&
    issue.message.startsWith(
      `Metadata Collection "${collection}" maps to missing physical table `,
    )
  );
}

async function usesLocalDisk(
  connection: DatabaseConnection,
  collection: string,
  local: readonly string[],
): Promise<boolean> {
  const definition = await connection.collections
    .get(collection)
    .catch((error: unknown) => {
      if (isMissingCollection(error, collection)) return undefined;
      throw error;
    });
  if (!definition || (definition.kind ?? 'table') !== 'table') return false;

  try {
    return await connection.repository<FileRecord>(collection).exists({
      filter: (f) => f.or(local.map((disk) => f.string('disk').eq(disk))),
    });
  } catch (error) {
    // The definition may still be cached after the physical table was dropped.
    const current = await connection.collections
      .refresh(collection)
      .catch((refreshError: unknown) => {
        if (isMissingCollection(refreshError, collection)) return undefined;
        throw refreshError;
      });
    if (!current) return false;
    throw error;
  }
}

export class ServerFileRepositoryManager {
  private readonly usages = new FileUsageRegistry();
  private readonly driveSource: AppDriveManager | (() => AppDriveManager);

  constructor(
    private readonly database: DatabaseManager,
    /**
     * Drive, or a function returning it. A function defers creating Drive to the first file operation, so declaring
     * usages and reading the file storage page keep working when Drive cannot be created, such as when the default
     * disk is an S3 disk without a bucket.
     */
    drive: AppDriveManager | (() => AppDriveManager),
    /** The application's configuration, which resolves the disk a feature follows. */
    private readonly config?: FileUsageConfig | undefined,
  ) {
    this.driveSource = drive;
  }

  private get drive(): AppDriveManager {
    return typeof this.driveSource === 'function'
      ? this.driveSource()
      : this.driveSource;
  }

  /**
   * Declares a feature that stores files: its Collection, the disk it stores new files on and how its files are
   * downloaded. The file storage settings page lists every declared feature. Declare it from a service provider's
   * `boot()`; `defineFileRepositoryApiRoutes` declares each exposure itself.
   */
  registerUsage(definition: FileUsageDefinition): void {
    this.usages.register(definition);
  }

  /**
   * Every declared feature with the disk it stores new files on now, such as a cluster check looking for features
   * that keep files on a local disk. Without any, new files go to the default disk.
   */
  describeUsages(): FileUsageDescription[] {
    return this.usages.describe(this.config);
  }

  /**
   * Counts a declared feature's file records and sums their sizes per disk, in one grouped query, from its Collection's
   * `disk` and `size` columns. Records without a disk are left out. `files` and `bytes` cover `usage.disk` when it is given and the whole Collection otherwise.
   */
  async usageStats(
    usage: Pick<FileUsageDefinition, 'collection' | 'connection'> & {
      readonly disk?: string;
    },
  ): Promise<FileUsageStats> {
    const groups = await this.database
      .repository<FileRecord>(usage.collection, usage.connection)
      .groupBy({
        by: ['disk'],
        aggregate: (a) => ({ files: a.count(), bytes: a.sum('size') }),
      });
    const disks = groups
      .filter((group) => group.disk !== null)
      .map((group) => ({
        disk: String(group.disk),
        files: toCount(group.files),
        bytes: toCount(group.bytes),
      }))
      .sort((a, b) => a.disk.localeCompare(b.disk));
    const counted = disks.filter(
      (item) => usage.disk === undefined || item.disk === usage.disk,
    );
    return {
      files: counted.reduce((sum, item) => sum + item.files, 0),
      bytes: counted.reduce((sum, item) => sum + item.bytes, 0),
      disks,
    };
  }

  /** The object keys of up to `limit` files a declared feature keeps on a disk. */
  async sampleKeys(
    usageId: string,
    disk: string,
    limit: number,
  ): Promise<string[]> {
    const usage = this.usages.list().find((item) => item.id === usageId);
    if (!usage) return [];
    const { field, prefix = '' } = usage.objectKey ?? { field: 'key' };
    const records = await this.database
      .repository<Record<string, unknown>>(usage.collection, usage.connection)
      .findMany({
        filter: (f) => f.string('disk').eq(disk),
        select: (s) => s.fields(field),
        limit,
      });
    return records.flatMap((record) => {
      const key = record[field];
      return typeof key === 'string' && key ? [prefix + key] : [];
    });
  }

  /**
   * Reports which file Collections keep objects on a local file-system disk, which other instances of the application
   * cannot read. Migration metadata identifies file Collections by their field layout.
   * Disks are identified by name and driver only; their locations and credentials are never read. A connection that
   * cannot be read is listed in `uncheckedConnections` instead of failing the whole report.
   */
  async localDiskUsage(): Promise<LocalDiskUsage> {
    const driveConfig = this.config?.get<FileDriveConfig>('drive');
    const disks = driveConfig?.disks ?? {};
    const local = Object.keys(disks).filter((name) => {
      const disk = disks[name];
      return (
        typeof disk === 'object' &&
        disk !== null &&
        (disk as { driver?: unknown }).driver === 'fs'
      );
    });
    const defaultDiskIsLocal =
      driveConfig !== undefined && local.includes(driveConfig.default);
    const collections: LocalDiskCollection[] = [];
    const uncheckedConnections: string[] = [];
    if (local.length === 0)
      return { defaultDiskIsLocal, collections, uncheckedConnections };
    const database = this.config?.get<DatabaseConnectionsConfig>('database');
    const connectionNames = configuredConnections(database);
    const names = connectionNames?.length ? connectionNames : [undefined];
    for (const name of names) {
      let connection: DatabaseConnection | undefined;
      try {
        connection = this.database.connection(name);
        const store =
          database?.connections?.[connection.name]?.metadataStore ??
          database?.metadataStore;
        for await (const { name: collection, fields } of listCollectionMetadata(
          connection,
          store,
        )) {
          if (
            !fields ||
            !FILE_COLUMNS.every((column) => Object.hasOwn(fields, column))
          )
            continue;
          if (await usesLocalDisk(connection, collection, local))
            collections.push({ connection: connection.name, collection });
        }
      } catch {
        uncheckedConnections.push(connection?.name ?? name ?? 'default');
      }
    }
    collections.sort(
      (a, b) =>
        a.connection.localeCompare(b.connection) ||
        a.collection.localeCompare(b.collection),
    );
    return { defaultDiskIsLocal, collections, uncheckedConnections };
  }

  repository(
    collection: string,
    options: FileRepositoryOptions,
  ): ServerFileRepository {
    if (!collection || !options.disk)
      throw new Error('collection and disk are required.');
    const accessPath = normalizeAccessPath(options.accessPath);
    const storagePrefix = normalizeStoragePrefix(options.storagePrefix);
    const connection =
      options.transaction ?? this.database.connection(options.connection);
    const repository = options.transaction
      ? options.transaction.repository<FileRecord>(collection)
      : this.database.repository<FileRecord>(collection, options.connection);
    // Only the upload path is bound. The Repository this manager hands back is
    // the plugin's server-side API, used by application code that is already
    // trusted the way a `db.repository()` call is; binding it would restrict
    // that instead of the HTTP surface this Policy describes. The cast undoes
    // the `Partial` a bound Policy degrades to, which is the right default and
    // wrong here: the derived Policy reads every column the contract requires.
    const writable = repository.withPolicy(
      uploadPolicy(options.policy),
    ) as ScopedRepository<FileRecord>;
    const validateCollection = async (): Promise<void> => {
      const definition = await connection.collections.get(collection);
      const fail = (field: string, reason: string): never => {
        throw new FileRepositoryError(
          'INVALID_FILE_COLLECTION',
          `Collection "${collection}", field "${field}": ${reason}.`,
        );
      };
      if (!definition) fail('*', 'collection does not exist');
      const fields = definition?.fields ?? [];
      const columnTypes: Record<FileColumn, string[]> = {
        id: ['uuid', 'string', 'char', 'text'],
        disk: ['string', 'char', 'text'],
        key: ['string', 'char', 'text'],
        filename: ['string', 'char', 'text'],
        ext: ['string', 'char', 'text'],
        mimeType: ['string', 'char', 'text'],
        size: ['integer', 'bigInt'],
        createdAt: ['datetime', 'datetimeTz'],
        updatedAt: ['datetime', 'datetimeTz'],
      };
      for (const [name, types] of Object.entries(columnTypes)) {
        const field = fields.find((item) => item.name === name);
        if (!field || !types.includes(field.type))
          fail(name, `requires ${types.join(' or ')}`);
        if (name === 'id' && field?.autoIncrement)
          fail(name, 'must accept a server-generated UUID');
        if (name === 'id' && field?.length !== undefined && field.length < 36)
          fail(name, 'must hold a UUID');
      }
      const primary =
        definition?.constraints
          ?.filter((item) => item.type === 'primary')
          .flatMap((item) => item.fields) ?? [];
      const keys = new Set([
        ...primary,
        ...fields.filter((item) => item.primaryKey).map((item) => item.name),
      ]);
      if (keys.size !== 1 || !keys.has('id'))
        fail('id', 'must be the sole primary key');
    };
    const getUrl = (record: Pick<FileRecord, 'id' | 'ext'>): string =>
      `${accessPath}/${encodeURIComponent(record.id)}${record.ext ? `.${encodeURIComponent(record.ext)}` : ''}`;
    // An upload keeps the disk it started with, so a configuration change meanwhile neither cuts it off nor sends its
    // cleanup to another storage.
    const store = async (
      disk: NocoBaseDriveDisk,
      file: File,
      owned: string[],
    ): Promise<FileRecord> => {
      const id = randomUUID();
      const filename = sanitizeFilename(file.name);
      const suffix =
        filename.lastIndexOf('.') > 0
          ? filename.slice(filename.lastIndexOf('.') + 1).toLowerCase()
          : '';
      const ext = /^[a-z0-9]{1,32}$/.test(suffix) ? suffix : '';
      const key = objectKey(storagePrefix, { id, ext });
      const mimeType = validMime(file.type);
      owned.push(key); // A failed put may have left a partial object.
      // Stored with the object, so a storage URL that serves it directly, public or signed, downloads it as the
      // content route does instead of rendering it on the storage's origin.
      await disk.putStream(
        key,
        Readable.fromWeb(file.stream() as NodeReadableStream<Uint8Array>),
        {
          contentType: mimeType,
          contentLength: file.size,
          contentDisposition: attachmentDisposition(filename),
        },
      );
      const metadata = await disk.getMetaData(key);
      if (
        !Number.isSafeInteger(metadata.contentLength) ||
        metadata.contentLength < 0 ||
        metadata.contentLength !== file.size
      )
        throw new FileRepositoryError(
          'INVALID_FILE_METADATA',
          'Stored file size does not match the uploaded file.',
        );
      const now = new Date().toISOString();
      const definition = await connection.collections.get(collection);
      const timestamp = (name: string): string =>
        definition?.fields?.find((field) => field.name === name)?.type ===
        'datetime'
          ? now.slice(0, -1)
          : now;
      return {
        id,
        disk: options.disk,
        key,
        filename,
        ext,
        mimeType: validMime(metadata.contentType ?? mimeType),
        size: metadata.contentLength,
        createdAt: timestamp('createdAt'),
        updatedAt: timestamp('updatedAt'),
      };
    };
    const compensate = async (
      disk: NocoBaseDriveDisk | undefined,
      keys: string[],
      cause: unknown,
      databaseAttempted: boolean,
    ): Promise<never> => {
      // The caller must let its transaction roll back; its callback owns object cleanup too.
      if (options.transaction) throw cause;
      if (databaseAttempted) {
        // A lost commit acknowledgement must never delete an object a record now owns.
        try {
          const committed = await Promise.all(
            keys.map((key) =>
              repository.exists({ filter: { key, disk: options.disk } }),
            ),
          );
          keys = keys.filter((_key, index) => !committed[index]);
        } catch (verificationError) {
          throw new FileRepositoryError(
            'FILE_COMMIT_UNCERTAIN',
            'Could not verify database commit; uploaded objects were retained for reconciliation.',
            { cause: new AggregateError([cause, verificationError]) },
          );
        }
      }
      const results = await Promise.allSettled(
        keys.map((key) => disk!.delete(key)),
      );
      const failures = results.filter((result) => result.status === 'rejected');
      if (failures.length)
        throw new FileRepositoryError(
          'FILE_CLEANUP_FAILED',
          'Upload failed and some objects could not be removed.',
          {
            cause: new AggregateError([
              cause,
              ...failures.map((result) => result.reason as unknown),
            ]),
          },
        );
      throw cause;
    };
    const cleanAfterRollback = async (
      disk: NocoBaseDriveDisk | undefined,
      owned: readonly string[],
    ): Promise<void> => {
      // Verify through the root connection: a lost commit acknowledgement must retain committed objects.
      const committed = this.database.repository<FileRecord>(
        collection,
        connection.name,
      );
      // Every key is tried even when one fails, so a single storage error never leaves the rest behind.
      const results = await Promise.allSettled(
        owned.map(async (key) => {
          if (
            !(await committed.exists({ filter: { key, disk: options.disk } }))
          )
            await disk!.delete(key);
        }),
      );
      const failures = results.flatMap((result) =>
        result.status === 'rejected' ? [result.reason as unknown] : [],
      );
      if (failures.length)
        throw new FileRepositoryError(
          'FILE_CLEANUP_FAILED',
          'Some objects of a rolled back upload could not be removed.',
          { cause: new AggregateError(failures) },
        );
    };
    const operations: FileOperations = {
      validateCollection,
      getUrl,
      getStorageUrl: async (record) => {
        const disk = await this.drive.useRecorded(record.disk);
        return storageUrl(async () =>
          (await disk.getVisibility(record.key)) === 'public'
            ? disk.getUrl(record.key)
            : disk.getSignedUrl(record.key, signedDownload(record)),
        );
      },
      getDownloadUrl: async (record) => {
        const disk = await this.drive.useRecorded(record.disk);
        if (!signedUrlsForceDisposition(disk.driver)) return null;
        // A signed request works whatever the object's ACL, so no visibility lookup is needed, and objects stored
        // before their disposition was, or by another writer, still download.
        return storageUrl(() =>
          disk.getSignedUrl(record.key, signedDownload(record)),
        );
      },
      isRemoteDisk: (name) => {
        const driver = this.drive.use(name).driver;
        return signedUrlsForceDisposition(driver);
      },
      uploadOne: async ({ file }) => {
        await validateCollection();
        if (!(file instanceof File))
          throw new FileRepositoryError(
            'INVALID_FILE',
            'Exactly one File is required.',
          );
        const owned: string[] = [];
        let disk: NocoBaseDriveDisk | undefined;
        options.transaction?.afterRollback(async () => {
          await cleanAfterRollback(disk, owned);
        });
        let result: UploadOneResult;
        let databaseAttempted = false;
        try {
          disk = this.drive.use(options.disk);
          const values = await store(disk, file, owned);
          databaseAttempted = true;
          result = await writable.createOne({ values });
        } catch (cause) {
          return compensate(disk, owned, cause, databaseAttempted);
        }
        return {
          ...result,
          record: {
            ...normalizeFileRecord(result.record),
            contentUrl: getUrl(result.record),
          },
        };
      },
      uploadMany: async ({ files }) => {
        await validateCollection();
        if (
          !Array.isArray(files) ||
          !files.length ||
          !files.every((file) => file instanceof File)
        )
          throw new FileRepositoryError(
            'INVALID_FILES',
            'At least one File is required.',
          );
        const owned: string[] = [];
        let disk: NocoBaseDriveDisk | undefined;
        options.transaction?.afterRollback(async () => {
          await cleanAfterRollback(disk, owned);
        });
        let result: UploadManyResult;
        let databaseAttempted = false;
        try {
          disk = this.drive.use(options.disk);
          const values: FileRecord[] = [];
          for (const file of files) values.push(await store(disk, file, owned));
          databaseAttempted = true;
          result = await writable.createMany({
            values: values as [FileRecord, ...FileRecord[]],
            select: (s) => s.fields(...FILE_COLUMNS),
          });
        } catch (cause) {
          return compensate(disk, owned, cause, databaseAttempted);
        }
        return {
          ...result,
          records: result.records.map((record) => ({
            ...normalizeFileRecord(record),
            contentUrl: getUrl(record),
          })),
        };
      },
    };
    // Preserve Repository overloads, lazy queries and async iteration at the composition boundary.
    return new Proxy(repository, {
      get(target, property, receiver): unknown {
        if (Object.hasOwn(operations, property))
          return Reflect.get(operations, property);
        const method: unknown = Reflect.get(target, property, receiver);
        if (typeof method !== 'function') return method;
        if (property === 'findMany')
          return (...args: unknown[]) =>
            guardedQuery(
              () =>
                Reflect.apply(
                  method,
                  target,
                  args,
                ) as RepositoryQuery<FileRecord>,
              validateCollection,
            );
        return async (...args: unknown[]): Promise<unknown> => {
          await validateCollection();
          const result: unknown = await Reflect.apply(method, target, args);
          switch (property) {
            case 'findOne':
            case 'createOne':
            case 'createMany':
            case 'updateOne':
            case 'updateMany':
            case 'upsertOne':
            case 'deleteOne':
            case 'deleteMany':
              return normalizeFileResult(result, property !== 'findOne');
            default:
              return result;
          }
        };
      },
    }) as ServerFileRepository;
  }
}

export function normalizeFileRecord<T extends object>(record: T): T {
  if (!('size' in record)) return record;
  const value: unknown = record.size;
  const size =
    typeof value === 'number'
      ? value
      : typeof value === 'bigint' ||
          (typeof value === 'string' && /^\d+$/.test(value))
        ? Number(value)
        : NaN;
  if (!Number.isSafeInteger(size) || size < 0)
    throw new FileRepositoryError(
      'INVALID_FILE_METADATA',
      'File size must be a non-negative safe integer.',
    );
  return { ...record, size };
}

function normalizeFileResult(
  value: unknown,
  mutationResult: boolean = false,
): unknown {
  if (Array.isArray(value))
    return value.map((record) => normalizeFileResult(record));
  if (!value || typeof value !== 'object') return value;
  // Only mutation responses wrap records; collections may use these field names.
  if (mutationResult && 'record' in value)
    return { ...value, record: normalizeFileResult(value.record) };
  if (mutationResult && 'records' in value)
    return { ...value, records: normalizeFileResult(value.records) };
  return normalizeFileRecord(value);
}

/** The key an upload stores a record's object under: `<storagePrefix>/<id>.<ext>`, or `<id>.<ext>` at the root. */
export function objectKey(
  storagePrefix: string,
  record: Pick<FileRecord, 'id' | 'ext'>,
): string {
  const basename = `${record.id}${record.ext ? `.${record.ext}` : ''}`;
  return storagePrefix ? `${storagePrefix}/${basename}` : basename;
}

/** The longest stored filename, in characters; longer names keep their extension and lose the end of their stem. */
export const MAX_FILENAME_LENGTH = 255;

/**
 * An untrusted client filename made safe to store and to put in a header: no client path, no control characters
 * (C0, DEL and C1), no bidirectional overrides that make `evil\u202Efdp.exe` read as `evilexe.pdf`, NFC, and at most
 * {@link MAX_FILENAME_LENGTH} characters so a `Content-Disposition` header stays well under proxy header limits.
 */
export function sanitizeFilename(name: string): string {
  const cleaned = (
    Buffer.from(name).toString('utf8').split(/[\\/]/).pop() ?? ''
  )
    .normalize('NFC')
    .replace(
      // eslint-disable-next-line no-control-regex -- Strip controls and bidirectional formatting from an untrusted filename.
      /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,
      '',
    )
    .trim();
  const characters = [...cleaned];
  if (characters.length <= MAX_FILENAME_LENGTH) return cleaned || 'file';
  const dot = cleaned.lastIndexOf('.');
  const extension =
    dot > 0 && cleaned.length - dot <= 33 ? [...cleaned.slice(dot)] : [];
  return (
    characters
      .slice(0, characters.length - extension.length)
      .slice(0, MAX_FILENAME_LENGTH - extension.length)
      .join('')
      .trimEnd() + extension.join('')
  );
}

/** `attachment` with the RFC 5987 encoded filename, the same header every download of a stored file carries. */
export function attachmentDisposition(filename: string): string {
  return `attachment; filename*=UTF-8''${encodeURIComponent(sanitizeFilename(filename)).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)}`;
}

/** The signed URL options that make the storage answer as an attachment under the record's name. */
function signedDownload(
  record: Pick<FileRecord, 'key'> & Partial<Pick<FileRecord, 'filename'>>,
): { expiresIn: string; contentDisposition: string } {
  return {
    expiresIn: '5 mins',
    contentDisposition: attachmentDisposition(
      typeof record.filename === 'string' && record.filename
        ? record.filename
        : (record.key.split('/').pop() ?? 'file'),
    ),
  };
}

/** A storage URL the content route may redirect to: absolute HTTP(S) or root-relative, never protocol-relative. */
async function storageUrl(create: () => Promise<string>): Promise<string> {
  try {
    const url = await create();
    if (
      !url ||
      (!url.startsWith('/') && !/^https?:\/\//i.test(url)) ||
      url.startsWith('//')
    )
      throw new Error('Unsupported storage URL.');
    return url;
  } catch (cause) {
    throw new FileRepositoryError(
      'STORAGE_URL_UNAVAILABLE',
      'The file disk cannot generate a storage URL.',
      { cause },
    );
  }
}

export function validMime(value: string): string {
  return /^[a-zA-Z0-9!#$&^_.+-]+\/[a-zA-Z0-9!#$&^_.+-]+$/.test(value)
    ? value.toLowerCase()
    : 'application/octet-stream';
}

function guardedQuery<T extends object>(
  create: () => RepositoryQuery<T>,
  validate: () => Promise<void>,
): RepositoryQuery<T> {
  let query: RepositoryQuery<T> | undefined;
  const get = (): RepositoryQuery<T> => (query ??= create());
  const run = async (): Promise<T[]> => {
    await validate();
    return (await get()).map(normalizeFileRecord);
  };
  return {
    then: (yes, no) => run().then(yes, no),
    catch: (no) => run().catch(no),
    finally: (callback) => run().finally(callback),
    async *[Symbol.asyncIterator]() {
      await validate();
      for await (const record of get()) yield normalizeFileRecord(record);
    },
  };
}

/** Aggregates answer numbers, numeric strings or bigints depending on the dialect; an empty sum is null. */
function toCount(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0)
    throw new Error('The aggregate returned an invalid count.');
  return number;
}
