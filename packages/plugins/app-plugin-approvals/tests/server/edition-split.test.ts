import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ApprovalExtensionRegistry } from '../../server/spi.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  checkApprovalPackage,
  type ApprovalPackage,
} from '../../server/definitions/check.js';
import {
  checkApprovalsDirectory,
  checkUiPackages,
  envFileName,
  resolveApprovalsConfig,
} from '../../server/settings/config.js';
import { z } from 'zod';

it('rejects duplicate singleton registrations during provider setup', () => {
  const extensions = new ApprovalExtensionRegistry();
  extensions.defaultEmpty = 'admin';
  expect(() => {
    extensions.defaultEmpty = 'fail';
  }).toThrow('Duplicate approval extension: defaultEmpty');
  expect(extensions.defaultEmpty).toBe('admin');
  extensions.actionViews = {};
  expect(() => {
    extensions.actionViews = {};
  }).toThrow('Duplicate approval extension: actionViews');
});

function makePackage(
  overrides: Record<string, string | null> = {},
): ApprovalPackage {
  const base: Record<string, string> = {
    'approval.json': JSON.stringify({ name: 'Leave request' }),
    'flow.json': JSON.stringify({
      start: { allUsers: true },
      nodes: [
        {
          key: 'review',
          type: 'approve',
          name: 'Review',
          assignee: { type: 'role', params: { roles: ['finance'] } },
          mode: 'any',
        },
      ],
    }),
    'model.json': JSON.stringify({
      fields: [{ name: 'days', type: 'integer' }],
    }),
    'permissions.json': JSON.stringify({
      fields: { days: { start: 'edit', review: 'read' } },
    }),
  };
  const files = new Map<string, string>(Object.entries(base));
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null) files.delete(key);
    else files.set(key, value);
  }
  return { key: 'leave-request', files };
}

describe('Community edition (@nocobase/app-plugin-approvals) boundaries', () => {
  it('composes a new policy and selection without leaking them across applications', () => {
    const runtime = new ApprovalExtensionRegistry();
    const check = (limit: number, id: unknown, mode = 'threshold') =>
      checkApprovalPackage(
        makePackage({
          'flow.json': JSON.stringify(
            {
              nodes: [
                {
                  key: 'review',
                  type: 'approve',
                  mode,
                  limit,
                  assignee: { type: 'team', params: { id } },
                },
              ],
            },
            null,
            2,
          ),
        }),
        { extensions: [{ runtime }] },
      );
    expect(
      check(1, 'team').filter((p) => p.code === 'FEATURE_UNAVAILABLE'),
    ).toEqual(
      expect.arrayContaining(
        ['/nodes/0/mode', '/nodes/0/limit', '/nodes/0/assignee/type'].map(
          (path) =>
            expect.objectContaining({
              file: 'flow.json',
              path,
              line: expect.any(Number),
              column: expect.any(Number),
            }),
        ),
      ),
    );
    runtime.policies.set('threshold', {
      name: 'threshold',
      settings: {
        type: 'object',
        properties: { limit: { type: 'integer', minimum: 1 } },
      },
      evaluate: () => ({ kind: 'continue' }),
    });
    runtime.assignees.set('team', {
      key: 'team',
      params: z.strictObject({ id: z.string() }),
      resolve: async () => [],
    });
    expect(check(1, 'team')).toEqual([]);
    expect(check(0, 'team')).toContainEqual(
      expect.objectContaining({ code: 'SCHEMA', path: '/nodes/0/limit' }),
    );
    expect(check(1, 12)).toContainEqual(
      expect.objectContaining({
        code: 'SCHEMA',
        path: '/nodes/0/assignee/params/id',
      }),
    );
    expect(check(1, 'team', 'any')).toContainEqual(
      expect.objectContaining({ code: 'SCHEMA' }),
    );
    runtime.policies.delete('threshold');
    expect(check(1, 'team')).toContainEqual(
      expect.objectContaining({
        code: 'FEATURE_UNAVAILABLE',
        path: '/nodes/0/mode',
      }),
    );
  });

  it('reports FEATURE_UNAVAILABLE in checkApprovalPackage for Pro files and only accepts files with a matching implementation', () => {
    const pkg = makePackage({
      'steps/review.tsx': 'export default function Review() { return null; }',
      'connections/erp/orders.ts': 'export default {};',
      'env.prod.json': JSON.stringify({ nodes: { review: { users: ['u1'] } } }),
      'notifications.json': JSON.stringify({}),
    });

    const communityProblems = checkApprovalPackage(pkg);
    const editionErrors = communityProblems.filter(
      (p) => p.code === 'FEATURE_UNAVAILABLE',
    );
    expect(editionErrors.map((p) => p.file)).toEqual(
      expect.arrayContaining([
        'steps/review.tsx',
        'connections/erp/orders.ts',
        'env.prod.json',
        'notifications.json',
      ]),
    );

    const runtime = new ApprovalExtensionRegistry();
    runtime.files.push({ matches: (file) => file.startsWith('steps/') });
    const check = () =>
      checkApprovalPackage(pkg, {
        extensions: [{ runtime, checkPages: async () => [] }],
      })
        .filter((p) => p.code === 'FEATURE_UNAVAILABLE')
        .map((p) => p.file);
    expect(check()).not.toContain('steps/review.tsx');
    expect(check()).toEqual(
      expect.arrayContaining([
        'notifications.json',
        'connections/erp/orders.ts',
        'env.prod.json',
      ]),
    );
  });

  it('enforces community config boundaries and emits FEATURE_UNAVAILABLE for Pro config keys', () => {
    const communityResolved = resolveApprovalsConfig({
      input: {
        editable: true,
        agent: true,
        agentMaxSteps: 64,
        env: { file: 'prod' },
        ui: { packages: ['dayjs'] },
      },
      nodeEnv: 'development',
      rootDir: '/app',
      databaseDir: '/app/database',
    });
    expect(communityResolved.config).not.toHaveProperty('editable');
    expect(communityResolved.config.agent).toBe(false);
    const editionFields = communityResolved.problems
      .filter((p) => p.code === 'FEATURE_UNAVAILABLE')
      .map((p) => p.field);
    expect(editionFields).toEqual(
      expect.arrayContaining([
        'approvals.agent',
        'approvals.agentMaxSteps',
        'approvals.env.file',
        'approvals.ui.packages',
      ]),
    );
  });
});

it('selects the configured environment file or the default', () => {
  expect(envFileName('prod')).toBe('env.prod.json');
  expect(envFileName(undefined)).toBe('env.json');
});

describe('approvals directory check', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'approval-flows-'));
  });

  afterEach(async () => {
    await chmod(root, 0o700).catch(() => undefined);
    await rm(root, { recursive: true, force: true });
  });

  it('checks the time zone of document numbers and defaults to the server one', () => {
    const resolve = (input: object, env = {}) => {
      const { config, problems } = resolveApprovalsConfig({
        input,
        env,
        rootDir: root,
        databaseDir: path.join(root, 'database'),
      });
      return [config.timeZone, problems.map((p) => p.field)];
    };
    const server = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(resolve({})).toEqual([server, []]);
    expect(resolve({ timeZone: 'Asia/Shanghai' })).toEqual([
      'Asia/Shanghai',
      [],
    ]);
    expect(
      resolve(
        { timeZone: 'Asia/Shanghai' },
        { APPROVALS_TIME_ZONE: 'Europe/Berlin' },
      ),
    ).toEqual(['Europe/Berlin', []]);
    expect(resolve({ timeZone: 'Mars/Olympus' })).toEqual([
      server,
      ['approvals.timeZone'],
    ]);
  });

  const configFor = (dir: string, enabled = true) =>
    resolveApprovalsConfig({
      rootDir: root,
      databaseDir: path.join(root, 'database'),
      input: { dir, import: { enabled } },
    }).config;

  it('config.startup: only notes a missing directory to import from', async () => {
    expect(await checkApprovalsDirectory(configFor('missing'))).toEqual([
      expect.objectContaining({ level: 'notice', code: 'DIR_MISSING' }),
    ]);
    expect(await checkApprovalsDirectory(configFor('missing', false))).toEqual(
      [],
    );
    await mkdir(path.join(root, 'approvals'));
    expect(await checkApprovalsDirectory(configFor('approvals'))).toEqual([]);
  });
});

describe('ui packages check', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'approval-flows-ui-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('config.startup: warns about a listed package the application has not installed', async () => {
    const app = path.join(root, 'app');
    // Installed where Node.js finds it from the application: in a parent's node_modules too.
    await mkdir(path.join(root, 'node_modules', '@scope', 'gauge'), {
      recursive: true,
    });
    await writeFile(
      path.join(root, 'node_modules', '@scope', 'gauge', 'package.json'),
      JSON.stringify({ name: '@scope/gauge', version: '1.2.3' }),
    );
    await mkdir(app);
    const { config } = resolveApprovalsConfig({
      rootDir: app,
      databaseDir: path.join(app, 'database'),
      input: {},
    });
    expect(
      await checkUiPackages({
        ...config,
        ui: { rootDir: app, packages: ['@scope/gauge', 'missing-gauge'] },
      }),
    ).toEqual([
      {
        level: 'warning',
        code: 'PACKAGE_MISSING',
        field: 'approvals.ui.packages',
        message: expect.stringContaining('pnpm add missing-gauge'),
      },
    ]);
  });
});
