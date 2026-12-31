import { Readable } from 'node:stream';
import {
  ApiError,
  appErrorDomain,
  defineApiRoutes,
  defineRootRoutes,
  defineRepositoryApiRoutes,
  apiErrorHandler,
  apiErrorResponse,
  apiErrorResponses,
  dataResponse,
  describeRoute,
  type ApiErrorStatus,
  type AppRouteContribution,
  type RepositoryApiActions,
} from '@nocobase/app-server/router';
import { driveManagerToken } from '@nocobase/app-server/drive';
import {
  addBasePathToLocation,
  joinBasePath,
} from '@nocobase/app-server/support';
import type { RepositoryPolicy } from '@nocobase/db';
import type { ServiceContainer } from '@nocobase/service-provider';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { limitBytes } from '../shared/upload-limits.js';
import {
  attachmentDisposition,
  FileRepositoryError,
  normalizeAccessPath,
  objectKey,
  normalizeStoragePrefix,
  normalizeFileRecord,
  validMime,
  type ServerFileRepository,
} from './repository.js';
import {
  contentUrlSchema,
  uploadManyBodySchema,
  uploadManyResultSchema,
  uploadOneBodySchema,
  uploadOneResultSchema,
} from './schemas.js';
import { guardMultipart, multipartBoundary } from './multipart-guard.js';
import { serverFileRepositoryManagerToken } from './token.js';
import { fileTooLarge } from './upload-limits.js';

export interface FileRepositoryApiActions extends RepositoryApiActions {
  /**
   * `maxSize` is the largest file in bytes; omitted, the disk's `drive.disks.<disk>.maxFileSizeMb` applies. The body
   * may hold that file plus the multipart envelope.
   */
  readonly uploadOne?: { readonly maxSize?: number };
  /**
   * `maxSize` is the largest file in bytes; omitted, the disk's `drive.disks.<disk>.maxFileSizeMb` applies. `maxFiles`
   * caps how many files one request carries; it defaults to {@link DEFAULT_UPLOAD_MANY_MAX_FILES}. The body may hold
   * `maxFiles` files of the largest size plus the multipart envelope.
   */
  readonly uploadMany?: {
    readonly maxSize?: number;
    readonly maxFiles?: number;
  };
}

/** How many files one `uploadMany` request may carry when the exposure does not say. */
export const DEFAULT_UPLOAD_MANY_MAX_FILES = 20;
/** Room for one multipart part's boundary and headers, such as a long file name, on top of its bytes. */
const MULTIPART_PART_OVERHEAD = 16 * 1024;
export interface FileRepositoryApiExposure<P = unknown> {
  readonly name: string;
  readonly collection?: string;
  readonly connection?: string;
  readonly disk: string;
  /** Static server-owned object directory; defaults to `objects`, `''` selects the disk root. */
  readonly storagePrefix?: string;
  readonly accessPath?: string;
  readonly accessMode?: 'stream' | 'redirect';
  /**
   * The Policy every action of this exposure runs under, including uploads.
   *
   * `uploadOne` and `uploadMany` do not go through `defineRepositoryApiRoutes`
   * — they compose their own values and call the Repository directly — so what
   * they bind is derived from this one: the `create` scope and defaults are
   * inherited, and the field allowlist is replaced by the file columns, which
   * is the only thing a caller cannot influence here. See `uploadPolicy`.
   *
   * The public byte route under `accessPath` is the deliberate exception. It
   * serves anyone holding the UUID, has no authentication of its own, and is
   * unaffected by this Policy.
   */
  readonly policy: RepositoryPolicy | ((principal: P) => RepositoryPolicy);
  readonly actions: FileRepositoryApiActions;
}
export interface FileRepositoryRoutesApplication {
  readonly container: ServiceContainer;
  readonly publicBasePath?: string;
}
export interface DefineFileRepositoryApiRoutesOptions<P = unknown> {
  readonly repositories: readonly FileRepositoryApiExposure<P>[];
  /** Resolve the principal a Policy function receives. See `app-server`. */
  readonly principal?: (context: Context) => P | Promise<P>;
}

/**
 * The base Policy for the paths that neither write nor scope what they read:
 * the public byte route, and the middleware that decorates a CRUD response
 * with a content URL.
 *
 * `uploadPolicy` reads every file column whatever base it is handed, and none
 * of these paths writes, so granting nothing is the honest base. It also keeps
 * the application's principal resolver from running a second time on a request
 * the CRUD routes have already resolved it for.
 */
const unwritablePolicy: RepositoryPolicy = {
  read: false,
  create: false,
  update: false,
  delete: false,
};

/** Public first-version routes. Authentication and authorization are application-owned. */
export function defineFileRepositoryApiRoutes<P = unknown>(
  options: DefineFileRepositoryApiRoutesOptions<P>,
): readonly AppRouteContribution<FileRepositoryRoutesApplication>[] {
  const paths: string[] = [];
  const entries = options.repositories.map((entry) => {
    const storagePrefix = normalizeStoragePrefix(entry.storagePrefix);
    const accessPath = normalizeAccessPath(
      entry.accessPath ?? `/uploads/${entry.name}`,
    );
    if (
      paths.some(
        (path) =>
          path === accessPath ||
          path.startsWith(`${accessPath}/`) ||
          accessPath.startsWith(`${path}/`),
      )
    )
      throw new Error(`Conflicting file accessPath: ${accessPath}`);
    paths.push(accessPath);
    if (!entry.disk) throw new Error('File repository disk is required.');
    if (
      entry.accessMode !== undefined &&
      !['stream', 'redirect'].includes(entry.accessMode)
    )
      throw new Error('Invalid file accessMode.');
    const { uploadOne, uploadMany, ...actions } = entry.actions;
    for (const [upload, allowed] of [
      [uploadOne, ['maxSize']],
      [uploadMany, ['maxSize', 'maxFiles']],
    ] as const) {
      if (upload === undefined) continue;
      if (
        !upload ||
        typeof upload !== 'object' ||
        Object.keys(upload).some(
          (key) => !(allowed as readonly string[]).includes(key),
        )
      )
        throw new Error('Invalid upload action configuration.');
      for (const key of allowed) {
        const value = (upload as Record<string, unknown>)[key];
        if (
          value !== undefined &&
          (!Number.isSafeInteger(value) || (value as number) <= 0)
        )
          throw new Error(`${key} must be a positive safe integer.`);
      }
    }
    return {
      ...entry,
      storagePrefix,
      accessPath,
      actions,
      uploadOne,
      uploadMany,
    };
  });
  const crud = defineRepositoryApiRoutes<P>({
    principal: options.principal,
    repositories: entries.map(
      ({ name, collection, connection, policy, actions }) => ({
        name,
        collection,
        connection,
        policy,
        actions,
        // Added by the decoration middleware below to every record these endpoints return.
        computedFields: { contentUrl: contentUrlSchema },
      }),
    ),
  });
  const resolve = (
    app: FileRepositoryRoutesApplication,
    entry: (typeof entries)[number],
    policy: RepositoryPolicy,
  ): ServerFileRepository =>
    app.container
      .resolve(serverFileRepositoryManagerToken)
      .repository(entry.collection ?? entry.name, {
        connection: entry.connection,
        disk: entry.disk,
        storagePrefix: entry.storagePrefix,
        accessPath: entry.accessPath,
        policy,
      });
  const urlFor =
    (app: FileRepositoryRoutesApplication, files: ServerFileRepository) =>
    (record: { id: string; ext: string }): string =>
      `${(app.publicBasePath ?? '').replace(/\/$/, '')}${files.getUrl(record)}`;
  return [
    defineApiRoutes(async (app: FileRepositoryRoutesApplication) => {
      const router = fileRouter();
      // Every exposure stores files and serves them at a public content URL, so it is listed on the file storage page.
      const manager = app.container.resolve(serverFileRepositoryManagerToken);
      for (const entry of entries)
        manager.registerUsage({
          id: entry.name,
          title: entry.name,
          collection: entry.collection ?? entry.name,
          connection: entry.connection,
          disk: { name: entry.disk },
          download: 'public',
        });
      for (const entry of entries) {
        const files = resolve(app, entry, unwritablePolicy);
        const getUrl = urlFor(app, files);
        for (const action of Object.keys(entry.actions)) {
          // The same literal path the generated endpoint answers, so this
          // decoration runs exactly where the Repository route does.
          router.use(`/${entry.name}/${action}`, async (c, next) => {
            await files.validateCollection();
            await next();
            if (
              !c.res.ok ||
              ![
                'findMany',
                'findOne',
                'createOne',
                'updateOne',
                'deleteOne',
              ].includes(action)
            )
              return;
            if (
              c.res.headers
                .get('content-type')
                ?.includes('application/x-ndjson') &&
              c.res.body
            ) {
              c.res = new Response(decorateStream(c.res.body, getUrl), {
                status: c.res.status,
                headers: c.res.headers,
              });
            } else {
              const envelope = (await c.res.json()) as { data: unknown };
              c.res = Response.json(
                {
                  ...envelope,
                  data: decorate(
                    envelope.data,
                    getUrl,
                    action !== 'findOne' && action !== 'findMany',
                  ),
                },
                { status: c.res.status, headers: c.res.headers },
              );
            }
          });
        }
        for (const action of ['uploadOne', 'uploadMany'] as const) {
          const config = entry[action];
          if (config === undefined) continue;
          // Permission comes first: the principal and the exposure's `create` Policy are decided before the size
          // limit, the content type or the multipart body is looked at, so a refused caller learns nothing about its
          // input and nothing is ever written to storage on its behalf. The Repository that step binds reaches the
          // handler through the request's own Context, which every handler in the chain shares.
          const authorized = new WeakMap<Context, ServerFileRepository>();
          const maxFiles =
            action === 'uploadMany'
              ? (entry.uploadMany?.maxFiles ?? DEFAULT_UPLOAD_MANY_MAX_FILES)
              : 1;
          // Every file is held to one limit: the exposure's explicit `maxSize`, or else the disk's own limit, read per
          // request so it is the value the file storage page and upload fields show. The body may carry `maxFiles`
          // files of that size plus their multipart envelope.
          const limits = (): FileLimit => {
            if (config.maxSize !== undefined) {
              const bytes = config.maxSize;
              return { bytes, tooLarge: () => fileTooLargeBytes(bytes) };
            }
            const limit = app.container
              .resolve(driveManagerToken)
              .getUploadLimit(entry.disk);
            return {
              bytes: limitBytes(limit),
              tooLarge: () => fileTooLarge(limit),
            };
          };
          const fileLimit = new WeakMap<Context, FileLimit>();
          router.post(
            `/${entry.name}/${action}`,
            async (c, next) => {
              // The exposure's own Policy governs an upload, so a Policy that reads the principal has to be built
              // here rather than when the router was.
              let policy: RepositoryPolicy;
              if (typeof entry.policy === 'function') {
                const principal = await options.principal?.(c);
                if (principal === undefined || principal === null)
                  throw uploadError(
                    'PERMISSION_DENIED',
                    'PRINCIPAL_REQUIRED',
                    'This endpoint requires a principal and none was resolved.',
                  );
                policy = entry.policy(principal);
              } else {
                policy = entry.policy;
              }
              // The Repository would refuse the row too, but only after the object had been stored and then removed
              // again. The reason is the Repository's own, so a client sees the same refusal either way.
              if (policy.create === false)
                throw new ApiError({
                  status: 'PERMISSION_DENIED',
                  reason: 'WRITE_FORBIDDEN',
                  domain: appErrorDomain,
                  message: 'create is forbidden by Policy.',
                });
              authorized.set(c, resolve(app, entry, policy));
              await next();
            },
            describeUpload(entry.name, action, config.maxSize, maxFiles),
            async (c, next) => {
              const limit = limits();
              fileLimit.set(c, limit);
              // A declared length over the limit is refused before a byte is read. Without one, or for a chunked
              // body, the same limit is enforced on the stream itself as it arrives (see `guardMultipart`), so no
              // part of the body is buffered ahead of the checks.
              const declared = Number(c.req.header('content-length'));
              if (
                Number.isFinite(declared) &&
                declared > maxFiles * (limit.bytes + MULTIPART_PART_OVERHEAD)
              )
                throw bodyTooLarge();
              await next();
            },
            async (c) => {
              const writable = authorized.get(c);
              if (!writable)
                throw new Error('Upload reached its handler unauthorized.');
              if (
                !c.req
                  .header('content-type')
                  ?.toLowerCase()
                  .startsWith('multipart/form-data;')
              )
                throw uploadError(
                  'INVALID_ARGUMENT',
                  'UNSUPPORTED_MEDIA_TYPE',
                  'Expected multipart/form-data.',
                  415,
                );
              const limit = fileLimit.get(c);
              const one = action === 'uploadOne';
              const tooMany = (): ApiError =>
                one
                  ? uploadError(
                      'INVALID_ARGUMENT',
                      'INVALID_FILE',
                      'Exactly one File is required.',
                    )
                  : uploadError(
                      'INVALID_ARGUMENT',
                      'TOO_MANY_FILES',
                      `An upload may carry at most ${maxFiles} files.`,
                    );
              const invalid = (cause?: unknown): ApiError =>
                uploadError(
                  'INVALID_ARGUMENT',
                  'INVALID_MULTIPART',
                  'Invalid multipart body.',
                  undefined,
                  cause,
                );
              const boundary = multipartBoundary(
                c.req.header('content-type') ?? '',
              );
              if (!boundary || !c.req.raw.body) throw invalid();
              // Every file part, in any field, is counted and measured while the body streams in, so a body that
              // breaks a limit is refused as a whole before it has been read and held.
              const fileBytes = limit?.bytes ?? Number.MAX_SAFE_INTEGER;
              const guard = guardMultipart(c.req.raw.body, boundary, {
                maxFiles,
                maxFileBytes: fileBytes,
                maxBytes: maxFiles * (fileBytes + MULTIPART_PART_OVERHEAD),
              });
              let form: FormData;
              try {
                form = await new Request(c.req.url, {
                  method: 'POST',
                  headers: c.req.raw.headers,
                  body: guard.stream,
                  duplex: 'half',
                } as RequestInit).formData();
              } catch (cause) {
                const violation = guard.violation();
                if (violation === 'BODY_TOO_LARGE') throw bodyTooLarge();
                if (violation === 'TOO_MANY_FILES') throw tooMany();
                if (violation === 'FILE_TOO_LARGE' && limit)
                  throw limit.tooLarge();
                throw invalid(cause);
              }
              // Files belong in the `file` field; one sent under another name is refused rather than dropped.
              for (const [name, entry] of form.entries())
                if (name !== 'file' && entry instanceof File)
                  throw uploadError(
                    'INVALID_ARGUMENT',
                    one ? 'INVALID_FILE' : 'INVALID_FILES',
                    'Send every file as the `file` field.',
                  );
              const fields = form.getAll('file');
              const value: unknown = fields.length > 1 ? fields : fields[0];
              if (one) {
                if (!(value instanceof File))
                  throw uploadError(
                    'INVALID_ARGUMENT',
                    'INVALID_FILE',
                    'Exactly one File is required.',
                  );
                if (limit && value.size > limit.bytes) throw limit.tooLarge();
                // Every successful upload creates a file record.
                return c.json(
                  {
                    data: decorate(
                      await writable.uploadOne({ file: value }),
                      getUrl,
                      true,
                    ),
                  },
                  201,
                );
              }
              const uploads = Array.isArray(value)
                ? value
                : value === undefined
                  ? []
                  : [value];
              if (
                !uploads.length ||
                !uploads.every((file): file is File => file instanceof File)
              )
                throw uploadError(
                  'INVALID_ARGUMENT',
                  'INVALID_FILES',
                  'At least one File is required.',
                );
              if (uploads.length > maxFiles)
                throw uploadError(
                  'INVALID_ARGUMENT',
                  'TOO_MANY_FILES',
                  `An upload may carry at most ${maxFiles} files.`,
                );
              if (limit && uploads.some((file) => file.size > limit.bytes))
                throw limit.tooLarge();
              return c.json(
                {
                  data: decorate(
                    await writable.uploadMany({ files: uploads }),
                    getUrl,
                    true,
                  ),
                },
                201,
              );
            },
          );
        }
      }
      router.route('/', await crud.createRouter(app));
      return router;
    }),
    defineRootRoutes((app: FileRepositoryRoutesApplication) => {
      const router = fileRouter();
      for (const entry of entries) {
        const files = resolve(app, entry, unwritablePolicy);
        router.get(`${entry.accessPath}/:file`, async (c) => {
          const match =
            /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:\.([a-z0-9]{1,32}))?$/.exec(
              c.req.param('file'),
            );
          if (!match) return c.notFound();
          const record = await files.findOne({ filter: { id: match[1] } });
          // The route serves only what this exposure's own uploads write: its disk, and exactly the key an upload
          // composes from the record's id and extension. Any other record a broad create or update Policy lets a
          // caller write, such as one naming `config-store.yml` beside the objects directory, is not found.
          if (
            !record ||
            record.ext !== (match[2] ?? '') ||
            record.disk !== entry.disk ||
            record.key !== objectKey(entry.storagePrefix, record)
          )
            return c.notFound();
          const disk = await app.container
            .resolve(driveManagerToken)
            .useRecorded(record.disk);
          c.header('Cache-Control', 'private, no-store');
          const remote = files.isRemoteDisk(entry.disk);
          // Redirect mode hands the download to the storage only when the storage itself answers as an attachment:
          // a signed S3 or OSS URL that requests it. A local disk, a custom driver or a public URL could render an
          // uploaded page on its own origin, so those are streamed below with the same headers as stream mode.
          const url =
            entry.accessMode === 'redirect'
              ? await files.getDownloadUrl(record)
              : null;
          if (url !== null) {
            // A missing object is this route's 404, not a redirect to the storage's error page.
            if (!(await disk.exists(record.key))) return c.notFound();
            const publicBasePath = app.publicBasePath ?? '';
            // Check the final target after the host rewrites root-relative redirects.
            const location = new URL(
              addBasePathToLocation(url, publicBasePath),
              c.req.url,
            );
            if (
              location.origin === new URL(c.req.url).origin &&
              entries.some((item) =>
                location.pathname.startsWith(
                  `${joinBasePath(publicBasePath, item.accessPath)}/`,
                ),
              )
            )
              throw new FileRepositoryError(
                'STORAGE_URL_UNAVAILABLE',
                'Storage URL points back to a file access route.',
              );
            return c.redirect(url, 302);
          }
          let stream: Readable;
          if (remote) {
            // Object storage reports a missing object when the stream is opened, so it is asked once, not twice.
            try {
              stream = await disk.getStream(record.key);
            } catch (error) {
              if (isMissingObject(error)) return c.notFound();
              throw error;
            }
          } else {
            // A local stream only fails once it is read, after the response has started; checking first is a stat.
            if (!(await disk.exists(record.key))) return c.notFound();
            stream = await disk.getStream(record.key);
          }
          c.header('Content-Type', validMime(record.mimeType));
          c.header('Content-Length', String(record.size));
          c.header('X-Content-Type-Options', 'nosniff');
          c.header('Content-Security-Policy', "sandbox; default-src 'none'");
          c.header(
            'Content-Disposition',
            attachmentDisposition(record.filename),
          );
          return c.body(Readable.toWeb(stream) as ReadableStream<Uint8Array>);
        });
      }
      return router;
    }),
  ];
}

/**
 * The API document's description of an upload endpoint. It sits with the exposure's data endpoints — the same tag and
 * the same `<exposure><Action>` operationId the framework gives them — because a caller thinks of it as one more
 * action of that exposure.
 */
function describeUpload(
  exposure: string,
  action: 'uploadOne' | 'uploadMany',
  maxSize: number | undefined,
  maxFiles: number,
): MiddlewareHandler {
  const one = action === 'uploadOne';
  const each =
    maxSize === undefined ? "the disk's `maxFileSizeMb`" : `${maxSize} bytes`;
  const size = `${one ? 'one file' : `at most ${maxFiles} files, each`} no larger than ${each}, plus the multipart envelope`;
  return describeRoute({
    tags: [`${exposure.charAt(0).toUpperCase()}${exposure.slice(1)}`],
    summary: one
      ? `Upload a file to ${exposure}`
      : `Upload several files to ${exposure}`,
    operationId: `${exposure}${action.charAt(0).toUpperCase()}${action.slice(1)}`,
    description: `${one ? 'Stores one file and creates its file record.' : 'Stores every file and creates their file records in one write; if any of them fails, none is kept.'} The body is \`multipart/form-data\` of ${size}. The exposure's Policy decides whether the caller may create records, before the body is read. The record's \`contentUrl\` serves the content; that route is public to anyone holding the URL.`,
    requestBody: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: one ? uploadOneBodySchema : uploadManyBodySchema,
        },
      },
    },
    responses: {
      201: dataResponse(
        one ? uploadOneResultSchema : uploadManyResultSchema,
        one ? 'The created file record.' : 'The created file records.',
      ),
      ...apiErrorResponses,
      400: apiErrorResponse(
        400,
        `The body is not valid multipart (\`INVALID_MULTIPART\`) or ${one ? 'does not hold exactly one `file` (`INVALID_FILE`)' : `holds no \`file\` or a \`file\` field that is not a file (\`INVALID_FILES\`), or more than ${maxFiles} files (\`TOO_MANY_FILES\`)`}.`,
      ),
      403: apiErrorResponse(
        403,
        "The exposure's Policy does not allow creating records (`WRITE_FORBIDDEN`), or it depends on a principal and none was resolved (`PRINCIPAL_REQUIRED`).",
      ),
      413: apiErrorResponse(
        413,
        `The body exceeds what ${one ? 'one file' : `${maxFiles} files`} of that size allow (\`BODY_TOO_LARGE\`), or a file is larger than ${each} (\`FILE_TOO_LARGE\`).`,
      ),
      415: apiErrorResponse(
        415,
        'The body is not `multipart/form-data` (`UNSUPPORTED_MEDIA_TYPE`).',
      ),
    },
  });
}

/** Whether a storage error, or one it wraps, says the object does not exist (S3 `NoSuchKey`, OSS 404, `ENOENT`). */
function isMissingObject(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== 'object' || depth > 4) return false;
  const value = error as Record<string, unknown>;
  const metadata = value.$metadata as { httpStatusCode?: unknown } | undefined;
  if (
    value.code === 'ENOENT' ||
    value.code === 'NoSuchKey' ||
    value.name === 'NoSuchKey' ||
    value.name === 'NotFound' ||
    value.status === 404 ||
    metadata?.httpStatusCode === 404
  )
    return true;
  return isMissingObject(value.cause, depth + 1);
}

/** 413 `BODY_TOO_LARGE`: the body exceeds what `maxFiles` files of the largest size and their envelope allow. */
function bodyTooLarge(): ApiError {
  return uploadError(
    'INVALID_ARGUMENT',
    'BODY_TOO_LARGE',
    'Upload request body is too large.',
    413,
  );
}

/** The largest file an upload accepts, and the error a larger one answers. */
interface FileLimit {
  readonly bytes: number;
  readonly tooLarge: () => ApiError;
}

/** 413 `FILE_TOO_LARGE` for an exposure's explicit `maxSize`, in bytes. */
function fileTooLargeBytes(maxSize: number): ApiError {
  return new ApiError({
    status: 'INVALID_ARGUMENT',
    reason: 'FILE_TOO_LARGE',
    domain: FILE_ERROR_DOMAIN,
    httpStatus: 413,
    message: `A file may have at most ${maxSize} bytes.`,
    metadata: { maxSize },
  });
}

/** The plugin's namespace, which is the domain of the reasons it defines. */
const FILE_ERROR_DOMAIN = 'file';

function uploadError(
  status: ApiErrorStatus,
  reason: string,
  message: string,
  httpStatus?: 413 | 415,
  cause?: unknown,
): ApiError {
  return new ApiError({
    status,
    reason,
    domain: FILE_ERROR_DOMAIN,
    message,
    ...(httpStatus === undefined ? {} : { httpStatus }),
    ...(cause === undefined ? {} : { cause }),
  });
}

/**
 * The canonical status of each `FileRepositoryError`. Anything not listed is a
 * server-side failure and answers `INTERNAL`, keeping its reason.
 */
const fileErrorStatus: Readonly<Record<string, ApiErrorStatus>> = {
  // The caller sent something that is not a file.
  INVALID_FILE: 'INVALID_ARGUMENT',
  INVALID_FILES: 'INVALID_ARGUMENT',
  // The disk could not produce a URL to redirect to. Usually a storage outage;
  // a storage URL that loops back into a file route is a misconfiguration
  // reported the same way, because the caller can do nothing but retry later.
  STORAGE_URL_UNAVAILABLE: 'UNAVAILABLE',
  // The rest are not the caller's to fix, so they are `INTERNAL`:
  // INVALID_FILE_COLLECTION — the Collection behind the exposure lacks the
  // file columns, a server misconfiguration rather than a state a request
  // could change; INVALID_FILE_METADATA — a stored or reported size is
  // corrupt; FILE_CLEANUP_FAILED — the upload failed and so did removing its
  // objects; FILE_COMMIT_UNCERTAIN — the record may have been written, so it
  // is not `UNAVAILABLE`: retrying could store the file twice.
};

function toFileApiError(error: FileRepositoryError): ApiError {
  return new ApiError({
    status: fileErrorStatus[error.code] ?? 'INTERNAL',
    reason: error.code,
    domain: FILE_ERROR_DOMAIN,
    message: error.message,
    cause: error,
  });
}

/**
 * Answer what this plugin recognizes in the standard error body, so it does so
 * even when mounted on its own; rethrow anything else to the application.
 */
function fileRouter(): Hono {
  const router = new Hono();
  router.onError((error, c) =>
    apiErrorHandler(
      error instanceof FileRepositoryError ? toFileApiError(error) : error,
      c,
    ),
  );
  return router;
}

type UrlBuilder = (record: { id: string; ext: string }) => string;
function decorate(
  value: unknown,
  getUrl: UrlBuilder,
  mutationResult: boolean = false,
): unknown {
  if (Array.isArray(value))
    return value.map((record) => decorate(record, getUrl));
  if (!value || typeof value !== 'object') return value;
  // Only mutation responses wrap records; collections may use these field names.
  if (mutationResult && 'record' in value)
    return { ...value, record: decorate(value.record, getUrl) };
  if (mutationResult && 'records' in value)
    return { ...value, records: decorate(value.records, getUrl) };
  const record = normalizeFileRecord(value as Record<string, unknown>);
  if (typeof record.id === 'string' && typeof record.ext === 'string')
    return {
      ...record,
      contentUrl: getUrl({ id: record.id, ext: record.ext }),
    };
  return record;
}
function decorateStream(
  body: ReadableStream<Uint8Array>,
  getUrl: UrlBuilder,
): ReadableStream<Uint8Array> {
  let pending = '';
  const decoder = new TextDecoder();
  return body
    .pipeThrough(
      new TransformStream<Uint8Array, string>({
        transform(chunk, controller) {
          controller.enqueue(decoder.decode(chunk, { stream: true }));
        },
        flush(controller) {
          controller.enqueue(decoder.decode());
        },
      }),
    )
    .pipeThrough(
      new TransformStream<string, string>({
        transform(chunk, controller) {
          pending += chunk;
          let newline: number;
          while ((newline = pending.indexOf('\n')) !== -1) {
            const line = pending.slice(0, newline);
            pending = pending.slice(newline + 1);
            if (!line) continue;
            const frame = JSON.parse(line) as { type: string; data?: unknown };
            controller.enqueue(
              JSON.stringify(
                frame.type === 'record'
                  ? { ...frame, data: decorate(frame.data, getUrl) }
                  : frame,
              ) + '\n',
            );
          }
        },
        flush(controller) {
          if (pending) controller.enqueue(pending);
        },
      }),
    )
    .pipeThrough(new TextEncoderStream());
}
