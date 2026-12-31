import { randomUUID } from 'node:crypto';
import path from 'node:path';

import {
  createDriveDriverRegistry,
  diagnoseDriveDisk,
  immutableDriveFields,
  type AppDriveConfig,
  type AppDriveDiskDefinition,
  type DriveDriverDefinition,
  type DriveDriverRegistry,
  type NocoBaseDriveDisk,
} from '@nocobase/drive';
import type {
  CheckResult,
  CheckStep,
  CheckStepName,
  CheckStepStatus,
  DiskDescription,
  DiskLocation,
  DiskProblem,
  DiskUrls,
  DiskVisibility,
  SettingSource,
} from '../shared/storage.js';
import { englishText, type RequestText } from './request-text.js';

/**
 * The file storage settings: what the application's `drive` configuration says about each disk, and a check that a
 * disk can really be written, read and deleted.
 *
 * Everything returned here is built field by field from an allowlist. No configuration object is ever copied, so
 * credentials, secrets and absolute paths on this machine cannot reach a response. A failure is reported as a fixed
 * code plus the error's own `name` or `code`, never its message, which a storage SDK may fill with request details.
 */

/** The part of `AppConfigProvenance` the description reads. */
export interface ConfigProvenance {
  readonly source: string;
}

export interface DescribeDisksInput {
  /** The merged `drive` section, before the application drops incomplete disks. */
  readonly drive: AppDriveConfig | undefined;
  /**
   * Which layer supplies a configuration key, `AppConfig.provenance()`. A value from the configuration store is
   * `store`, one from a deployment file or the environment is `config` and one from the application's code is `code`.
   * Preferred over `layers`, which cannot see the store.
   */
  readonly provenance?: (key: string) => ConfigProvenance | undefined;
  /** The configuration layers, to tell code defaults from configured values when `provenance` is absent. */
  readonly layers?: {
    readonly defaults: Record<string, unknown>;
    readonly overrides: Record<string, unknown>;
  };
  /** The application directory, which fs locations are shown relative to. */
  readonly rootDir: string;
  /** The disks Drive actually loaded. */
  readonly loaded: readonly string[];
  /** The application's drivers; only the built-in ones when absent. */
  readonly drivers?: Pick<DriveDriverRegistry, 'get'>;
  /** The language the drivers' own texts are in; English unless set. */
  readonly text?: RequestText;
}

const DEFAULT_MAX_FILE_SIZE_MB = 20;

/** The directory the check writes in, on every disk. Drive strips a leading dot from keys, so it cannot be hidden. */
export const CHECK_DIRECTORY = 'nocobase-check';
const CHECK_CONTENT = 'nocobase-ok\n';

export function describeDisks(input: DescribeDisksInput): DiskDescription[] {
  const disks = input.drive?.disks ?? {};
  const drivers = input.drivers ?? createDriveDriverRegistry();
  return Object.entries(disks).map(([name, definition]) =>
    describeDisk(name, definition, input, drivers),
  );
}

function describeDisk(
  name: string,
  definition: AppDriveDiskDefinition,
  input: DescribeDisksInput,
  drivers: Pick<DriveDriverRegistry, 'get'>,
): DiskDescription {
  const isDefault = input.drive?.default === name;
  const sourceOf = (...keys: string[]): SettingSource => {
    if (input.provenance) {
      let source: SettingSource = 'default';
      for (const key of keys) {
        const origin = input.provenance(`drive.disks.${name}.${key}`)?.source;
        if (origin === undefined) continue;
        if (origin === 'store') return 'store';
        // Code defaults and values the application sets at run time are its code; the other layers are deployed.
        if (origin !== 'defaults' && origin !== 'runtime') source = 'config';
        else if (source === 'default') source = 'code';
      }
      return source;
    }
    if (!input.layers) return 'config';
    const paths = keys.map((key) => ['drive', 'disks', name, key]);
    if (
      paths.some((item) => valueAt(input.layers!.overrides, item) !== undefined)
    )
      return 'config';
    if (
      paths.some((item) => valueAt(input.layers!.defaults, item) !== undefined)
    )
      return 'code';
    return 'default';
  };
  const maxFileSizeMb =
    readPositiveInteger(definition.maxFileSizeMb) ?? DEFAULT_MAX_FILE_SIZE_MB;
  const emptyLocation: DiskLocation = {
    path: null,
    outsideApp: false,
    bucket: null,
    region: null,
    endpointHost: null,
    summary: null,
  };
  if (typeof definition === 'function') {
    return {
      name,
      driver: 'custom',
      location: emptyLocation,
      visibility: null,
      maxFileSizeMb,
      urls: 'application',
      isDefault,
      source: 'code',
      complete: input.loaded.includes(name),
      problems: input.loaded.includes(name) ? [] : ['NOT_LOADED'],
      problemMessages: {},
      sources: {
        driver: 'code',
        location: 'code',
        visibility: 'code',
        maxFileSizeMb: sourceOf('maxFileSizeMb'),
        urls: 'code',
      },
    };
  }
  const problems: DiskProblem[] = [];
  const problemMessages: Record<string, string> = {};
  const visibility: DiskVisibility | null =
    definition.visibility === 'public' || definition.visibility === 'private'
      ? definition.visibility
      : null;
  let location = emptyLocation;
  let urls: DiskUrls = 'application';
  let immutable: readonly string[] = [];
  const driver = drivers.get(definition.driver);
  if (driver) {
    for (const problem of diagnoseDriveDisk(driver, { ...definition })) {
      problems.push(problem.code);
      if (problem.message !== undefined)
        problemMessages[problem.code] = (input.text ?? englishText)(
          problem.message,
        );
    }
    const visible = withoutSecrets(driver, definition);
    location = describedLocation(driver, visible, input.rootDir);
    urls = driver.downloadUrls?.(visible) ?? 'application';
    immutable = [...immutableDriveFields(driver)].filter(
      (field) => field !== 'visibility',
    );
  } else problems.push('DRIVER_NOT_REGISTERED');
  if (problems.length === 0 && !input.loaded.includes(name))
    problems.push('NOT_LOADED');
  return {
    name,
    driver: String(definition.driver),
    location,
    visibility,
    maxFileSizeMb,
    urls,
    isDefault,
    complete: problems.length === 0,
    problems,
    problemMessages,
    source: sourceOf('driver'),
    sources: {
      driver: sourceOf('driver'),
      location: sourceOf(
        ...new Set([
          'location',
          'bucket',
          'region',
          'endpoint',
          'domain',
          ...immutable,
        ]),
      ),
      visibility: sourceOf('visibility'),
      maxFileSizeMb: sourceOf('maxFileSizeMb'),
      urls:
        definition.driver === 'fs'
          ? sourceOf('visibility', 'url')
          : sourceOf('visibility'),
    },
  };
}

/** A disk's entry as a driver may describe it: without the fields it declares secret. */
function withoutSecrets(
  driver: DriveDriverDefinition,
  entry: object,
): Record<string, unknown> {
  const visible = structuredClone(entry) as Record<string, unknown>;
  for (const { path: field, secret } of driver.fields ?? []) {
    if (!secret) continue;
    const keys = field.split('.');
    const last = keys.pop()!;
    const parent = valueAt(visible, keys);
    if (parent && typeof parent === 'object')
      Reflect.deleteProperty(parent, last);
  }
  return visible;
}

/** What a driver tells of a disk's place, keeping back an absolute path of this machine a plugin may let through. */
function describedLocation(
  driver: DriveDriverDefinition,
  entry: Record<string, unknown>,
  rootDir: string,
): DiskLocation {
  const told = driver.describeLocation?.(entry, { rootDir }) ?? {};
  const relative = (value: string | undefined): string | null =>
    value && !path.isAbsolute(value) && !value.includes(rootDir) ? value : null;
  return {
    path: relative(told.path),
    outsideApp: told.outsideApp ?? Boolean(told.path && !relative(told.path)),
    bucket: told.bucket ?? null,
    region: told.region ?? null,
    endpointHost: told.endpointHost ?? null,
    summary: relative(told.summary),
  };
}

/** What a check logs about a failed step: fixed codes only, never the raw error or its message. */
export interface CheckFailure {
  readonly disk: string;
  readonly step: CheckStepName;
  readonly reason: string | null;
  readonly errorName: string | null;
}

/** How long one step of a check may take before it fails with `TimeoutError`. */
export const CHECK_STEP_TIMEOUT_MS = 15_000;

export interface RunCheckInput {
  readonly disk: DiskDescription;
  readonly drive: { use(disk: string): NocoBaseDriveDisk };
  /** Receives a failure as its fixed reason and known error code only; never the raw error or its message. */
  readonly log?: (message: string, failure: CheckFailure) => void;
  readonly now?: () => Date;
  /** How long each step may take; defaults to {@link CHECK_STEP_TIMEOUT_MS}. */
  readonly timeoutMs?: number;
  /**
   * Receives the cleanup that follows a step which timed out but is still running: once every such operation has
   * settled, the temporary file is deleted again, since a late write would otherwise leave it behind. Hold further
   * checks of the disk until it settles.
   */
  readonly track?: (cleanup: Promise<void>) => void;
  /** Files already on the disk, which its changed settings must still reach; adds the `existing` step. */
  readonly existing?: ExistingFiles;
}

/** A few files already on a disk, for each feature that has some there. */
export interface ExistingFiles {
  /** Object keys by feature. One readable file proves the feature's files are still reached. */
  readonly samples: readonly (readonly string[])[];
  /** Whether the files of some feature could not be looked up, so nothing proves they stay readable. */
  readonly unknown: boolean;
  /** The disk as it is now, to tell a file that was already missing from one the change loses. */
  readonly current: () => NocoBaseDriveDisk;
}

/**
 * Writes a temporary file under `nocobase-check/`, reads it back and compares it, asks for its URL, and deletes it.
 * Only that file is touched. A disk whose configuration is incomplete is not contacted.
 */
export async function runCheck(input: RunCheckInput): Promise<CheckResult> {
  const { disk } = input;
  const now = input.now ?? (() => new Date());
  const steps: CheckStep[] = [];
  const step = (
    name: CheckStepName,
    status: CheckStepStatus,
    detail: string | null = null,
    reason: string | null = null,
    error?: unknown,
  ): void => {
    steps.push({
      step: name,
      status,
      detail,
      reason,
      errorName: error === undefined ? null : errorNameOf(error),
    });
    // Only the fixed reason and a known error code are logged: an SDK's message, or an unknown code, may quote a
    // credential or a request.
    if (error !== undefined)
      input.log?.(
        `File storage check of disk "${disk.name}" failed at ${name}: ${reason ?? 'UNKNOWN'} (${errorNameOf(error) ?? 'unknown error'}).`,
        { disk: disk.name, step: name, reason, errorName: errorNameOf(error) },
      );
  };
  // A storage SDK may wait minutes for an unreachable endpoint (OSS defaults to ten); a step that takes longer than
  // this fails instead of holding the request open.
  const timeoutMs = input.timeoutMs ?? CHECK_STEP_TIMEOUT_MS;
  // The SDKs cannot cancel a request, so an operation that timed out keeps running; each is tracked to its end.
  const late: Promise<unknown>[] = [];
  const limited = <T>(operation: () => Promise<T>): Promise<T> => {
    let timer: NodeJS.Timeout | undefined;
    const running = operation();
    return Promise.race([
      running,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          late.push(running);
          const error = new Error(`The step took longer than ${timeoutMs} ms.`);
          error.name = 'TimeoutError';
          reject(error);
        }, timeoutMs);
      }),
    ]).finally(() => clearTimeout(timer));
  };
  const skipRest = (): void => {
    for (const name of ['read', 'url', 'delete'] as const)
      step(name, 'skipped');
    if (input.existing) step('existing', 'skipped');
  };
  const finish = (): CheckResult => ({
    disk: disk.name,
    ok: steps.every((item) => item.status === 'passed'),
    checkedAt: now().toISOString(),
    steps,
  });
  if (!disk.complete) {
    step('write', 'failed', disk.problems.join(','), 'CONFIG_INCOMPLETE');
    skipRest();
    return finish();
  }
  const key = `${CHECK_DIRECTORY}/${randomUUID()}.txt`;
  let driver: NocoBaseDriveDisk;
  try {
    driver = input.drive.use(disk.name);
  } catch (error) {
    step('write', 'failed', null, 'DISK_UNAVAILABLE', error);
    skipRest();
    return finish();
  }
  let written = false;
  try {
    await limited(() => driver.put(key, CHECK_CONTENT));
    written = true;
    step('write', 'passed', key);
  } catch (error) {
    step('write', 'failed', key, 'WRITE_FAILED', error);
  }
  if (written) {
    try {
      const content = await limited(() => driver.get(key));
      if (content === CHECK_CONTENT)
        step('read', 'passed', String(Buffer.byteLength(CHECK_CONTENT)));
      else step('read', 'failed', null, 'CONTENT_MISMATCH');
    } catch (error) {
      step('read', 'failed', null, 'READ_FAILED', error);
    }
    if (disk.urls === 'application') step('url', 'passed', 'APPLICATION');
    else {
      try {
        // The URL itself is never returned: a signed one carries an access key id and a signature.
        if (disk.urls === 'signed')
          await limited(() => driver.getSignedUrl(key, { expiresIn: '1m' }));
        else await limited(() => driver.getUrl(key));
        step('url', 'passed', disk.urls === 'signed' ? 'SIGNED' : 'PUBLIC');
      } catch (error) {
        step('url', 'failed', null, 'URL_FAILED', error);
      }
    }
  } else {
    step('read', 'skipped');
    step('url', 'skipped');
  }
  // Always remove the file, even after a failed write, which may have left part of it behind. Deleting a key that
  // does not exist succeeds on every driver, so a failure here means the disk may still hold the file; its key is the
  // step's detail, so it can be removed by hand.
  try {
    await limited(() => driver.delete(key));
    step('delete', 'passed');
  } catch (error) {
    step('delete', 'failed', key, 'DELETE_FAILED', error);
  }
  if (input.existing) {
    if (!written) step('existing', 'skipped');
    else if (input.existing.unknown)
      step('existing', 'failed', null, 'EXISTING_FILES_UNKNOWN');
    else {
      const { samples, current } = input.existing;
      const read = await Promise.allSettled(
        samples.map((keys) =>
          readAnyExisting(keys, driver, current, (operation) =>
            limited(operation),
          ),
        ),
      );
      const failed = read.find((result) => result.status === 'rejected');
      if (failed)
        step(
          'existing',
          'failed',
          null,
          'EXISTING_FILE_UNREADABLE',
          failed.reason,
        );
      else
        step(
          'existing',
          'passed',
          String(
            read.filter(
              (result) => result.status === 'fulfilled' && result.value,
            ).length,
          ),
        );
    }
  }
  if (late.length) {
    // A write that finishes after its timeout recreates the file the delete above removed; delete it once more when
    // every late operation has settled. A failure is logged with its key, which the operator can remove by hand.
    const cleanup = Promise.allSettled(late).then(async () => {
      try {
        await driver.delete(key);
      } catch (error) {
        input.log?.(
          `File storage check of disk "${disk.name}" could not remove ${key} after a late write: DELETE_FAILED (${errorNameOf(error) ?? 'unknown error'}).`,
          {
            disk: disk.name,
            step: 'delete',
            reason: 'DELETE_FAILED',
            errorName: errorNameOf(error),
          },
        );
      }
    });
    input.track?.(cleanup);
  }
  return finish();
}

/**
 * Reads the start of the first file that can be read. Answers false when the disk's current settings say every one of
 * them is already missing, which no change of settings causes, and throws when a file would be lost.
 */
async function readAnyExisting(
  keys: readonly string[],
  driver: NocoBaseDriveDisk,
  current: () => NocoBaseDriveDisk,
  limited: <T>(operation: () => Promise<T>) => Promise<T>,
): Promise<boolean> {
  let lost: { readonly error: unknown } | undefined;
  for (const key of keys) {
    try {
      await limited(async () => {
        const stream = await driver.getStream(key);
        // Leaving the loop destroys the stream, so only its first chunk is transferred.
        for await (const _chunk of stream) break;
      });
      return true;
    } catch (error) {
      const missing = await limited(async () => !(await current().exists(key)))
        // The current settings cannot tell, so the failure stands.
        .catch(() => false);
      if (!missing) lost ??= { error };
    }
  }
  if (lost) throw lost.error;
  return false;
}

/**
 * Error codes a check may report: file system, network, Drive and S3/OSS codes that name a condition and never carry
 * data. Anything else, however harmless it looks, is reported as no code at all, since an SDK may put a credential in
 * a field shaped like an identifier.
 */
export const KNOWN_ERROR_CODES: ReadonlySet<string> = new Set([
  // File system and network.
  'EACCES',
  'EPERM',
  'ENOENT',
  'ENOSPC',
  'EROFS',
  'EISDIR',
  'ENOTDIR',
  'EEXIST',
  'EBUSY',
  'EMFILE',
  'EDQUOT',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EPIPE',
  // Drive.
  'E_CANNOT_WRITE_FILE',
  'E_CANNOT_READ_FILE',
  'E_CANNOT_DELETE_FILE',
  'E_CANNOT_GENERATE_URL',
  'E_CANNOT_GENERATE_TEMP_URL',
  'E_UNALLOWED_CHARACTERS',
  'E_INVALID_KEY',
  // S3 and OSS.
  'AccessDenied',
  'AllAccessDisabled',
  'NoSuchBucket',
  'NoSuchKey',
  'InvalidAccessKeyId',
  'SignatureDoesNotMatch',
  'ExpiredToken',
  'InvalidToken',
  'InvalidBucketName',
  'PermanentRedirect',
  'AuthorizationHeaderMalformed',
  'RequestTimeTooSkewed',
  'RequestTimeout',
  'SlowDown',
  'ServiceUnavailable',
  'InternalError',
  'NotImplemented',
  'InvalidRequest',
  'InvalidArgument',
  'EntityTooLarge',
  'QuotaExceeded',
  'CredentialsProviderError',
  'TimeoutError',
  'NetworkingError',
  'ConnectionTimeoutError',
  'ResponseTimeoutError',
  'RequestError',
]);

/** The most specific known code in an error and its causes, such as `AccessDenied` under Drive's `E_CANNOT_WRITE_FILE`. */
function errorNameOf(error: unknown, depth = 0): string | null {
  if (!error || typeof error !== 'object' || depth > 3) return null;
  const cause = errorNameOf((error as { cause?: unknown }).cause, depth + 1);
  if (cause) return cause;
  for (const key of ['code', 'Code', 'name'] as const) {
    const value = (error as Record<string, unknown>)[key];
    if (typeof value === 'string' && KNOWN_ERROR_CODES.has(value)) return value;
  }
  return null;
}

function readPositiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : undefined;
}

function valueAt(source: unknown, segments: readonly string[]): unknown {
  let current = source;
  for (const segment of segments) {
    if (!current || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}
