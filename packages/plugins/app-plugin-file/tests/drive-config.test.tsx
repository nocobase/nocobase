import { renderWithApp } from '@nocobase/app-testing/client';
import {
  configFormRegistryToken,
  type ConfigFormRegistry,
  type ConfigItemView,
  type ConfigNamedEntryGroupView,
  type ConfigNamedEntriesCardProps,
  type ConfigNamedEntryRowInput,
  type ConfigSectionComponentProps,
  type ConfigSectionRegistration,
  type ConfigVariantRegistration,
} from '@nocobase/app-client/config';
import { actionAccess, pageAccess } from '@nocobase/app-client/plugins';
import { act, screen, within } from '@testing-library/react';
import { createContext, useContext, useEffect, useState } from 'react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import file from '../client/index.js';
import DriveConfigSection from '../client/config/drive-config-section.js';
import { summarizeDisk } from '../client/config/register.js';
import FileStoragePage from '../client/pages/file-storage/index.js';

const NAMESPACE = '@nocobase/app-plugin-file';

// The grants the caller holds, each a check as `pageAccess` / `actionAccess` build it.
const permission = vi.hoisted(() => ({ grants: [] as unknown[] }));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: (check: unknown) => ({
    can: permission.grants.some(
      (grant) => JSON.stringify(grant) === JSON.stringify(check),
    ),
    isPending: false,
    error: undefined,
    retry: () => undefined,
  }),
}));

const CHECK = actionAccess('fileStorage', 'check');
const PAGE = pageAccess('settings.config');
const READ = actionAccess('config.application', 'read');

beforeEach(() => {
  permission.grants = [CHECK];
});

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function recordingRegistry() {
  const sections: ConfigSectionRegistration[] = [];
  const variants: ConfigVariantRegistration[] = [];
  const registry: ConfigFormRegistry = {
    categories: { register: () => () => undefined, list: () => [] },
    sections: {
      register: (entry) => (sections.push(entry), () => undefined),
      get: () => undefined,
    },
    variants: {
      register: (entry) => (variants.push(entry), () => undefined),
      get: () => undefined,
    },
  };
  return { registry, sections, variants };
}

const DISKS = {
  path: 'drive.disks',
  section: 'drive',
} as ConfigNamedEntryGroupView;

const row = (
  name: string,
  overrides: Partial<ConfigNamedEntryRowInput> = {},
): ConfigNamedEntryRowInput => ({
  path: `drive.disks.${name}`,
  name,
  variant: 'fs',
  values: {},
  pending: false,
  removing: false,
  protected: false,
  ...overrides,
});

const ROWS = [
  row('local', { values: { location: 'storage/uploads/one' } }),
  row('archive', { pending: true }),
  row('old', { removing: true }),
];
const Rows = createContext<readonly ConfigNamedEntryRowInput[]>(ROWS);
/** How a test changes the card's rows, as a reload would; set once the harness mounts. */
const harness: {
  setRows: (rows: readonly ConfigNamedEntryRowInput[]) => void;
} = { setRows: () => undefined };
const setRows = (rows: readonly ConfigNamedEntryRowInput[]) =>
  harness.setRows(rows);

/** The page's entry card, reduced to the row actions the panel adds; a test changes its rows as a reload would. */
function Card({ renderActions }: ConfigNamedEntriesCardProps) {
  return (
    <ul>
      {useContext(Rows).map((entry) => (
        <li key={entry.name} data-entry={entry.name}>
          {renderActions?.(entry)}
        </li>
      ))}
    </ul>
  );
}

function Harness(props: ConfigSectionComponentProps) {
  const [shown, setShown] = useState<readonly ConfigNamedEntryRowInput[]>(ROWS);
  useEffect(() => {
    harness.setRows = setShown;
  }, []);
  return (
    <Rows.Provider value={shown}>
      <DriveConfigSection {...props} />
    </Rows.Provider>
  );
}

async function renderPanel(
  overrides: Partial<ConfigSectionComponentProps> = {},
  check: (disk: string) => Response | Promise<Response> = (disk) =>
    json({
      data: { disk, ok: true, checkedAt: new Date().toISOString(), steps: [] },
    }),
) {
  const onDraft = vi.fn();
  const checks = vi.fn(check);
  const props = {
    section: 'drive',
    items: [
      { path: 'drive.default', value: 'local', actions: ['set'] },
    ] as ConfigItemView[],
    namedEntries: [DISKS],
    canEdit: true,
    drafts: {},
    onDraft,
    ui: { NamedEntriesCard: Card, ItemList: () => null },
    ...overrides,
  } as ConfigSectionComponentProps;
  await renderWithApp(<Harness {...props} />, {
    plugins: [file()],
    namespace: NAMESPACE,
    fetch: (request) => {
      const match = /\/api\/file\/disks\/([^/]+)\/check$/.exec(
        new URL(request.url).pathname,
      );
      return request.method === 'POST' && match
        ? checks(decodeURIComponent(match[1]!))
        : json({ error: { message: 'Not found' } }, 404);
    },
  });
  const entry = (name: string) =>
    within(document.querySelector<HTMLElement>(`[data-entry="${name}"]`)!);
  return { onDraft, checks, entry };
}

describe('drive in Application configuration', () => {
  it('registers the section under Business, lazily, and the three disk drivers when the configuration plugin is installed', async () => {
    const { registry, sections, variants } = recordingRegistry();
    await renderWithApp(<p>app</p>, {
      plugins: [file()],
      namespace: NAMESPACE,
      services: (app) =>
        app.container.instance(configFormRegistryToken, registry),
    });
    expect(sections).toEqual([
      expect.objectContaining({ section: 'drive', category: 'business' }),
    ]);
    expect(typeof (await sections[0]!.lazy!()).default).toBe('function');
    expect(variants.map(({ variant }) => variant)).toEqual(['fs', 's3', 'oss']);
  });

  it('starts without the configuration plugin', async () => {
    await renderWithApp(<p>app</p>, {
      plugins: [file()],
      namespace: NAMESPACE,
    });
    expect(screen.getByText('app')).toBeVisible();
  });

  it('summarizes a disk by where it stores files and how it signs in, never by a secret', () => {
    const summary = (variant: string, values: Record<string, unknown>) =>
      summarizeDisk({ path: 'drive.disks.x', name: 'x', variant, values });
    expect(
      summary('fs', {
        location: 'storage/uploads/archive',
        visibility: 'private',
      }),
    ).toBe('storage/uploads/archive · private');
    expect(
      summary('s3', {
        bucket: 'assets',
        region: 'us-east-1',
        visibility: 'public',
      }),
    ).toBe('Bucket assets · us-east-1 · public · IAM role');
    expect(
      summary('oss', {
        bucket: 'assets',
        region: 'oss-cn-hangzhou',
        'credentials.provider': 'aliyun-ecs-ram-role',
      }),
    ).toBe('Bucket assets · oss-cn-hangzhou · ECS RAM role');
  });

  it('makes a disk the default as an unsaved change, and only for a caller who can change settings', async () => {
    const { onDraft, entry } = await renderPanel();
    expect(
      entry('local').queryByRole('button', { name: 'Set as default' }),
    ).toBe(null);
    await userEvent.click(
      entry('archive').getByRole('button', { name: 'Set as default' }),
    );
    expect(onDraft).toHaveBeenCalledWith('drive.default', {
      op: 'set',
      value: 'archive',
    });
  });

  it('keeps the current default when it is chosen again', async () => {
    const { onDraft, entry } = await renderPanel({
      drafts: {
        'drive.default': {
          op: 'set',
          value: 'archive',
          originSecret: false,
          originType: 'string',
        },
      },
    });
    await userEvent.click(
      entry('local').getByRole('button', { name: 'Set as default' }),
    );
    expect(onDraft).toHaveBeenCalledWith('drive.default', undefined);
  });

  it('tests a running disk, and not one waiting for a restart or being removed', async () => {
    const { checks, entry } = await renderPanel();
    const archive = entry('archive').getByRole('button', {
      name: 'Check archive',
    });
    expect(archive).toBeDisabled();
    expect(archive).toHaveAttribute(
      'title',
      'This disk is not running yet. Test it after the restart that applies it.',
    );
    expect(entry('old').queryAllByRole('button')).toHaveLength(0);
    await userEvent.click(
      entry('local').getByRole('button', { name: 'Check local' }),
    );
    expect(await entry('local').findByRole('status')).toHaveTextContent(
      'Read and write OK',
    );
    expect(checks).toHaveBeenCalledWith('local');
  });

  it('says why a check failed', async () => {
    const { entry } = await renderPanel({}, (disk) =>
      json({
        data: {
          disk,
          ok: false,
          checkedAt: new Date().toISOString(),
          steps: [
            {
              step: 'write',
              status: 'failed',
              detail: null,
              reason: 'WRITE_FAILED',
              errorName: 'AccessDenied',
            },
          ],
        },
      }),
    );
    await userEvent.click(
      entry('local').getByRole('button', { name: 'Check local' }),
    );
    expect(await entry('local').findByRole('status')).toHaveTextContent(
      'Writing failed',
    );
  });

  it('drops a result once the disk it was for changes, waits for a restart, or the answer arrives late', async () => {
    const ok = (disk: string) =>
      json({
        data: {
          disk,
          ok: true,
          checkedAt: new Date().toISOString(),
          steps: [],
        },
      });
    let defer = false;
    let late: (() => void) | undefined;
    const { entry } = await renderPanel({}, (disk) =>
      defer
        ? new Promise<Response>((resolve) => (late = () => resolve(ok(disk))))
        : ok(disk),
    );
    const check = () =>
      userEvent.click(
        entry('local').getByRole('button', { name: 'Check local' }),
      );
    await check();
    expect(await entry('local').findByRole('status')).toHaveTextContent(
      'Read and write OK',
    );
    // Another location saved online and waiting for a restart: the result was for the old one.
    const moved = { location: 'storage/uploads/two' };
    act(() => setRows([row('local', { values: moved, pending: true })]));
    expect(entry('local').queryByRole('status')).toBe(null);
    // Once the restart applies it, the disk has not been checked yet.
    act(() => setRows([row('local', { values: moved })]));
    expect(entry('local').queryByRole('status')).toBe(null);
    // An answer that arrives after the settings changed again is not shown either.
    defer = true;
    await check();
    act(() =>
      setRows([
        row('local', { values: { location: 'storage/uploads/three' } }),
      ]),
    );
    await act(async () => late?.());
    expect(entry('local').queryByRole('status')).toBe(null);
  });

  it('offers no test to a caller without the check permission, and no default without the update one', async () => {
    permission.grants = [];
    const { entry } = await renderPanel({ canEdit: false });
    expect(entry('local').queryAllByRole('button')).toHaveLength(0);
    expect(entry('archive').queryAllByRole('button')).toHaveLength(0);
  });
});

describe('file storage page and Application configuration', () => {
  const storage = () =>
    json({ data: { defaultDisk: 'local', disks: [], usages: [] } });

  it('links to the drive section for a caller who may open it and read its settings', async () => {
    permission.grants = [PAGE, READ];
    await renderWithApp(<FileStoragePage />, {
      plugins: [file()],
      namespace: NAMESPACE,
      fetch: storage,
      services: (app) =>
        app.container.instance(
          configFormRegistryToken,
          recordingRegistry().registry,
        ),
    });
    expect(
      await screen.findByRole('link', { name: 'Configure disks' }),
    ).toHaveAttribute('href', '/settings/config?section=drive');
  });

  it('offers no link to a caller who may open the page but not read its settings', async () => {
    permission.grants = [PAGE];
    await renderWithApp(<FileStoragePage />, {
      plugins: [file()],
      namespace: NAMESPACE,
      fetch: storage,
      services: (app) =>
        app.container.instance(
          configFormRegistryToken,
          recordingRegistry().registry,
        ),
    });
    expect(await screen.findByText('File storage')).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Configure disks' })).toBe(null);
  });
});
