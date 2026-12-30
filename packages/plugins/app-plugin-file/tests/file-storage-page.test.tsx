import {
  PageBreadcrumbProvider,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import { renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import file from '../client/index.js';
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

const NAMESPACE = '@nocobase/app-plugin-file';
const NOW = Date.parse('2026-12-13T08:00:00.000Z');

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
    },
    visibility: 'private',
    maxFileSizeMb: 20,
    urls: 'application',
    isDefault: false,
    complete: true,
    problems: [],
    sources: {
      driver: 'code',
      location: 'code',
      visibility: 'code',
      maxFileSizeMb: 'default',
      urls: 'code',
    },
    lastCheck: null,
    ...overrides,
  };
}

function storageView(
  overrides: Partial<FileStorageView> = {},
): FileStorageView {
  return {
    defaultDisk: 'local',
    canCheck: true,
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
  return renderWithApp(<FileStoragePage />, {
    plugins: [file()],
    namespace: NAMESPACE,
    route,
    fetch,
  });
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
    const api = server({
      storage: () => {
        reads += 1;
        if (reads === 1) return json({ data: storageView() });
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
    await act(async () => refresh!(json({ data: storageView() })));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Refresh' })).toHaveAttribute(
        'aria-busy',
        'false',
      ),
    );
    expect(within(row).getByText('Read and write OK')).toBeTruthy();
    expect(within(row).queryByText('Not checked')).toBeNull();
  });

  it('offers no check actions without the check grant', async () => {
    const api = server({
      storage: () => json({ data: storageView({ canCheck: false }) }),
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
    await renderWithApp(
      <PageBreadcrumbProvider>
        <HeaderTrail />
        <FileStoragePage />
      </PageBreadcrumbProvider>,
      {
        plugins: [file()],
        namespace: NAMESPACE,
        route: '/?disk=archive',
        fetch: api.fetch,
      },
    );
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
