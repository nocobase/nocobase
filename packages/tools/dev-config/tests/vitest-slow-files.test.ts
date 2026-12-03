import { describe, expect, test } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { TestModule, Vitest } from 'vitest/node';
import {
  SlowFilesReporter,
  formatSlowFiles,
  formatSlowFilesSummary,
  slowFilesPlugin,
} from '../vitest/slow-files.ts';

const timing = (file: string, ms: number, project = '') => ({
  file,
  project,
  ms,
});

function fakeVitest(
  reporters: unknown[],
  { root = '/repo/pkg', watch = false } = {},
) {
  const logged: string[] = [];
  const vitest = {
    config: { reporters, root, watch },
    logger: { log: (message: string) => logged.push(message) },
  } as unknown as Vitest;
  return { vitest, logged };
}

function configure(vitest: Vitest) {
  const hook = slowFilesPlugin().configureVitest;
  if (typeof hook !== 'function') throw new Error('no configureVitest hook');
  void hook({ vitest } as Parameters<typeof hook>[0]);
}

describe('formatSlowFiles', () => {
  test('lists the ten slowest files and marks those of 30 seconds or more', () => {
    const timings = Array.from({ length: 12 }, (_, index) =>
      timing(`tests/${index}.test.ts`, index * 4_000),
    );
    const lines = formatSlowFiles([
      ...timings,
      timing('tests/page.test.tsx', 31_000, 'client'),
    ]).split('\n');

    expect(lines[0]).toBe('Slowest test files:');
    expect(lines).toHaveLength(11);
    expect(lines[1]).toBe('    44.0 s  tests/11.test.ts  (30 s or more)');
    expect(lines[5]).toBe(
      '    31.0 s  tests/page.test.tsx (client)  (30 s or more)',
    );
    expect(lines[6]).toBe('    28.0 s  tests/7.test.ts');
  });

  test('prints nothing when no file ran', () => {
    expect(formatSlowFiles([])).toBe('');
  });
});

describe('formatSlowFilesSummary', () => {
  test('lists only the files of 30 seconds or more', () => {
    expect(
      formatSlowFilesSummary('@nocobase/app-plugin-users', [
        timing('tests/fast.test.ts', 29_999),
        timing('tests/client/users.test.tsx', 30_000, 'client'),
        timing('tests/server/users.test.ts', 45_500, 'node'),
      ]),
    ).toBe(
      [
        '#### Test files of 30 s or more in `@nocobase/app-plugin-users`',
        '',
        '| Time | File |',
        '| ---: | --- |',
        '| 45.5 s | `tests/server/users.test.ts (node)` |',
        '| 30.0 s | `tests/client/users.test.tsx (client)` |',
        '',
        '',
      ].join('\n'),
    );
  });

  test('adds nothing for a package without such a file', () => {
    expect(formatSlowFilesSummary('pkg', [timing('a.test.ts', 100)])).toBe('');
  });
});

describe('SlowFilesReporter', () => {
  const testModule = (moduleId: string, duration: number) =>
    ({
      moduleId,
      project: { name: 'node' },
      diagnostic: () => ({ duration }),
    }) as unknown as TestModule;

  test('prints after the run and appends slow files to the job summary under the package name', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'slow-files-'));
    const summaryFile = path.join(root, 'summary.md');
    const previous = process.env.GITHUB_STEP_SUMMARY;
    try {
      await writeFile(path.join(root, 'package.json'), '{"name":"@scope/pkg"}');
      process.env.GITHUB_STEP_SUMMARY = summaryFile;
      const { vitest, logged } = fakeVitest([], { root });
      const reporter = new SlowFilesReporter(vitest);
      reporter.onTestModuleEnd(
        testModule(path.join(root, 'tests/a.test.ts'), 1_200),
      );
      reporter.onTestModuleEnd(
        testModule(path.join(root, 'tests/b.test.ts'), 32_000),
      );
      reporter.onTestRunEnd();

      expect(logged.join('')).toContain(
        '    32.0 s  tests/b.test.ts (node)  (30 s or more)',
      );
      const summary = await readFile(summaryFile, 'utf8');
      expect(summary).toContain('in `@scope/pkg`');
      expect(summary).toContain('`tests/b.test.ts (node)`');
      expect(summary).not.toContain('a.test.ts');
    } finally {
      if (previous === undefined) delete process.env.GITHUB_STEP_SUMMARY;
      else process.env.GITHUB_STEP_SUMMARY = previous;
      await rm(root, { recursive: true, force: true });
    }
  });

  test('never throws, whatever the module or the summary file', () => {
    const previous = process.env.GITHUB_STEP_SUMMARY;
    try {
      process.env.GITHUB_STEP_SUMMARY = path.join(
        os.tmpdir(),
        'missing-dir',
        'x',
        'summary.md',
      );
      const { vitest } = fakeVitest([]);
      const reporter = new SlowFilesReporter(vitest);
      reporter.onTestModuleEnd({} as TestModule);
      reporter.onTestModuleEnd(testModule('/repo/pkg/tests/a.test.ts', 40_000));
      expect(() => reporter.onTestRunEnd()).not.toThrow();
    } finally {
      if (previous === undefined) delete process.env.GITHUB_STEP_SUMMARY;
      else process.env.GITHUB_STEP_SUMMARY = previous;
    }
  });
});

describe('slowFilesPlugin', () => {
  test.each([
    {
      case: 'the default reporter',
      reporters: [['default', {}]],
      watch: false,
      added: true,
    },
    {
      case: 'the agent and GitHub reporters',
      reporters: [
        ['agent', {}],
        ['github-actions', {}],
      ],
      watch: false,
      added: true,
    },
    {
      case: 'a reporter the caller chose',
      reporters: [['json', {}]],
      watch: false,
      added: false,
    },
    {
      case: 'an inline reporter',
      reporters: [['default', {}], {}],
      watch: false,
      added: false,
    },
    {
      case: 'watch mode',
      reporters: [['default', {}]],
      watch: true,
      added: false,
    },
  ])('with $case, adds the report: $added', ({ reporters, watch, added }) => {
    const { vitest } = fakeVitest([...reporters], { watch });
    configure(vitest);
    const count = vitest.config.reporters.filter(
      (reporter) => reporter instanceof SlowFilesReporter,
    ).length;
    expect(count).toBe(added ? 1 : 0);
  });

  test('adds one report to a run whose projects each install it', () => {
    const { vitest } = fakeVitest([['default', {}]]);
    configure(vitest);
    configure(vitest);
    expect(
      vitest.config.reporters.filter(
        (reporter) => reporter instanceof SlowFilesReporter,
      ),
    ).toHaveLength(1);
  });
});
