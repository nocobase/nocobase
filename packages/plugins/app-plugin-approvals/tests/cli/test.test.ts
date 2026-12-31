// `approval-flows test` (docs/approval/spec/agent-and-dev.md section 5): runs the JSON cases of an approvals directory
// without the application, reports each case, and exits non-zero on a failed case or a broken test file.
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { expect, test, vi } from 'vitest';

import cliPlugin from '../../cli/index.ts';
import ApprovalFlowsTest from '../../cli/test.ts';
import { expensePackage } from '../fixtures/expense-package.js';
import { registrationsApp } from '../helpers/registrations.js';

vi.setConfig({ testTimeout: 60_000 });

async function directory(
  overrides: Record<string, unknown> = {},
  department?: boolean,
) {
  const root = await mkdtemp(path.join(tmpdir(), 'approval-flows-test-'));
  for (const [file, content] of expensePackage(overrides).files) {
    const target = path.join(root, 'approvals', 'expense', file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  const command = bindAppCommand(ApprovalFlowsTest, {
    id: `${cliPlugin.topic}:test`,
    rootDir: root,
    ...(department === undefined
      ? {}
      : {
          loadRuntime: async () =>
            ({ env: {}, scope: { destroy: async () => undefined } }) as never,
          createApp: () => registrationsApp({ department }) as never,
        }),
  });
  return {
    readable: () => runAppCommand(command, []),
    root,
    run: (args: string[] = []) => runAppCommand(command, [...args, '--json']),
    destroy: () => rm(root, { recursive: true, force: true }),
  };
}

test('dev.test: the cases of the approvals directory run without the application', async () => {
  const dir = await directory({
    'tests/start.test.tsx': 'throw new Error("Must never execute");',
    'tests/browser.test.json': {
      title: 'Page',
      runs: 'browser',
      steps: [{ open: 'fin', as: 'fiona' }],
    },
  });
  try {
    const run = await dir.run();
    const document = run.json() as { ok: boolean; result: any };
    expect(document.ok).toBe(true);
    expect(document.result.failed).toBe(0);
    expect(document.result.approvals[0]).toMatchObject({
      key: 'expense',
      executed: 2,
      notRun: 2,
      summary: { passed: 2, localOnly: 1, needsBrowser: 1 },
      cases: expect.arrayContaining([
        expect.objectContaining({
          file: 'tests/start.test.tsx',
          status: 'localOnly',
          message: expect.stringContaining('separately'),
        }),
        expect.objectContaining({
          status: 'needsBrowser',
          message: expect.stringContaining('browser'),
        }),
      ]),
    });
    const { stdout } = await dir.readable();
    expect(stdout).toContain('2 executed (2 passed, 0 failed), 2 not run');
    expect(stdout).toContain('not run (localOnly) tests/start.test.tsx');
    expect(stdout).toContain('not run (needsBrowser) browser');
  } finally {
    await dir.destroy();
  }
});

test('dev.test: a failed case or a broken test file exits with code 1 and the report', async () => {
  const flow = JSON.parse(expensePackage().files.get('flow.json')!);
  flow.start.draft = true;
  // Only large claims need both the general manager and finance.
  const large = flow.nodes[1].branches[0];
  large.nodes.push(flow.nodes.pop());
  large.when = 'values.amount >= 5000';
  const dir = await directory({
    'flow.json': flow,
    'tests/approve/small.test.json': undefined,
    'tests/approve/amount-at-limit.test.json': {
      title: 'Manager approval is final at 5000',
      steps: [
        { action: 'save', valuesFrom: 'small', values: { amount: 5000 } },
        { action: 'submit' },
        { expect: 'pendingExactly', tasks: { mgr: ['mike'] } },
        { action: 'approve', as: 'mike' },
        { expect: 'document', status: 'approved' },
      ],
    },
    'tests/wrong.test.json': {
      title: 'Wrong',
      steps: [
        { action: 'submit', valuesFrom: 'small' },
        { expect: 'pendingExactly', tasks: { fin: ['fiona'] } },
      ],
    },
    'tests/broken.test.json': { steps: [] },
  });
  try {
    const run = await dir.run([
      path.relative(process.cwd(), path.join(dir.root, 'approvals/expense')),
    ]);
    expect(run.exitCode).toBe(1);
    const document = run.json() as {
      error: { code: string; details: any };
    };
    expect(document.error.code).toBe('APPROVAL_TESTS_FAILED');
    const report = document.error.details.approvals[0];
    expect(report.cases.find((c: any) => c.id === 'wrong')).toMatchObject({
      status: 'failed',
      failedStep: 2,
    });
    expect(
      report.cases.find((c: any) => c.id === 'approve/amount-at-limit'),
    ).toMatchObject({
      failedStep: 5,
      expected: 'approved',
      actual: 'running',
      nodePath: ['amount', 'large', 'gm'],
      conditions: [
        {
          gate: 'amount',
          branch: 'large',
          node: 'gm',
          when: 'values.amount >= 5000',
        },
      ],
    });
    const { stdout } = await dir.readable();
    expect(stdout).toContain('failed approve/amount-at-limit (step 5)');
    expect(stdout).toContain('expected: "approved", actual: "running"');
    expect(stdout).toContain('amount / large / gm: values.amount >= 5000');
    expect(report.problems).toEqual([
      expect.objectContaining({
        code: 'TEST_SHAPE',
        file: 'tests/broken.test.json',
      }),
    ]);
  } finally {
    await dir.destroy();
  }
});

test.each([true, false])(
  'a department step is known to the test runner only with the department plugin (%s)',
  async (department) => {
    const flow = JSON.parse(expensePackage().files.get('flow.json')!);
    flow.nodes[1].branches[0].nodes[0].assignee = {
      type: 'department.leaders',
      params: { from: 'subject', up: 0 },
    };
    const dir = await directory({ 'flow.json': flow }, department);
    try {
      const report = JSON.stringify(
        (await dir.run(['--only', 'approve/small'])).json(),
      );
      // A fixture lists people and roles, so nobody can be found for the step.
      if (department) {
        expect(report).toContain('no provider for this condition type');
        expect(report).not.toContain('FEATURE_UNAVAILABLE');
      } else expect(report).toContain('FEATURE_UNAVAILABLE');
    } finally {
      await dir.destroy();
    }
  },
);
