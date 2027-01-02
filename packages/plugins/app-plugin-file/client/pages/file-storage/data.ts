import { useApiClient } from '@nocobase/app-client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type {
  CheckResult,
  CreateDiskValues,
  DiskChange,
  DiskChanges,
  DiskFieldDescription,
  FileStorageView,
} from '../../../shared/storage.js';

export type { CheckResult, FileStorageView };
export type StorageDisk = FileStorageView['disks'][number];
export type StorageUsage = FileStorageView['usages'][number];

export interface FileStorageState {
  readonly data: FileStorageView | undefined;
  readonly error: unknown;
  readonly loading: boolean;
  readonly reload: () => void;
  readonly check: (disk: string) => Promise<CheckResult>;
}

/** Reads the file storage on mount and on `reload()`; a check's answer replaces that disk's latest check in place. */
export function useFileStorage(): FileStorageState {
  const api = useApiClient();
  const [reads, setReads] = useState(0);
  // The latest answer and the read it answers: the page is loading while a newer read is in flight.
  const [result, setResult] = useState<{
    readonly reads: number;
    readonly data?: FileStorageView;
    readonly error?: unknown;
  }>();
  // Checks answered while the latest read is in flight: that read may have been answered before them, so their
  // results are kept over what it says about the same disks.
  const checkedDuringRead = useRef(new Map<string, CheckResult>());
  useEffect(() => {
    let active = true;
    checkedDuringRead.current = new Map();
    api.request<{ data: FileStorageView }>({ path: '/file/storage' }).then(
      (response) => {
        if (active)
          setResult({
            reads,
            data: keepNewerChecks(response.data, checkedDuringRead.current),
          });
      },
      (cause: unknown) => {
        if (active)
          setResult((previous) => ({
            reads,
            data: previous?.data,
            error: cause,
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [api, reads]);
  const data = result?.data;
  const error = result?.error;
  const loading = result?.reads !== reads;
  const reload = useCallback(() => setReads((value) => value + 1), []);
  const check = useCallback(
    async (disk: string) => {
      const response = await api.request<{ data: CheckResult }>({
        method: 'POST',
        path: `/file/disks/${encodeURIComponent(disk)}/check`,
      });
      // The answer is this disk's new latest check: put it in place instead of reading the whole page again.
      const checked = response.data;
      checkedDuringRead.current.set(checked.disk, checked);
      setResult((previous) =>
        previous?.data
          ? {
              ...previous,
              data: {
                ...previous.data,
                disks: previous.data.disks.map((item) =>
                  item.name === checked.disk
                    ? { ...item, lastCheck: checked }
                    : item,
                ),
              },
            }
          : previous,
      );
      return checked;
    },
    [api],
  );
  return { data, error, loading, reload, check };
}

/** The requests that change disks. Each change carries the revision it was made from. */
export interface DiskSettingsApi {
  readonly create: (
    disk: CreateDiskValues,
    revision: string,
  ) => Promise<DiskChange>;
  readonly update: (
    disk: string,
    changes: DiskChanges,
    revision: string,
  ) => Promise<DiskChange>;
  readonly remove: (disk: string, revision: string) => Promise<void>;
  readonly setDefault: (disk: string, revision: string) => Promise<DiskChange>;
  /** Tries settings without saving them. */
  readonly test: (
    settings: CreateDiskValues | (DiskChanges & { readonly disk: string }),
  ) => Promise<CheckResult>;
}

export function useDiskSettingsApi(): DiskSettingsApi {
  const api = useApiClient();
  return useMemo(() => {
    const send = async <T>(
      method: 'POST' | 'PATCH' | 'PUT',
      path: string,
      json: object,
    ): Promise<T> =>
      (await api.request<{ data: T }>({ method, path, json })).data;
    const diskPath = (disk: string) =>
      `/file/disks/${encodeURIComponent(disk)}`;
    return {
      create: (disk, revision) =>
        send('POST', '/file/disks', { ...disk, revision }),
      update: (disk, changes, revision) =>
        send('PATCH', diskPath(disk), { ...changes, revision }),
      remove: async (disk, revision) => {
        await api.request({
          method: 'DELETE',
          path: diskPath(disk),
          query: { revision },
        });
      },
      setDefault: (disk, revision) =>
        send('PUT', '/file/storage/default', { disk, revision }),
      test: (settings) => send('POST', '/file/disks/check', settings),
    };
  }, [api]);
}

/** Puts each check answered during a read in place of the read's own latest check, unless the read's is newer. */
function keepNewerChecks(
  view: FileStorageView,
  checks: ReadonlyMap<string, CheckResult>,
): FileStorageView {
  if (checks.size === 0) return view;
  return {
    ...view,
    disks: view.disks.map((disk) => {
      const checked = checks.get(disk.name);
      if (!checked) return disk;
      if (
        disk.lastCheck &&
        Date.parse(disk.lastCheck.checkedAt) > Date.parse(checked.checkedAt)
      )
        return disk;
      return { ...disk, lastCheck: checked };
    }),
  };
}

/** `1,284`, in the reader's locale. */
export function formatCount(value: number, locale: string): string {
  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch {
    return new Intl.NumberFormat('en-US').format(value);
  }
}

const BYTE_UNITS = [
  'byte',
  'kilobyte',
  'megabyte',
  'gigabyte',
  'terabyte',
] as const;

/** `3.2 GB`, `3,2 Go`: binary steps, one decimal from KB up, unit names in the reader's locale. */
export function formatBytes(bytes: number, locale: string): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return formatUnit(value, BYTE_UNITS[unit], unit === 0 ? 0 : 1, locale);
}

/** A disk's size limit in megabytes, `50 MB`, with the unit in the reader's locale. */
export function formatMegabytes(value: number, locale: string): string {
  return formatUnit(value, 'megabyte', 0, locale);
}

function formatUnit(
  value: number,
  unit: (typeof BYTE_UNITS)[number] | 'millisecond' | 'second',
  digits: number,
  locale: string,
): string {
  const options: Intl.NumberFormatOptions = {
    style: 'unit',
    unit,
    // `0 bytes`: the short form of a byte is `byte` whatever the count in several locales.
    unitDisplay: unit === 'byte' ? 'long' : 'short',
    maximumFractionDigits: digits,
  };
  try {
    return new Intl.NumberFormat(locale, options).format(value);
  } catch {
    return new Intl.NumberFormat('en-US', options).format(value);
  }
}

/** `45 ms`, or `1.2 sec` from a second up, in the reader's locale. */
export function formatDuration(ms: number, locale: string): string {
  return ms < 1000
    ? formatUnit(ms, 'millisecond', 0, locale)
    : formatUnit(ms / 1000, 'second', 1, locale);
}

/** `a, b, and c`, joined as the reader's locale joins a list. */
export function formatList(items: readonly string[], locale: string): string {
  try {
    return new Intl.ListFormat(locale, {
      style: 'long',
      type: 'conjunction',
    }).format(items);
  } catch {
    return items.join(', ');
  }
}

/**
 * `2 minutes ago`, in the reader's locale. A time under a minute old reads as `justNow` when given, and a time in the
 * future, from a clock that runs ahead of the server's, counts as now. An unreadable time gives an empty string.
 */
export function formatAgo(
  iso: string,
  locale: string,
  now: number = Date.now(),
  justNow?: string,
): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const seconds = Math.min(0, Math.round((time - now) / 1000));
  const abs = Math.abs(seconds);
  if (abs < 60 && justNow) return justNow;
  let format: Intl.RelativeTimeFormat;
  try {
    format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  } catch {
    format = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' });
  }
  if (abs < 60) return format.format(seconds, 'second');
  // Pick the unit after rounding, so 59 min 50 s reads "1 hour ago", not "60 minutes ago".
  const minutes = Math.round(seconds / 60);
  if (minutes > -60) return format.format(minutes, 'minute');
  const hours = Math.round(seconds / 3600);
  if (hours > -24) return format.format(hours, 'hour');
  return format.format(Math.round(seconds / 86400), 'day');
}

/**
 * A complete `config.yml` entry for this disk, in the shape the application reads: names and placeholders only,
 * never the current values. Comments are in the reader's language.
 */
export function configSnippet(
  disk: StorageDisk,
  t: (key: string) => string,
  fields: readonly DiskFieldDescription[] = [],
): string {
  const comment = (key: string) => `# ${t(`storage.snippet.${key}`)}`;
  const lines = [
    '# config.yml',
    'drive:',
    `  default: ${disk.name} ${comment('default')}`,
    '  disks:',
    `    ${disk.name}:`,
  ];
  if (disk.driver === 'fs')
    lines.push(
      '      driver: fs',
      `      location: storage/uploads ${comment('location')}`,
      '      visibility: private',
    );
  if (disk.driver === 's3')
    lines.push(
      '      driver: s3',
      '      bucket: my-bucket',
      '      region: us-east-1',
      `      # endpoint: https://s3.example.com ${comment('endpoint')}`,
      '      visibility: private',
    );
  if (disk.driver === 'oss')
    lines.push(
      '      driver: oss',
      '      bucket: my-bucket',
      `      region: oss-cn-hangzhou ${comment('ossRegion')}`,
      `      # domain: https://files.example.com ${comment('ossDomain')}`,
      '      visibility: private',
    );
  if (disk.driver === 'custom') lines.push(`      ${comment('custom')}`);
  if (!['fs', 's3', 'oss', 'custom'].includes(disk.driver))
    lines.push(
      `      driver: ${disk.driver}`,
      '      visibility: private',
      // The plugin's own settings, nested as the file nests them.
      ...snippetFields(fields),
    );
  lines.push(`      maxFileSizeMb: 20 ${comment('maxFileSize')}`);
  if (disk.driver === 's3')
    lines.push(
      `      credentials: ${comment('s3Credentials')}`,
      '        accessKeyId: replace-with-the-access-key-id',
      '        secretAccessKey: replace-with-the-secret-access-key',
    );
  if (disk.driver === 'oss')
    lines.push(
      `      credentials: ${comment('ossCredentials')}`,
      '        accessKeyId: replace-with-the-access-key-id',
      '        accessKeySecret: replace-with-the-access-key-secret',
    );
  return lines.join('\n');
}

/** The settings most disks of a plugin's driver need, with a placeholder for each value. */
function snippetFields(fields: readonly DiskFieldDescription[]): string[] {
  const lines: string[] = [];
  let parents: readonly string[] = [];
  for (const { path, advanced, when, formOnly, label } of fields) {
    if (advanced || when || formOnly || path === 'visibility') continue;
    const keys = path.split('.');
    const name = keys.pop()!;
    for (const [depth, key] of keys.entries())
      if (parents[depth] !== key)
        lines.push(`${' '.repeat(6 + depth * 2)}${key}:`);
    parents = keys;
    lines.push(
      `${' '.repeat(6 + keys.length * 2)}${name}: replace-with-your-value # ${label}`,
    );
  }
  return lines;
}
