import { ApiClientError } from '@nocobase/app-client';

import type { CheckResult } from '../../../shared/storage.js';
import { formatList, type FileStorageView, type StorageDisk } from './data.js';

export type Translate = (
  key: string,
  options?: Record<string, unknown>,
) => string;

/** A driver's name in the reader's language, as the server gives it; its technical name when it is not registered. */
export function driverLabel(
  driver: string,
  view: FileStorageView,
  t: Translate,
): string {
  if (driver === 'custom') return t('storage.drivers.custom');
  return (
    view.configuration.drivers.find((item) => item.driver === driver)?.label ??
    driver
  );
}

/** One of the application's own disks, such as `local`. */
export function isBuiltin(disk: StorageDisk): boolean {
  return disk.management.deleteRefusal === 'builtin';
}

/** What is wrong with a disk's settings: the words of its driver, or the page's for a code it knows. */
export function problemsText(
  problems: readonly string[],
  messages: Readonly<Record<string, string>>,
  t: Translate,
  locale: string,
): string {
  return formatList(
    problems.map(
      (code) =>
        messages[code] ?? t(`storage.problems.${code}`, { defaultValue: code }),
    ),
    locale,
  );
}

export function diskProblems(
  disk: StorageDisk,
  t: Translate,
  locale: string,
): string {
  return problemsText(disk.problems, disk.problemMessages, t, locale);
}

/** What a refused change says, taken apart for the form that asked for it. */
export interface DiskFailure {
  /** The sentence shown above the form; absent when a field says it all. */
  readonly message?: string;
  /** By field path; `name` is the disk's name. */
  readonly fields: Readonly<Record<string, string>>;
  /** The steps of the check the disk did not pass. */
  readonly check?: CheckResult;
  /** Someone else changed the settings first, so the page has to read them again. */
  readonly outdated: boolean;
}

interface ErrorBody {
  readonly reason?: string;
  readonly localizedMessage?: { readonly message?: string };
  readonly fieldViolations?: readonly {
    readonly field: string;
    readonly description: string;
  }[];
  readonly metadata?: {
    readonly check?: CheckResult;
    readonly disk?: string;
    readonly refusal?: string;
    readonly references?: readonly string[];
  };
}

/** Reads why a change was refused. A reason the page knows reads in the page's words, never the server's English. */
export function diskFailure(
  cause: unknown,
  t: Translate,
  locale: string,
): DiskFailure {
  const failure = (
    key: string,
    options?: Record<string, unknown>,
  ): DiskFailure => ({
    message: t(`storage.failures.${key}`, options),
    fields: {},
    outdated: false,
  });
  if (!(cause instanceof ApiClientError)) return failure('network');
  const body: ErrorBody =
    (cause.payload as { readonly error?: ErrorBody } | undefined)?.error ?? {};
  const { metadata = {} } = body;
  switch (body.reason) {
    case 'CONFIG_REVISION_CONFLICT':
      return { ...failure('conflict'), outdated: true };
    case 'DISK_CHECK_FAILED':
      return { ...failure('check'), check: metadata.check };
    case 'DISK_NAME_TAKEN':
      return {
        fields: { name: t('storage.form.errors.nameTaken') },
        outdated: true,
      };
    case 'DISK_LOCATION_OVERLAPS':
      return {
        fields: { name: t('storage.failures.overlap', metadata) },
        outdated: false,
      };
    case 'DISK_NOT_DELETABLE':
      return {
        ...failure('notDeletable', {
          reason: refusalText(
            metadata.refusal ?? 'readonly',
            metadata.references ?? [],
            t,
            locale,
          ),
        }),
        outdated: true,
      };
    case 'DISK_NOT_FOUND':
      return { ...failure('notFound'), outdated: true };
    case 'DISK_NOT_PRIVATE':
      return failure('notPrivate');
    case 'DISK_NOT_EDITABLE':
    case 'DISK_NOT_RESTORABLE':
    case 'DISK_DRIVER_UNKNOWN':
    case 'FILE_STORAGE_READ_ONLY':
    case 'CONFIG_STORE_DISABLED':
    case 'CONFIG_PATH_NOT_WRITABLE':
      return { ...failure('readonly'), outdated: true };
    case 'FILE_STORAGE_BUSY':
      return failure('busy');
    case 'CONFIG_SECRET_REQUIRES_SEALED_STORE':
      return failure('unsealed');
    case 'FILE_STORAGE_CONFIGURE_REQUIRED':
      return failure('forbidden');
  }
  if (cause.status === 401) return failure('unauthenticated');
  const localized = body.localizedMessage?.message;
  const fields = Object.fromEntries(
    (body.fieldViolations ?? []).map(({ field, description }) => [
      field.replace(/^values\./u, ''),
      localized ?? description,
    ]),
  );
  return Object.keys(fields).length
    ? { fields, outdated: false }
    : failure('failed');
}

/** Why a disk cannot be changed, deleted or chosen, short enough for a menu. */
export function refusalText(
  reason: string,
  references: readonly string[],
  t: Translate,
  locale: string,
): string {
  return t(`storage.reasons.${reason}`, {
    settings: formatList(references, locale),
    defaultValue: t('storage.reasons.notWritable'),
  });
}
