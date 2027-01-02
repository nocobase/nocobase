import {
  PageBreadcrumbProvider,
  usePageBreadcrumbLevels,
  type ClientApplication,
} from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import { renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import file, {
  clientDriveDriversToken,
  type DiskSettingsFormProps,
} from '../client/index.js';
import {
  FileStorageDiskDetail,
  FileStorageOverview,
  FileStorageStatus,
  useFileStorage,
  useFileStorageNavigation,
  useStorageUsageTranslations,
} from '../client/page-kit.js';
import FileStoragePage from '../client/pages/file-storage/index.js';
import {
  configSnippet,
  formatAgo,
  formatBytes,
  formatList,
  formatMegabytes,
  type CheckResult,
  type FileStorageView,
  type StorageDisk,
} from '../client/pages/file-storage/data.js';

import type {
  DiskDriverDescription,
  DiskFieldDescription,
} from '../shared/storage.js';

const NAMESPACE = '@nocobase/app-plugin-file';
const NOW = Date.parse('2026-12-13T08:00:00.000Z');

function field(
  path: string,
  overrides: Partial<DiskFieldDescription> = {},
): DiskFieldDescription {
  return {
    path,
    type: 'string',
    label: path,
    description: null,
    placeholder: null,
    required: false,
    secret: false,
    advanced: false,
    immutable: false,
    options: null,
    when: null,
    formOnly: null,
    default: null,
    min: null,
    max: null,
    unit: null,
    ...overrides,
  };
}

function driver(
  name: string,
  label: string,
  fields: readonly DiskFieldDescription[],
  hint: string | null = null,
): DiskDriverDescription {
  return {
    driver: name,
    label,
    description: null,
    hint,
    creatable: true,
    fields,
  };
}

const VISIBILITY = field('visibility', {
  label: 'Visibility',
  required: true,
  default: 'private',
  options: [
    { value: 'private', label: 'Private' },
    { value: 'public', label: 'Public' },
  ],
});
const FS = driver(
  'fs',
  'Local disk',
  [
    VISIBILITY,
    field('url', {
      label: 'Public address',
      when: { field: 'visibility', equals: 'public' },
    }),
    field('maxFileSizeMb', {
      type: 'number',
      label: 'Maximum size per file',
      default: 20,
      min: 1,
      advanced: true,
    }),
  ],
  'Files are stored in storage/uploads/{{name}}.',
);
const OSS = driver('oss', 'Alibaba Cloud OSS', [
  field('bucket', { label: 'Bucket' }),
]);
const S3 = driver('s3', 'S3-compatible storage', [
  field('bucket', { label: 'Bucket', required: true, immutable: true }),
  field('endpoint', { label: 'Endpoint' }),
  field('credentialSource', {
    label: 'Credentials',
    formOnly: { otherwise: 'server' },
    options: [
      { value: '', label: 'Access keys' },
      { value: 'server', label: 'IAM role' },
    ],
  }),
  ...['accessKeyId', 'secretAccessKey'].map((key) =>
    field(`credentials.${key}`, {
      label: key,
      secret: true,
      required: true,
      when: { field: 'credentialSource', equals: '' },
    }),
  ),
]);
/** A driver of a third-party plugin, known to the page only by what the server says about it. */
const SHELF = driver('shelf', 'Shelf', [
  field('shelf', { label: 'Shelf name', required: true, immutable: true }),
  field('access.kind', {
    label: 'Access',
    default: 'open',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'pin', label: 'With a PIN' },
    ],
  }),
  field('access.pin', {
    label: 'PIN',
    secret: true,
    when: { field: 'access.kind', equals: 'pin' },
  }),
  field('finish', {
    label: 'Finish',
    options: [
      { value: '', label: 'Plain' },
      { value: 'oak', label: 'Oak' },
    ],
  }),
  field('dusty', { label: 'Dusty', type: 'boolean', advanced: true }),
  field('rows', {
    label: 'Rows',
    type: 'number',
    min: 1,
    max: 9,
    advanced: true,
  }),
]);

function disk(name: string, overrides: Partial<StorageDisk> = {}): StorageDisk {
  return {
    name,
    driver: 'fs',
    location: {
      path: `storage/${name}`,
      outsideApp: false,
      bucket: null,
      region: null,
      endpointHost: null,
      summary: null,
    },
    visibility: 'private',
    maxFileSizeMb: 20,
    urls: 'application',
    isDefault: false,
    complete: true,
    problems: [],
    problemMessages: {},
    source: 'code',
    management: {
      editable: false,
      readonlyReason: 'code',
      restorable: false,
      restoredVisibility: null,
      deletable: false,
      deleteRefusal: 'builtin',
      references: [],
      readonlyFields: [],
      values: null,
      secrets: null,
    },
    sources: {
      driver: 'code',
      location: 'code',
      visibility: 'code',
      maxFileSizeMb: 'default',
      urls: 'code',
    },
    // Checked before, so opening the page starts no check of its own.
    lastCheck: checkResult(name),
    ...overrides,
  };
}

function storageView(
  overrides: Partial<FileStorageView> = {},
): FileStorageView {
  return {
    defaultDisk: 'local',
    canCheck: true,
    configuration: {
      revision: 'r1',
      canConfigure: false,
      writable: true,
      readonlyReason: null,
      defaultWritable: true,
      drivers: [FS, S3, OSS, SHELF],
    },
    disks: [
      disk('local', { isDefault: true }),
      disk('archive', {
        driver: 'oss',
        location: {
          path: null,
          outsideApp: false,
          bucket: 'archive-bucket',
          region: 'oss-cn-hangzhou',
          endpointHost: 'files.example.com',
          summary: null,
        },
        urls: 'signed',
        sources: {
          driver: 'config',
          location: 'config',
          visibility: 'default',
          maxFileSizeMb: 'default',
          urls: 'config',
        },
      }),
    ],
    usages: [],
    ...overrides,
  };
}

function checkResult(name: string, ok = true): CheckResult {
  return {
    disk: name,
    ok,
    checkedAt: new Date().toISOString(),
    steps: [
      {
        step: 'write',
        status: 'passed',
        detail: 'nocobase-check/a.txt',
        reason: null,
        errorName: null,
      },
      {
        step: 'read',
        status: 'passed',
        detail: '12',
        reason: null,
        errorName: null,
      },
      {
        step: 'url',
        status: 'passed',
        detail: 'APPLICATION',
        reason: null,
        errorName: null,
      },
      ok
        ? {
            step: 'delete',
            status: 'passed',
            detail: null,
            reason: null,
            errorName: null,
          }
        : {
            step: 'delete',
            status: 'failed',
            detail: 'nocobase-check/left-behind.txt',
            reason: 'DELETE_FAILED',
            errorName: 'AccessDenied',
          },
    ],
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Answers the two storage routes: `storage` is read on every page read, `check` on every disk check. */
function server(options: {
  storage: () => Response | Promise<Response>;
  check?: (disk: string) => Response | Promise<Response>;
}) {
  const reads = vi.fn(options.storage);
  const checks = vi.fn(
    options.check ?? ((name: string) => json({ data: checkResult(name) })),
  );
  const fetch = (request: Request) => {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/file/storage')
      return reads();
    const match = /^\/api\/file\/disks\/([^/]+)\/check$/.exec(url.pathname);
    if (request.method === 'POST' && match)
      return checks(decodeURIComponent(match[1]!));
    return json({ error: { message: 'Not found' } }, 404);
  };
  return { fetch, reads, checks };
}

function renderPage(
  route: string,
  fetch: (request: Request) => Response | Promise<Response>,
) {
  return renderWithApp(
    <PageBreadcrumbProvider>
      <HeaderTrail />
      <FileStoragePage />
    </PageBreadcrumbProvider>,
    { plugins: [file()], namespace: NAMESPACE, route, fetch },
  );
}

/** The trail the page declares, as an application's header renders it. */
function HeaderTrail(): ReactElement {
  const levels = usePageBreadcrumbLevels() ?? [];
  return (
    <nav aria-label='Breadcrumb'>
      {levels.map(({ label, to }) =>
        to ? (
          <Link key={label} to={to}>
            {label}
          </Link>
        ) : (
          <span key={label}>{label}</span>
        ),
      )}
    </nav>
  );
}

describe('formatting', () => {
  it('reads a recent or future check as just now, and older ones relative to now', () => {
    expect(
      formatAgo('2026-12-13T07:59:58.000Z', 'en-US', NOW, 'just now'),
    ).toBe('just now');
    // A server clock ahead of the browser's never reads as a check in the future.
    expect(
      formatAgo('2026-12-13T08:00:02.000Z', 'en-US', NOW, 'just now'),
    ).toBe('just now');
    expect(formatAgo('2026-12-13T08:00:02.000Z', 'en-US', NOW)).toBe('now');
    expect(formatAgo('2026-12-13T07:58:00.000Z', 'en-US', NOW)).toBe(
      '2 minutes ago',
    );
    expect(formatAgo('2026-12-13T07:58:00.000Z', 'zh-CN', NOW)).toBe('2分钟前');
  });

  it('survives an unreadable time or locale', () => {
    expect(formatAgo('not a time', 'en-US', NOW)).toBe('');
    expect(formatAgo('2026-12-13T07:58:00.000Z', 'not a locale!', NOW)).toBe(
      '2 minutes ago',
    );
    expect(formatBytes(1536, 'not a locale!')).toBe('1.5 kB');
  });

  it('names sizes in one unit system per locale', () => {
    expect(formatBytes(512, 'en-US')).toBe('512 bytes');
    expect(formatBytes(3.2 * 1024 ** 3, 'en-US')).toBe('3.2 GB');
    // French reads `Mo` for both a disk's limit and a feature's total, never `MB`.
    expect(formatBytes(3.5 * 1024 ** 2, 'fr-FR')).toMatch(/^3,5\sMo$/);
    expect(formatMegabytes(50, 'fr-FR')).toMatch(/^50\sMo$/);
    expect(formatList(['a', 'b', 'c'], 'en-US')).toBe('a, b, and c');
    expect(formatList(['a', 'b'], 'zh-CN')).toBe('a和b');
  });

  it('writes a complete config.yml entry for each driver, with translated comments', () => {
    const t = (key: string) => `<${key}>`;
    const oss = configSnippet(storageView().disks[1]!, t);
    expect(oss).toContain('      driver: oss');
    expect(oss).toContain('      visibility: private');
    expect(oss).toContain(
      '# domain: https://files.example.com # <storage.snippet.ossDomain>',
    );
    expect(oss).toContain('accessKeySecret:');
    const s3 = configSnippet(disk('remote', { driver: 's3' }), t);
    expect(s3).toContain('      driver: s3');
    expect(s3).toContain('secretAccessKey:');
    expect(s3).toContain('  default: remote # <storage.snippet.default>');
    expect(s3).not.toContain('environment');
  });
});

/** Waits until a status region, which a screen reader announces, reads `text`. */
async function announced(text: string): Promise<void> {
  await waitFor(() =>
    expect(
      screen.getAllByRole('status').map((element) => element.textContent),
    ).toContain(text),
  );
}

/**
 * Answers each disk check only when the test says so, and records what the list's status region reads after each
 * change, so a repeated identical announcement can be told apart from one that never changed.
 */
function heldChecks() {
  const waiting: (() => void)[] = [];
  const answer = (name: string) =>
    new Promise<Response>((resolve) =>
      waiting.push(() => resolve(json({ data: checkResult(name) }))),
    );
  const release = async () => {
    await waitFor(() => expect(waiting.length).toBeGreaterThan(0));
    await act(async () => {
      for (const resolve of waiting.splice(0)) resolve();
    });
  };
  return { answer, release, waiting };
}

function watchStatus(region: Element): string[] {
  const seen: string[] = [];
  new MutationObserver(() => seen.push(region.textContent ?? '')).observe(
    region,
    { childList: true, characterData: true, subtree: true },
  );
  return seen;
}

/** The list's own status region, which stays in the page while checks come and go. */
function listStatus(): Element {
  return document.querySelector('p.sr-only[role="status"]')!;
}

/** Opens a disk's row menu and presses one of its actions. */
async function rowAction(disk: string, action: string): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: `Actions for ${disk}` }));
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
}

describe('file storage page', () => {
  it('lists disks with a name link and a row menu, and checks only that disk', async () => {
    const api = server({ storage: () => json({ data: storageView() }) });
    await renderPage('/', api.fetch);
    const row = (await screen.findByRole('link', { name: 'archive' })).closest(
      'tr',
    )!;
    expect(within(row).getByText(/domain files\.example\.com/)).toBeTruthy();
    await rowAction('archive', 'Check storage');
    await waitFor(() => expect(api.checks).toHaveBeenCalledTimes(1));
    expect(api.checks).toHaveBeenCalledWith('archive');
    expect(await within(row).findByText('Read and write OK')).toBeTruthy();
    await announced('archive: Read and write OK');
  });

  it('checks every disk on "Check all disks", and one failure stays on its own row', async () => {
    const api = server({
      storage: () => json({ data: storageView() }),
      check: (name) =>
        name === 'local'
          ? json({ error: { message: 'Busy' } }, 500)
          : json({ data: checkResult(name) }),
    });
    await renderPage('/', api.fetch);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Check all disks' }),
    );
    await waitFor(() => expect(api.checks).toHaveBeenCalledTimes(2));
    const local = screen.getByRole('link', { name: 'local' }).closest('tr')!;
    const archive = screen
      .getByRole('link', { name: 'archive' })
      .closest('tr')!;
    expect(await within(local).findByRole('alert')).toHaveTextContent(
      'The check could not be run.',
    );
    expect(await within(archive).findByText('Read and write OK')).toBeTruthy();
    expect(within(archive).queryByRole('alert')).toBeNull();
    await announced('All disks checked. OK: 1. Failed or not run: 1.');
  });

  it('announces a repeated single-disk check again, even with the same result', async () => {
    const held = heldChecks();
    const api = server({
      storage: () => json({ data: storageView() }),
      check: held.answer,
    });
    await renderPage('/', api.fetch);
    const row = (await screen.findByRole('link', { name: 'archive' })).closest(
      'tr',
    )!;
    await rowAction('archive', 'Check storage');
    expect(await within(row).findByText('Checking…')).toBeTruthy();
    await held.release();
    const region = listStatus();
    await waitFor(() =>
      expect(region.textContent).toBe('archive: Read and write OK'),
    );
    const seen = watchStatus(region);
    await rowAction('archive', 'Check storage');
    // While the second check runs, the previous result is gone.
    await waitFor(() => expect(api.checks).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(region.textContent).toBe(''));
    expect(held.waiting).toHaveLength(1);
    await held.release();
    await waitFor(() =>
      expect(region.textContent).toBe('archive: Read and write OK'),
    );
    expect(region).toBe(listStatus());
    expect(seen).toEqual(['', 'archive: Read and write OK']);
  });

  it('announces a repeated "Check all disks" summary again, even when it is the same', async () => {
    const held = heldChecks();
    const api = server({
      storage: () => json({ data: storageView() }),
      check: held.answer,
    });
    await renderPage('/', api.fetch);
    const button = await screen.findByRole('button', {
      name: 'Check all disks',
    });
    const summary = 'All disks checked. OK: 2. Failed or not run: 0.';
    fireEvent.click(button);
    await waitFor(() => expect(held.waiting).toHaveLength(2));
    await held.release();
    const region = listStatus();
    await waitFor(() => expect(region.textContent).toBe(summary));
    const seen = watchStatus(region);
    await waitFor(() =>
      expect(button).not.toHaveAttribute('aria-disabled', 'true'),
    );
    fireEvent.click(button);
    await waitFor(() => expect(held.waiting).toHaveLength(2));
    expect(region.textContent).toBe('');
    await held.release();
    await waitFor(() => expect(region.textContent).toBe(summary));
    expect(region).toBe(listStatus());
    expect(seen).toEqual(['', summary]);
  });

  it('keeps a check answered while an older refresh is still in flight', async () => {
    let refresh: ((value: Response) => void) | undefined;
    let reads = 0;
    const earlier = {
      ...checkResult('local', false),
      checkedAt: '2020-01-01T00:00:00.000Z',
    };
    const view = storageView({
      disks: [disk('local', { lastCheck: earlier })],
    });
    const api = server({
      storage: () => {
        reads += 1;
        if (reads === 1) return json({ data: view });
        // The refresh answers last, with what the server knew before the check.
        return new Promise<Response>((resolve) => (refresh = resolve));
      },
    });
    await renderPage('/', api.fetch);
    const row = (await screen.findByRole('link', { name: 'local' })).closest(
      'tr',
    )!;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(refresh).toBeDefined());
    // While the refresh runs, Refresh shows it and ignores another press.
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(reads).toBe(2);
    await rowAction('local', 'Check storage');
    expect(await within(row).findByText('Read and write OK')).toBeTruthy();
    await act(async () => refresh!(json({ data: view })));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute(
        'aria-busy',
        'false',
      ),
    );
    expect(within(row).getByText('Read and write OK')).toBeTruthy();
    expect(within(row).queryByText('Check failed')).toBeNull();
  });

  it('checks each complete disk without a result once, when the page first loads', async () => {
    const held = heldChecks();
    const names = ['fine', 'broken', 'checked', 'incomplete'];
    const api = server({
      storage: () =>
        json({
          data: storageView({
            disks: names.map((name) =>
              disk(name, {
                complete: name !== 'incomplete',
                lastCheck: name === 'checked' ? checkResult(name) : null,
              }),
            ),
          }),
        }),
      check: async (name) => {
        const answer = await held.answer(name);
        return name === 'broken'
          ? json({ error: { message: 'Busy' } }, 500)
          : answer;
      },
    });
    await renderPage('/', api.fetch);
    const row = (name: string) =>
      within(screen.getByRole('link', { name }).closest('tr')!);
    // Both start before either answers.
    await waitFor(() => expect(held.waiting).toHaveLength(2));
    expect(row('fine').getByText('Checking…')).toBeTruthy();
    expect(row('broken').getByText('Checking…')).toBeTruthy();
    await held.release();
    expect(await row('fine').findByText('Read and write OK')).toBeTruthy();
    expect(await row('broken').findByRole('alert')).toHaveTextContent(
      'The check could not be run.',
    );
    await announced('All disks checked. OK: 1. Failed or not run: 1.');

    // Neither a refresh, which still finds no result, nor a visit to the details starts another.
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(api.reads).toHaveBeenCalledTimes(2));
    expect(await row('fine').findByText('Not checked')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'broken' }));
    await screen.findByRole('heading', { level: 1, name: /broken/ });
    fireEvent.click(screen.getByRole('link', { name: 'File storage' }));
    await screen.findByRole('link', { name: 'broken' });
    expect(api.checks.mock.calls).toEqual([['fine'], ['broken']]);
  });

  it('shows the check started on entry in the details of a disk opened directly', async () => {
    const held = heldChecks();
    const api = server({
      storage: () =>
        json({
          data: storageView({ disks: [disk('local', { lastCheck: null })] }),
        }),
      check: held.answer,
    });
    await renderPage('/?disk=local', api.fetch);
    await waitFor(() => expect(held.waiting).toHaveLength(1));
    expect(screen.getByRole('button', { name: 'Check disk' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await held.release();
    expect(await screen.findByText('Read and write OK')).toBeTruthy();
    expect(api.checks).toHaveBeenCalledTimes(1);
  });

  it('offers no check actions without the check grant', async () => {
    const api = server({
      storage: () =>
        json({
          data: storageView({
            canCheck: false,
            disks: [disk('local', { lastCheck: null })],
          }),
        }),
    });
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'local' });
    expect(
      screen.queryByRole('button', { name: 'Check all disks' }),
    ).toBeNull();
    // The row menu still leads to the disk's details.
    fireEvent.click(screen.getByRole('button', { name: 'Actions for local' }));
    expect(
      (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
    ).toEqual(['View configuration and diagnostics']);
    fireEvent.click(screen.getByRole('menuitem'));
    await screen.findByRole('heading', { level: 1, name: /local/ });
    expect(screen.queryByRole('button', { name: 'Check disk' })).toBeNull();
    expect(api.checks).not.toHaveBeenCalled();
  });

  it('offers "Check all disks" in the page header only on the disks tab', async () => {
    const api = server({ storage: () => json({ data: storageView() }) });
    await renderPage('/?tab=usages', api.fetch);
    const refresh = await screen.findByRole('button', { name: 'Refresh' });
    expect(
      screen.queryByRole('button', { name: 'Check all disks' }),
    ).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: /Storage/ }));
    const all = await screen.findByRole('button', { name: 'Check all disks' });
    expect(all.closest('header')).not.toBeNull();
    expect(all.nextElementSibling).toBe(refresh);
  });

  it('explains changing the default only when there is another disk to choose', async () => {
    const note = 'Changing the default disk only affects new uploads.';
    let view = storageView();
    const api = server({ storage: () => json({ data: view }) });
    await renderPage('/', api.fetch);
    expect(await screen.findByText(note)).toBeTruthy();
    view = storageView({ disks: [disk('local', { isDefault: true })] });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => expect(screen.queryByText(note)).toBeNull());
  });

  it('explains how to add a disk when none is configured', async () => {
    const api = server({
      storage: () => json({ data: storageView({ disks: [] }) }),
    });
    await renderPage('/', api.fetch);
    expect(await screen.findByText('No disk is configured')).toBeTruthy();
    expect(screen.getByText('drive.disks')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Check all disks' }),
    ).toBeNull();
  });

  it('says that no feature stores files, and where later ones would', async () => {
    const api = server({
      storage: () => json({ data: storageView({ usages: [] }) }),
    });
    await renderPage('/', api.fetch);
    fireEvent.click(await screen.findByRole('tab', { name: /Features/ }));
    expect(await screen.findByText('No feature stores files yet')).toBeTruthy();
    expect(
      screen.getByText(/store files on local by default/, { exact: false }),
    ).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps the last inventory when a refresh fails, and says why', async () => {
    let answer: Response = json({ data: storageView() });
    const api = server({ storage: () => answer });
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'local' });
    answer = json({ error: { message: 'Forbidden' } }, 403);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You no longer have permission to view file storage.',
    );
    expect(screen.getByRole('link', { name: 'local' })).toBeTruthy();
    answer = json({ error: { message: 'Down' } }, 503);
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Refresh failed. Showing the last loaded data.',
      ),
    );
    expect(screen.getByRole('link', { name: 'archive' })).toBeTruthy();
  });

  it('shows the list for an empty ?disk=', async () => {
    const api = server({ storage: () => json({ data: storageView() }) });
    await renderPage('/?disk=', api.fetch);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'File storage' }),
    ).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'local' })).toBeTruthy();
  });

  it('loads a disk opened directly without showing the list header first, and leads back through the breadcrumb alone', async () => {
    let answer: (value: Response) => void = () => {};
    const api = server({
      storage: () => new Promise<Response>((resolve) => (answer = resolve)),
    });
    await renderPage('/?disk=archive', api.fetch);
    expect(screen.queryByRole('heading', { name: 'File storage' })).toBeNull();
    await waitFor(() => expect(api.reads).toHaveBeenCalled());
    expect(screen.queryByRole('heading', { name: 'File storage' })).toBeNull();
    await act(async () => answer(json({ data: storageView() })));
    expect(
      await screen.findByRole('heading', { level: 1, name: /archive/ }),
    ).toBeTruthy();
    // Download links read their own source, not the visibility's.
    const urls = screen.getByText('Download links').closest('div')!;
    expect(within(urls).getByText('Configuration')).toBeTruthy();
    expect(screen.getByText('files.example.com')).toBeTruthy();
    expect(
      screen.queryByRole('link', { name: 'Back to file storage' }),
    ).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'File storage' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'File storage' }),
    ).toBeTruthy();
  });

  it('says a missing disk is not configured, with a way back', async () => {
    const api = server({ storage: () => json({ data: storageView() }) });
    await renderPage('/?disk=missing', api.fetch);
    expect(
      await screen.findByText('Disk missing is not configured.'),
    ).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Back to file storage' }),
    ).toBeTruthy();
  });

  it('shows the key of a temporary file a failed delete left behind, and labels each step', async () => {
    const view = storageView({
      disks: [
        disk('local', {
          isDefault: true,
          lastCheck: checkResult('local', false),
        }),
      ],
    });
    const api = server({ storage: () => json({ data: view }) });
    await renderPage('/?disk=local', api.fetch);
    expect(
      await screen.findByText('nocobase-check/left-behind.txt'),
    ).toBeTruthy();
    expect(
      screen.getByText('Deleting failed (AccessDenied)', { exact: false }),
    ).toBeTruthy();
    expect(screen.getAllByRole('img', { name: 'Passed' })).toHaveLength(3);
    expect(screen.getByRole('img', { name: 'Failed' })).toBeTruthy();
  });

  it('copies the config.yml example and confirms it', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    try {
      const api = server({ storage: () => json({ data: storageView() }) });
      await renderPage('/?disk=archive', api.fetch);
      const toggle = await screen.findByRole('button', {
        name: 'How to change',
      });
      expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
      fireEvent.click(toggle);
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
      expect(await screen.findByText('Copied')).toBeTruthy();
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('driver: oss'),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('switches tabs with the arrow keys and ties each tab to its panel', async () => {
    const api = server({ storage: () => json({ data: storageView() }) });
    await renderPage('/', api.fetch);
    const disks = await screen.findByRole('tab', { name: /Storage/ });
    expect(disks).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel');
    expect(disks.getAttribute('aria-controls')).toBe(panel.id);
    disks.focus();
    fireEvent.keyDown(disks, { key: 'ArrowRight' });
    const features = screen.getByRole('tab', { name: /Features/ });
    await waitFor(() =>
      expect(features).toHaveAttribute('aria-selected', 'true'),
    );
    expect(await screen.findByText('No feature stores files yet')).toBeTruthy();
  });
});

/** A view for an administrator, with an editable disk of the plugin's driver that nothing uses yet. */
function configurable(
  overrides: Partial<StorageDisk['management']> = {},
  configuration: Partial<FileStorageView['configuration']> = {},
): FileStorageView {
  const view = storageView();
  return {
    ...view,
    configuration: {
      ...view.configuration,
      canConfigure: true,
      ...configuration,
    },
    disks: [
      ...view.disks,
      disk('attic', {
        driver: 'shelf',
        source: 'store',
        management: {
          editable: true,
          readonlyReason: null,
          restorable: false,
          restoredVisibility: null,
          deletable: true,
          deleteRefusal: null,
          references: [],
          readonlyFields: [],
          values: { shelf: 'top', 'access.kind': 'pin', dusty: false, rows: 3 },
          secrets: { 'access.pin': true },
          ...overrides,
        },
      }),
    ],
  };
}

/** The same view with other properties of the disk itself. */
function atticAs(
  overrides: Partial<StorageDisk>,
  management: Partial<StorageDisk['management']> = {},
): FileStorageView {
  const view = configurable(management);
  return {
    ...view,
    disks: view.disks.map((item) =>
      item.name === 'attic' ? { ...item, ...overrides } : item,
    ),
  };
}

/** The entries of a disk's menu that change it, each with why it is disabled, or null. Closes the menu again. */
async function menuOf(disk: string): Promise<Record<string, string | null>> {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: `Actions for ${disk}` }));
  const entries: Record<string, string | null> = {};
  for (const item of await screen.findAllByRole('menuitem')) {
    const name = item.textContent;
    if (
      name === 'Check storage' ||
      name === 'View configuration and diagnostics'
    )
      continue;
    if (item.getAttribute('aria-disabled') !== 'true') {
      entries[name] = null;
      continue;
    }
    await user.hover(item);
    await waitFor(() => expect(item).toHaveAccessibleDescription());
    entries[name] = document.getElementById(
      item.getAttribute('aria-describedby')!,
    )!.textContent;
  }
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  return entries;
}

/** Serves the page and the requests that change disks; `answer` replies to those, and each is recorded. */
function settingsServer(
  view: () => FileStorageView,
  answer: (method: string, path: string) => Response | Promise<Response> = () =>
    json({
      data: { disk: 'attic', revision: 'r2', check: null, takesEffect: 'now' },
    }),
) {
  const requests: { method: string; path: string; body: unknown }[] = [];
  const reads = vi.fn();
  const fetch = async (request: Request) => {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/file/storage') {
      reads();
      return json({ data: view() });
    }
    const path = url.pathname.replace('/api/file', '') + url.search;
    const text = await request.text();
    requests.push({
      method: request.method,
      path,
      body: text ? JSON.parse(text) : null,
    });
    return answer(request.method, path);
  };
  return { fetch, requests, reads };
}

function refused(
  reason: string,
  error: Record<string, unknown> = {},
  status = 422,
): Response {
  return json({ error: { message: 'English only', reason, ...error } }, status);
}

function type(label: string | RegExp, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function press(name: string | RegExp): void {
  fireEvent.click(screen.getByRole('button', { name }));
}

async function choose(label: string | RegExp, option: string): Promise<void> {
  await userEvent.click(screen.getByLabelText(label));
  await userEvent.click(await screen.findByRole('option', { name: option }));
}

/** Opens "Add storage" and chooses a type. */
async function addDisk(label: string): Promise<HTMLElement> {
  fireEvent.click(await screen.findByRole('button', { name: 'Add storage' }));
  const dialog = await screen.findByRole('dialog', { name: 'Add storage' });
  await choose('Storage type', label);
  return dialog;
}

describe('disk settings', () => {
  it('adds a disk of a plugin driver with the fields its server part describes', async () => {
    const api = settingsServer(configurable);
    await renderPage('/', api.fetch);
    await addDisk('Shelf');
    // A field fixed later is marked as required now, and an unset choice reads as the option it stands for.
    expect(screen.getByText('Shelf name')).toHaveTextContent('*');
    expect(screen.getByLabelText('Finish')).toHaveTextContent('Plain');
    press('Add');
    // Nothing is sent while a required value is missing, and the first one gets the focus.
    expect(await screen.findAllByText('Enter a value.')).toHaveLength(2);
    expect(screen.getByLabelText(/^Name/)).toHaveFocus();
    expect(api.requests).toEqual([]);
    type(/^Name/, 'attic');
    expect(
      screen.getByText('A disk with this name already exists.'),
    ).toBeTruthy();
    type(/^Name/, 'cellar');
    type(/^Shelf name/, ' low ');
    // A field that depends on another one shows only with it.
    expect(screen.queryByLabelText('PIN')).toBeNull();
    await choose('Access', 'With a PIN');
    type('PIN', '1234');
    press('Advanced settings');
    type('Rows', '12');
    press('Add');
    expect(await screen.findByText('Enter 9 or less.')).toBeTruthy();
    type('Rows', '4');
    press('Add');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(api.requests).toEqual([
      {
        method: 'POST',
        path: '/disks',
        body: {
          revision: 'r1',
          name: 'cellar',
          driver: 'shelf',
          values: {
            shelf: 'low',
            'access.kind': 'pin',
            'access.pin': '1234',
            rows: 4,
          },
        },
      },
    ]);
    // The page reads the disks again.
    await waitFor(() => expect(api.reads).toHaveBeenCalledTimes(2));
  });

  it('asks for both keys of a new S3 disk, or for none with the role of the server', async () => {
    const api = settingsServer(configurable);
    await renderPage('/', api.fetch);
    await addDisk('S3-compatible storage');
    expect(screen.getByLabelText('Credentials')).toHaveTextContent(
      'Access keys',
    );
    type(/^Name/, 'cloud');
    type(/^Bucket/, 'files');
    type(/^accessKeyId/, 'id');
    press('Add');
    expect(await screen.findAllByText('Enter a value.')).toHaveLength(1);
    expect(screen.getByLabelText(/^secretAccessKey/)).toHaveFocus();
    type(/^secretAccessKey/, 'secret');
    press('Test connection');
    await waitFor(() => expect(api.requests).toHaveLength(1));
    await choose('Credentials', 'IAM role');
    expect(screen.queryByLabelText(/^accessKeyId/)).toBeNull();
    expect(screen.queryByLabelText(/^secretAccessKey/)).toBeNull();
    press('Add');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      api.requests.map(({ body }) => (body as { values: unknown }).values),
    ).toEqual([
      {
        bucket: 'files',
        'credentials.accessKeyId': 'id',
        'credentials.secretAccessKey': 'secret',
      },
      { bucket: 'files' },
    ]);
  });

  it.each([
    [true, 'Access keys', 'IAM role'],
    [false, 'IAM role', 'Access keys'],
  ])(
    'switches the credentials of an S3 disk (keys saved: %s)',
    async (saved, current, next) => {
      const secrets = {
        'credentials.accessKeyId': saved,
        'credentials.secretAccessKey': saved,
      };
      const api = settingsServer(() => {
        const view = configurable({ values: { bucket: 'files' }, secrets });
        return {
          ...view,
          disks: view.disks.map((item) =>
            item.name === 'attic' ? { ...item, driver: 's3' } : item,
          ),
        };
      });
      await renderPage('/', api.fetch);
      await screen.findByRole('link', { name: 'attic' });
      await rowAction('attic', 'Edit');
      expect(await screen.findByLabelText('Credentials')).toHaveTextContent(
        current,
      );
      await choose('Credentials', next);
      if (saved) {
        // Back and forth again: the saved keys stay as they are until the other choice is saved.
        await choose('Credentials', current);
        expect(screen.getByLabelText(/^accessKeyId/)).toHaveAttribute(
          'placeholder',
          'Set. Leave empty to keep it.',
        );
        await choose('Credentials', next);
      } else {
        press('Save');
        expect(await screen.findAllByText('Enter a value.')).toHaveLength(2);
        type(/^accessKeyId/, 'id');
        type(/^secretAccessKey/, 'secret');
      }
      press('Save');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(api.requests.map(({ body }) => body)).toEqual([
        {
          revision: 'r1',
          values: {
            'credentials.accessKeyId': saved ? null : 'id',
            'credentials.secretAccessKey': saved ? null : 'secret',
          },
        },
      ]);
    },
  );

  it('requires both keys only while the service address differs', async () => {
    const api = settingsServer(() => {
      const view = configurable({
        values: { bucket: 'files', endpoint: 'https://original.test' },
        secrets: {
          'credentials.accessKeyId': true,
          'credentials.secretAccessKey': true,
        },
      });
      return {
        ...view,
        disks: view.disks.map((item) =>
          item.name === 'attic' ? { ...item, driver: 's3' } : item,
        ),
      };
    });
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    const key = await screen.findByLabelText(/^secretAccessKey/);
    type(/^Endpoint/, '');
    expect(key).toHaveAccessibleDescription(
      'The address changed. Re-enter this value.',
    );
    press('Test connection');
    type(/^Endpoint/, 'https://other.test');
    type(/^accessKeyId/, 'id');
    press('Save');
    expect(key).toHaveFocus();
    expect(api.requests).toHaveLength(0);
    type(/^Endpoint/, 'https://original.test');
    expect(key).toHaveAttribute('placeholder', 'Set. Leave empty to keep it.');
    expect(key).not.toHaveAttribute('aria-invalid');
  });

  it('says at the credentials that keys of the deployment cannot be removed here', async () => {
    const message = 'The deployment sets this value.';
    const api = settingsServer(
      () => {
        const view = configurable({
          values: { bucket: 'files' },
          secrets: {
            'credentials.accessKeyId': true,
            'credentials.secretAccessKey': true,
          },
        });
        return {
          ...view,
          disks: view.disks.map((item) =>
            item.name === 'attic' ? { ...item, driver: 's3' } : item,
          ),
        };
      },
      () =>
        refused('DISK_FIELD_READONLY', {
          fieldViolations: [
            { field: 'credentials.accessKeyId', description: 'English only' },
          ],
          localizedMessage: { locale: 'en-US', message },
        }),
    );
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    await screen.findByLabelText('Credentials');
    await choose('Credentials', 'IAM role');
    press('Save');
    await screen.findByText(message);
    expect(screen.getByLabelText('Credentials')).toHaveAccessibleDescription(
      message,
    );
    await choose('Credentials', 'Access keys');
    expect(screen.queryByText(message)).toBeNull();
  });

  it('shows where a local disk keeps its files instead of asking for a path', async () => {
    const api = settingsServer(configurable);
    await renderPage('/', api.fetch);
    await addDisk('Local disk');
    type(/^Name/, 'reports');
    expect(
      screen.getByText('Files are stored in storage/uploads/reports.'),
    ).toBeTruthy();
  });

  it('changes only what was edited, and never shows or resends a saved credential', async () => {
    const api = settingsServer(configurable);
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    await screen.findByRole('dialog', { name: 'Edit storage' });
    expect(screen.getByLabelText(/^Shelf name/)).toBeDisabled();
    const pin = screen.getByLabelText('PIN');
    expect(pin).toHaveValue('');
    expect(pin).toHaveAttribute('placeholder', 'Set. Leave empty to keep it.');
    press('Advanced settings');
    type('Rows', '5');
    press('Test connection');
    await waitFor(() => expect(api.requests).toHaveLength(1));
    press('Remove PIN');
    expect(pin).toBeDisabled();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled(),
    );
    press('Save');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(api.requests).toEqual([
      {
        method: 'POST',
        path: '/disks/check',
        body: { disk: 'attic', values: { rows: 5 } },
      },
      {
        method: 'PATCH',
        path: '/disks/attic',
        body: { revision: 'r1', values: { rows: 5, 'access.pin': null } },
      },
    ]);
  });

  it('keeps the dialog open with the failed step, or the message under its field', async () => {
    const check = checkResult('attic', false);
    const steps = check.steps.map((step) =>
      step.step === 'write'
        ? { ...step, status: 'failed', reason: 'WRITE_FAILED' }
        : step,
    );
    let answer = refused('DISK_CHECK_FAILED', {
      metadata: { check: { ...check, steps } },
    });
    const api = settingsServer(configurable, () => answer);
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    press('Advanced settings');
    type('Rows', '5');
    press('Save');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Not saved: the storage did not pass the check.',
    );
    expect(within(alert).getByText(/Deleting failed/)).toBeTruthy();
    // Nothing was written, so there is nothing to remove by hand.
    expect(within(alert).queryByText(/still on the disk/)).toBeNull();
    // Folded away again, the field a refusal names is brought back.
    press('Advanced settings');
    await waitFor(() => expect(screen.queryByLabelText('Rows')).toBeNull());
    answer = refused('DISK_SETTING_INVALID', {
      fieldViolations: [{ field: 'values.rows', description: 'Bad.' }],
      localizedMessage: { locale: 'en-US', message: 'Too many rows.' },
    });
    press('Save');
    const message = await screen.findByText('Too many rows.');
    expect(screen.getByLabelText('Rows')).toHaveAccessibleDescription(
      message.textContent!,
    );
  });

  it('keeps what was typed when someone else saved first, and saves on top of it', async () => {
    let revision = 'r1';
    let rows = 3;
    const api = settingsServer(
      () => {
        const view = configurable(
          {
            values: { shelf: 'top', 'access.kind': 'pin', dusty: true, rows },
          },
          { revision },
        );
        return view;
      },
      () =>
        revision === 'r1'
          ? ((revision = 'r2'),
            (rows = 7),
            refused('CONFIG_REVISION_CONFLICT', {}, 409))
          : json({
              data: {
                disk: 'attic',
                revision: 'r3',
                check: null,
                takesEffect: 'now',
              },
            }),
    );
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    type('PIN', '9876');
    press('Save');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Someone else changed the settings.',
    );
    press('Advanced settings');
    await waitFor(() => expect(screen.getByLabelText('Rows')).toHaveValue('7'));
    press('Save');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(api.requests.at(-1)?.body).toEqual({
      revision: 'r2',
      values: { 'access.pin': '9876' },
    });
  });

  it('asks before unsaved changes are lost', async () => {
    const api = settingsServer(configurable);
    await renderPage('/', api.fetch);
    await addDisk('Shelf');
    type(/^Name/, 'cellar');
    press('Cancel');
    fireEvent.click(
      await screen.findByRole('button', { name: 'Keep editing' }),
    );
    expect(screen.getByLabelText(/^Name/)).toHaveValue('cellar');
    press('Cancel');
    fireEvent.click(
      await screen.findByRole('button', { name: 'Discard changes' }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it("shows a plugin's own form for its driver, with the dialog's validation and saving", async () => {
    function ShelfForm({
      values,
      onChange,
      errors,
    }: DiskSettingsFormProps): ReactElement {
      return (
        <label>
          Pick a shelf
          <input
            value={String(values.shelf ?? '')}
            onChange={(event) => onChange('shelf', event.target.value)}
          />
          <span>{errors.shelf}</span>
        </label>
      );
    }
    class ShelfProvider extends ServiceProvider<ClientApplication> {
      public readonly name: string = '@example/plugin-shelf';
      public override boot(): Promise<void> {
        this.app.container.resolve(clientDriveDriversToken).register({
          driver: 'shelf',
          settingsForm: () => Promise.resolve({ default: ShelfForm }),
        });
        return Promise.resolve();
      }
    }
    const shelf = defineClientPlugin({
      packageName: '@example/plugin-shelf',
      serviceProviders: [ShelfProvider],
    });
    const api = settingsServer(configurable);
    await renderWithApp(<FileStoragePage />, {
      plugins: [file(), shelf()],
      namespace: NAMESPACE,
      fetch: api.fetch,
    });
    await addDisk('Shelf');
    type(/^Name/, 'cellar');
    await screen.findByLabelText(/Pick a shelf/);
    expect(screen.queryByLabelText(/^Shelf name/)).toBeNull();
    press('Add');
    expect(await screen.findByText('Enter a value.')).toBeTruthy();
    type(/Pick a shelf/, 'low');
    press('Add');
    await waitFor(() => expect(api.requests).toHaveLength(1));
    expect(api.requests[0]?.body).toMatchObject({
      name: 'cellar',
      values: { shelf: 'low' },
    });
  });

  it.each([
    [
      'Set as default',
      { method: 'PUT', path: '/storage/default' },
      { disk: 'attic', revision: 'r1' },
    ],
    [
      'Restore deployment settings',
      { method: 'PATCH', path: '/disks/attic' },
      { restore: true, revision: 'r1' },
    ],
    ['Delete', { method: 'DELETE', path: '/disks/attic?revision=r1' }, null],
  ])('asks before "%s" and reloads', async (action, request, body) => {
    const api = settingsServer(() => configurable({ restorable: true }));
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', action);
    const dialog = await screen.findByRole('alertdialog');
    expect(api.requests).toEqual([]);
    fireEvent.click(within(dialog).getByRole('button', { name: action }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(api.requests).toEqual([{ ...request, body }]);
    await waitFor(() => expect(api.reads).toHaveBeenCalledTimes(2));
  });

  it('says in the confirmation why a deletion was refused', async () => {
    const api = settingsServer(configurable, () =>
      refused('DISK_NOT_DELETABLE', {
        metadata: { refusal: 'referenced', references: ['knowledge.disk'] },
      }),
    );
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Delete');
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'The disk was not deleted. Used by the settings knowledge.disk. Change them first.',
    );
  });

  it('says why an entry is disabled on hover and on keyboard focus, and never runs it', async () => {
    const user = userEvent.setup();
    const api = settingsServer(() =>
      configurable({ deletable: false, deleteRefusal: 'hasFiles' }),
    );
    await renderPage('/', api.fetch);
    await screen.findByRole('link', { name: 'attic' });
    const reason = 'Files are still stored on this disk.';
    await user.click(screen.getByRole('button', { name: 'Actions for attic' }));
    const remove = await screen.findByRole('menuitem', { name: 'Delete' });
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    // One line: the reason is in the tooltip, not in the entry.
    expect(remove).toHaveTextContent(/^Delete$/);
    expect(screen.queryByText(reason)).toBeNull();
    await user.hover(remove);
    expect(await screen.findByText(reason)).toBeTruthy();
    await user.click(remove);
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeTruthy();
    await user.hover(screen.getByRole('menuitem', { name: 'Edit' }));
    await waitFor(() => expect(screen.queryByText(reason)).toBeNull());

    await user.keyboard('{End}');
    expect(remove).toHaveFocus();
    expect(await screen.findByText(reason)).toBeTruthy();
    expect(remove).toHaveAccessibleDescription(reason);
    await user.keyboard('{Enter} ');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(api.requests).toEqual([]);
  });

  it.each<{
    title: string;
    view: () => FileStorageView;
    menu: Record<string, string | null>;
  }>([
    {
      title: 'a disk nothing keeps from changing',
      view: configurable,
      menu: { Edit: null, 'Set as default': null, Delete: null },
    },
    {
      title: 'a built-in disk',
      view: () => configurable({ deletable: false, deleteRefusal: 'builtin' }),
      menu: { Edit: null, 'Set as default': null },
    },
    {
      title: 'a disk of the application code',
      view: () =>
        configurable({
          editable: false,
          readonlyReason: 'code',
          deletable: false,
          deleteRefusal: 'code',
        }),
      menu: { 'Set as default': null },
    },
    {
      title: 'a disk of config.yml changed on the page',
      view: () =>
        configurable({
          restorable: true,
          deletable: false,
          deleteRefusal: 'deployment',
        }),
      menu: {
        Edit: null,
        'Set as default': null,
        'Restore deployment settings': null,
      },
    },
    {
      title: 'the default disk',
      view: () =>
        atticAs(
          { isDefault: true },
          { deletable: false, deleteRefusal: 'default' },
        ),
      menu: {
        Edit: null,
        Delete: 'This is the default disk. Choose another default first.',
      },
    },
    {
      title: 'the default disk that the deployment made public',
      view: () =>
        atticAs(
          { isDefault: true },
          {
            deletable: false,
            deleteRefusal: 'deployment',
            restorable: true,
            restoredVisibility: 'public',
          },
        ),
      menu: {
        Edit: null,
        'Restore deployment settings':
          'This is the default disk, and restoring would make it public. Choose another default first.',
      },
    },
    {
      title: 'a disk a setting names',
      view: () =>
        configurable({
          deletable: false,
          deleteRefusal: 'referenced',
          references: ['knowledge.disk'],
        }),
      menu: {
        Edit: null,
        'Set as default': null,
        Delete: 'Used by the settings knowledge.disk. Change them first.',
      },
    },
    {
      title: 'a public disk',
      view: () => atticAs({ visibility: 'public' }),
      menu: {
        Edit: null,
        'Set as default': 'Only a private disk can be the default.',
        Delete: null,
      },
    },
    {
      title: 'a disk whose last check failed',
      view: () => atticAs({ lastCheck: checkResult('attic', false) }),
      menu: {
        Edit: null,
        'Set as default': 'The last check failed. Check the disk again first.',
        Delete: null,
      },
    },
    {
      title: 'a disk whose last check failed, for someone who cannot repeat it',
      view: () => ({
        ...atticAs({ lastCheck: checkResult('attic', false) }),
        canCheck: false,
      }),
      menu: { Edit: null, 'Set as default': null, Delete: null },
    },
    {
      title: 'a read-only configuration',
      view: () =>
        configurable(
          {
            editable: false,
            readonlyReason: 'storeDisabled',
            deletable: false,
            deleteRefusal: 'readonly',
          },
          { defaultWritable: false, readonlyReason: 'storeDisabled' },
        ),
      menu: {
        Edit: 'Saving settings at runtime is turned off.',
        'Set as default': 'Saving settings at runtime is turned off.',
        Delete: 'This disk cannot be changed here.',
      },
    },
  ])(
    'offers the same actions in the list and in the details of $title',
    async ({ view, menu }) => {
      const api = settingsServer(view);
      await renderPage('/', api.fetch);
      const link = await screen.findByRole('link', { name: 'attic' });
      expect(await menuOf('attic')).toEqual(menu);
      fireEvent.click(link);
      await screen.findByRole('heading', { name: 'Basic configuration' });
      // An available Edit is the button beside the menu.
      const edit = menu['Edit'] === null;
      expect(screen.queryAllByRole('button', { name: 'Edit' })).toHaveLength(
        edit ? 1 : 0,
      );
      expect({
        ...(edit && { Edit: null }),
        ...(await menuOf('attic')),
      }).toEqual(menu);
      // The details spell the reasons out, for a phone, which cannot hover.
      const reasons = new Set(Object.values(menu).filter(Boolean));
      const section = screen.queryByRole('region', {
        name: 'Unavailable actions',
      });
      expect(section !== null).toBe(reasons.size > 0);
      for (const reason of reasons)
        expect(within(section!).getAllByText(reason!)).toHaveLength(1);
    },
  );

  /** The view with "attic" as a local disk, edited with the built-in local form. */
  const localAs = (
    values: Record<string, string | number>,
    overrides: Partial<StorageDisk> = {},
    management: Partial<StorageDisk['management']> = {},
  ) =>
    atticAs(
      {
        driver: 'fs',
        visibility: values.visibility as 'public' | 'private',
        ...overrides,
      },
      { values, secrets: {}, ...management },
    );
  const editAttic = async () => {
    await screen.findByRole('link', { name: 'attic' });
    await rowAction('attic', 'Edit');
    await screen.findByRole('dialog', { name: 'Edit storage' });
  };

  it.each([
    {
      from: 'Private',
      to: 'Public',
      warning:
        'Changing the visibility does not update the permissions of files already in this storage. Once it is public, old private files will be exposed, and newly uploaded files will be public too.',
      confirm: 'Make public',
      saved: { visibility: 'public', url: 'https://files.example.com' },
    },
    {
      from: 'Public',
      to: 'Private',
      warning:
        'Changing the visibility does not update the permissions of files already in this storage. Once it is private, old public direct links will stop working.',
      confirm: 'Make private',
      saved: { visibility: 'private' },
    },
  ])(
    'asks before the visibility changes from $from to $to, and applies it only when confirmed',
    async ({ from, to, warning, confirm, saved }) => {
      const api = settingsServer(() =>
        localAs({
          visibility: from.toLowerCase(),
          ...(from === 'Public' && { url: 'https://old.example.com' }),
        }),
      );
      await renderPage('/', api.fetch);
      await editAttic();
      const visibility = screen.getByLabelText(/^Visibility/);
      await choose(/^Visibility/, to);
      let question = await screen.findByRole('alertdialog');
      expect(question).toHaveTextContent(warning);
      fireEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(visibility).toHaveTextContent(from);

      await choose(/^Visibility/, to);
      question = await screen.findByRole('alertdialog');
      fireEvent.click(within(question).getByRole('button', { name: confirm }));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(visibility).toHaveTextContent(to);
      // Returning to what is saved changes nothing, so nothing is asked.
      await choose(/^Visibility/, from);
      expect(visibility).toHaveTextContent(from);
      expect(screen.queryByRole('alertdialog')).toBeNull();

      await choose(/^Visibility/, to);
      question = await screen.findByRole('alertdialog');
      fireEvent.click(within(question).getByRole('button', { name: confirm }));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      if (to === 'Public') type('Public address', 'https://files.example.com');
      else expect(screen.queryByLabelText('Public address')).toBeNull();
      press('Save');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(api.requests.map(({ body }) => body)).toEqual([
        { revision: 'r1', values: saved },
      ]);
    },
  );

  it.each([
    {
      title: 'the built-in disk',
      view: () =>
        localAs(
          { visibility: 'private' },
          { isDefault: true },
          {
            deletable: false,
            deleteRefusal: 'builtin',
            readonlyFields: ['visibility', 'url'],
          },
        ),
      note: 'This storage is built in, so only its maximum size per file can change.',
    },
    {
      title: 'a private local disk that is the default',
      view: () => localAs({ visibility: 'private' }, { isDefault: true }),
      note: 'The default storage must be private. To make this one public, set another storage as the default first.',
    },
  ])(
    'opens the advanced settings of $title, where all that can change is',
    async ({ view, note }) => {
      const api = settingsServer(view);
      await renderPage('/', api.fetch);
      await editAttic();
      const visibility = screen.getByLabelText(/^Visibility/);
      expect(visibility).toBeDisabled();
      expect(visibility).toHaveAccessibleDescription(note);
      type('Maximum size per file', '50');
      press('Save');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(api.requests.map(({ body }) => body)).toEqual([
        { revision: 'r1', values: { maxFileSizeMb: 50 } },
      ]);
    },
  );

  it('keeps the advanced settings closed while something above them can change', async () => {
    const api = settingsServer(() => localAs({ visibility: 'private' }));
    await renderPage('/', api.fetch);
    await editAttic();
    expect(screen.queryByLabelText('Maximum size per file')).toBeNull();
  });

  it.each([
    ['public', /old private files will be exposed/],
    ['private', null],
  ] as const)(
    'warns before restoring a private disk to %s when that changes who can read it',
    async (restoredVisibility, warning) => {
      const api = settingsServer(() =>
        configurable({ restorable: true, restoredVisibility }),
      );
      await renderPage('/', api.fetch);
      await screen.findByRole('link', { name: 'attic' });
      await rowAction('attic', 'Restore deployment settings');
      const dialog = await screen.findByRole('alertdialog');
      if (warning)
        expect(within(dialog).getByRole('note')).toHaveTextContent(warning);
      else expect(within(dialog).queryByRole('note')).toBeNull();
    },
  );

  it('marks a built-in disk in the list and in its details', async () => {
    const help =
      'Built-in system storage. It is protected and cannot be deleted.';
    const api = settingsServer(() =>
      configurable({ deletable: false, deleteRefusal: 'builtin' }),
    );
    await renderPage('/', api.fetch);
    const link = await screen.findByRole('link', { name: 'attic' });
    const badge = within(link.closest('tr')!).getByRole('note', {
      name: `Built-in, ${help}`,
    });
    await userEvent.hover(badge);
    expect(await screen.findByText(help)).toBeTruthy();
    fireEvent.click(link);
    expect(
      within(await screen.findByRole('heading', { name: /^attic/ })).getByText(
        'Built-in',
      ),
    ).toBeTruthy();
  });

  it('explains a read-only configuration instead of offering to add a disk', async () => {
    const api = settingsServer(() =>
      configurable({}, { writable: false, readonlyReason: 'storeDisabled' }),
    );
    await renderPage('/', api.fetch);
    const add = await screen.findByRole('button', { name: 'Add storage' });
    expect(add).toHaveAttribute('aria-disabled', 'true');
    expect(add).toHaveAccessibleDescription(/turned off for this application/);
    fireEvent.click(add);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps "How to change" for disks that cannot be edited here', async () => {
    const api = settingsServer(configurable);
    await renderPage('/?disk=attic', api.fetch);
    expect(await screen.findByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'How to change' })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'File storage' }));
    fireEvent.click(await screen.findByRole('link', { name: 'archive' }));
    expect(
      await screen.findByRole('button', { name: 'How to change' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
  });

  it('counts the files a disk still holds for features that moved to another one', async () => {
    const view = storageView();
    const api = settingsServer(() => ({
      ...view,
      usages: [
        {
          id: 'reports',
          title: 'Reports',
          plugin: null,
          collection: 'reports',
          connection: null,
          disk: 'local',
          diskSource: 'default',
          configPath: null,
          followsDefault: true,
          download: 'authenticated',
          stats: {
            files: 1,
            bytes: 1024,
            disks: [
              { disk: 'local', files: 1, bytes: 1024 },
              { disk: 'archive', files: 3, bytes: 2048 },
            ],
          },
        },
      ],
    }));
    await renderPage('/', api.fetch);
    const row = (await screen.findByRole('link', { name: 'archive' })).closest(
      'tr',
    )!;
    expect(within(row).getByText('3 files (2 kB)')).toBeTruthy();
    expect(within(row).getByText('0 features')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /Features/ }));
    expect(await screen.findByText(/^On archive: 3 files/)).toBeTruthy();
  });
});

describe('disk check panel', () => {
  it("never shows one disk's running or failed check on another", async () => {
    let fail: (error: Error) => void = () => {};
    const check = vi.fn(
      () => new Promise<CheckResult>((_resolve, reject) => (fail = reject)),
    );
    const view = storageView();
    function Detail({ name }: { name: string }): ReactElement {
      const { t } = useTranslation(NAMESPACE);
      return (
        <FileStorageDiskDetail
          name={name}
          view={view}
          check={check}
          t={t}
          locale='en-US'
        />
      );
    }
    const page = await renderWithApp(<Detail name='local' />, {
      plugins: [file()],
      namespace: NAMESPACE,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check disk' }));
    await waitFor(() => expect(check).toHaveBeenCalledWith('local'));
    page.rerender(<Detail name='archive' />);
    const button = screen.getByRole('button', { name: 'Check disk' });
    expect(button).not.toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText('Checking…')).toBeNull();
    await act(async () => fail(new Error('timeout')));
    expect(screen.queryByText('The check could not be run.')).toBeNull();
  });

  it('announces the result of a check that ran and found a problem', async () => {
    const check = vi.fn(() => Promise.resolve(checkResult('local', false)));
    function Detail(): ReactElement {
      const { t } = useTranslation(NAMESPACE);
      return (
        <FileStorageDiskDetail
          name='local'
          view={storageView()}
          check={check}
          t={t}
          locale='en-US'
        />
      );
    }
    await renderWithApp(<Detail />, {
      plugins: [file()],
      namespace: NAMESPACE,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Check disk' }));
    await announced('local: Check failed');
    // The way to start a check is the header's button alone.
    expect(screen.getAllByRole('button', { name: /check/i })).toHaveLength(1);
  });
});

describe('page kit', () => {
  it('still renders a page copied before the optional props existed', async () => {
    // The page an application ejected earlier: it passes none of the newer props.
    function EjectedPage({
      passCheck = false,
    }: {
      passCheck?: boolean;
    }): ReactElement {
      const { t, i18n } = useTranslation(NAMESPACE);
      const storage = useFileStorage();
      const { disk: name, tab, selectTab } = useFileStorageNavigation(t);
      useStorageUsageTranslations(storage.data);
      const locale = i18n.language || 'en-US';
      if (storage.data && name !== null)
        return (
          <FileStorageDiskDetail
            name={name}
            view={storage.data}
            check={storage.check}
            t={t}
            locale={locale}
          />
        );
      return storage.data ? (
        <FileStorageOverview
          view={storage.data}
          tab={tab}
          selectTab={selectTab}
          t={t}
          locale={locale}
          {...(passCheck ? { check: storage.check } : {})}
        />
      ) : (
        <FileStorageStatus storage={storage} t={t} />
      );
    }
    const api = server({ storage: () => json({ data: storageView() }) });
    const page = await renderWithApp(<EjectedPage />, {
      plugins: [file()],
      namespace: NAMESPACE,
      fetch: api.fetch,
    });
    expect(await screen.findByRole('link', { name: 'local' })).toBeTruthy();
    // Without `check` the list offers no checks of its own.
    expect(
      screen.queryByRole('button', { name: 'Check all disks' }),
    ).toBeNull();
    // One that passes only `check` keeps the action it had above the list.
    page.rerender(<EjectedPage passCheck />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Check all disks' }),
    );
    await waitFor(() => expect(api.checks).toHaveBeenCalledTimes(2));
  });

  it('offers a retry when the first read fails', async () => {
    let answer: Response = json({ error: { message: 'Down' } }, 503);
    const api = server({ storage: () => answer });
    await renderPage('/', api.fetch);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to load file storage',
    );
    expect(screen.queryByRole('tab')).toBeNull();
    answer = json({ data: storageView() });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    // The failure stays in place until the retry is answered.
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Unable to load file storage',
    );
    expect(await screen.findByRole('link', { name: 'local' })).toBeTruthy();
  });
});
