// @vitest-environment node
// `approval-flows check` (flow-json.md section 6): check.schema's exit code and check.json's --json document.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ApprovalFlowsCheck from '../../cli/check.ts';
import cliPlugin from '../../cli/index.ts';
import { checkApprovalPackage } from '../../server/definitions/check.js';
import { readApprovalPackage } from '../../server/definitions/directory.js';
import { approvalsConfigToken } from '../../server/tokens.js';
import {
  withoutOptionalActions,
  approvalPackage,
  changedFlow,
} from '../fixtures/approval-package.js';
import {
  DEPARTMENT_ASSIGNEES,
  registrationsApp,
} from '../helpers/registrations.js';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'approval-flows-check-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function communityFlow(change?: (flow: any) => void) {
  return changedFlow((f) => {
    delete f.settings.dedupe;
    delete f.settings.onEmpty;
    delete f.nodes[2].mode;
    f.nodes[2].actions.return = ['applicant'];
    withoutOptionalActions(f);
    f.nodes[3].actions.return = ['applicant'];
    change?.(f);
  });
}

async function writePackage(
  key: string,
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const directory = path.join(root, 'approvals', key);
  for (const [file, content] of approvalPackage(
    {
      'flow.json': communityFlow(),
      'steps/start.tsx': undefined,
      'steps/fin.tsx': undefined,
      ...overrides,
    },
    key,
  ).files) {
    await mkdir(path.dirname(path.join(directory, file)), { recursive: true });
    await writeFile(path.join(directory, file), content);
  }
  return directory;
}

/** The command on a stand-in application: a container with the approvals configuration and one collection. */
function bindCheck() {
  const container = new ServiceContainer();
  container.instance(approvalsConfigToken, {
    import: { enabled: true, only: 'all' },
    agent: false,
    agentMaxSteps: 48,
    dir: path.join(root, 'approvals'),
    env: { file: undefined },
    hooks: { collections: {}, connections: {} },
    ui: { packages: [], rootDir: root },
  });
  const collections: Record<
    string,
    { fields: { name: string; type: string }[] }
  > = {
    purchases: {
      fields: [
        { name: 'title', type: 'string' },
        { name: 'total', type: 'decimal' },
        { name: 'supplier', type: 'string' },
        { name: 'note', type: 'text' },
      ],
    },
    users: { fields: [{ name: 'nickname', type: 'string' }] },
  };
  container.instance(databaseManagerToken, {
    connection: () => ({
      collections: { get: async (name: string) => collections[name] },
    }),
  } as never);
  const app = {
    container,
    config: { get: () => undefined },
    registerProviders: vi.fn(),
    start: vi.fn(async () => undefined),
    shutdown: vi.fn(async () => undefined),
  };
  return bindAppCommand(ApprovalFlowsCheck, {
    id: `${cliPlugin.topic}:check`,
    rootDir: root,
    loadRuntime: async () =>
      ({ env: {}, scope: { destroy: async () => undefined } }) as never,
    createApp: () => app as never,
  });
}

describe('approvals check', () => {
  it('exposes only the read-only preflight in production', () => {
    expect(Object.keys(cliPlugin.commands)).toEqual(['check']);
    expect(Object.keys(cliPlugin.devCommands).sort()).toEqual([
      'build',
      'disable',
      'enable',
      'import',
      'list',
      'test',
      'verify',
      'versions:list',
    ]);
  });
  it.each(DEPARTMENT_ASSIGNEES)(
    'offline: checks $assignee.type $assignee.params against the department plugin without a database',
    async ({ assignee, field }) => {
      const directory = await writePackage('purchase', {
        'flow.json': communityFlow((f) => {
          f.nodes[0].assignee = assignee;
        }),
      });
      const check = async (department: boolean) =>
        (
          await runAppCommand(
            bindAppCommand(ApprovalFlowsCheck, {
              id: `${cliPlugin.topic}:check`,
              rootDir: root,
              loadRuntime: async () =>
                ({
                  env: {},
                  scope: { destroy: async () => undefined },
                }) as never,
              createApp: () => registrationsApp({ department }) as never,
            }),
            [directory, '--offline', '--json'],
          )
        ).json();
      expect(await check(false)).toMatchObject({
        error: {
          details: {
            approvals: [{ problems: [{ code: 'FEATURE_UNAVAILABLE' }] }],
          },
        },
      });
      expect(await check(true)).toMatchObject(
        field
          ? {
              error: {
                details: {
                  approvals: [
                    {
                      problems: [
                        {
                          code: 'SCHEMA',
                          path: '/nodes/0/assignee' + field,
                        },
                      ],
                    },
                  ],
                },
              },
            }
          : { ok: true },
      );
    },
  );

  it('reports FEATURE_UNAVAILABLE for Pro-only features in Community edition', async () => {
    const directory = await writePackage('purchase', {
      'connections/erp/client.ts': 'export {};',
      'steps/start.tsx': 'export default function Start() { return null; }\n',
      'flow.json': communityFlow((f) => {
        f.settings.dedupe = true;
        f.start.initiators = [{ type: 'envScope' }];
        f.nodes[0].assignee = { type: 'manager' };
        f.nodes[2].mode = 'vote';
        f.nodes[2].actions.transfer = false;
        f.nodes[2].actions.addSigner = 'back';
        f.nodes[2].notifications = {};
      }),
    });
    for (const flags of [[], ['--offline']]) {
      const run = await runAppCommand(bindCheck(), [
        directory,
        ...flags,
        '--json',
      ]);
      expect(run.json()).toMatchObject({
        ok: false,
        error: {
          code: 'APPROVALS_CHECK_FAILED',
          details: {
            approvals: [
              {
                problems: expect.arrayContaining([
                  ...['steps/start.tsx', 'connections/erp/client.ts'].map(
                    (file) =>
                      expect.objectContaining({
                        code: 'FEATURE_UNAVAILABLE',
                        file,
                        line: 1,
                        path: '',
                      }),
                  ),
                  ...[
                    '/settings/dedupe',
                    '/start/initiators/0/type',
                    '/nodes/0/assignee/type',
                    '/nodes/2/mode',
                    '/nodes/2/actions/transfer',
                    '/nodes/2/actions/addSigner',
                    '/nodes/2/notifications',
                  ].map((pointer) =>
                    expect.objectContaining({
                      code: 'FEATURE_UNAVAILABLE',
                      file: 'flow.json',
                      path: pointer,
                      line: expect.any(Number),
                    }),
                  ),
                ]),
              },
            ],
          },
        },
      });
      expect(run.exitCode).toBe(1);
    }
  });
  it('checks every approval in the configured directory against the application', async () => {
    await writePackage('purchase');
    await writePackage('expense', {
      'approval.json': {
        name: 'approval.name',
        category: 'category.purchase',
        summary: ['missing'],
      },
    });

    const run = await runAppCommand(bindCheck(), ['--json']);

    expect(run.exitCode).toBe(1);
    const document = run.json() as {
      ok: boolean;
      error: {
        code: string;
        details: {
          approvals: { key: string; problems: { code: string }[] }[];
          errors: number;
        };
      };
    };
    expect(document.ok).toBe(false);
    expect(document.error.code).toBe('APPROVALS_CHECK_FAILED');
    expect(document.error.details.errors).toBe(1);
    expect(
      document.error.details.approvals.map(({ key, problems }) => ({
        key,
        codes: problems.map((p) => p.code),
      })),
    ).toEqual([
      { key: 'expense', codes: ['FIELD_UNKNOWN'] },
      { key: 'purchase', codes: [] },
    ]);
  });

  it('check.json: --json carries the same problems as the check itself', async () => {
    const directory = await writePackage('purchase', {
      'flow.json': communityFlow((f) => {
        f.nodes[0].actions.return = ['previous'];
        f.nodes[1].branches[0].when = 'values.amount >';
      }),
    });

    const run = await runAppCommand(bindCheck(), [
      directory,
      '--offline',
      '--json',
    ]);

    expect(run.exitCode).toBe(1);
    const expected = checkApprovalPackage(await readApprovalPackage(directory));
    expect(expected.map((problem) => problem.code)).toEqual([
      'WHEN_SYNTAX',
      'RETURN_NO_TARGET',
    ]);
    expect(
      (
        run.json() as {
          error: { details: { approvals: { problems: unknown }[] } };
        }
      ).error.details.approvals[0]!.problems,
    ).toEqual(JSON.parse(JSON.stringify(expected)));
  });

  it('succeeds with warnings alone', async () => {
    const directory = await writePackage('purchase', { 'env.json': undefined });

    const run = await runAppCommand(bindCheck(), [
      directory,
      '--offline',
      '--json',
    ]);

    expect(run.exitCode ?? 0).toBe(0);
    expect(run.json()).toMatchObject({
      ok: true,
      result: { errors: 0, warnings: 3, approvals: [{ key: 'purchase' }] },
    });
  });

  it('checks the named environment with --env', async () => {
    const directory = await writePackage('purchase');

    const run = await runAppCommand(bindCheck(), [
      directory,
      '--offline',
      '--env',
      'prod',
      '--json',
    ]);

    expect(run.json()).toMatchObject({ ok: true, result: { warnings: 3 } });
  });

  it('does not combine an explicit environment with a stored version', async () => {
    const directory = await writePackage('purchase');
    const run = await runAppCommand(bindCheck(), [
      directory,
      '--version',
      '1',
      '--env',
      'prod',
      '--json',
    ]);
    expect(run.exitCode).toBe(2);
  });

  it('defaults to the application approvals directory offline', async () => {
    await writePackage('purchase');
    const run = await runAppCommand(bindCheck(), ['--offline', '--json']);
    expect(run.json()).toMatchObject({
      result: { approvals: [{ key: 'purchase' }] },
    });
  });
});
