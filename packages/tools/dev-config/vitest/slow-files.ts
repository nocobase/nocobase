// Lists a package's slowest test files after `vitest run`, so the files that start an application per case or test at
// a needlessly expensive level are visible where they are paid for. CI tests about ninety packages per run, each with
// its own `vitest run`, so the job summary only gets the files at or over `slowFileMs`, and a package with none adds
// nothing to it.
//
// It only informs: nothing fails for being slow, since a busy runner is slow too. Every step is guarded so that the
// report can never fail a run or change its exit code, and it is added only beside Vitest's own default reporters, so
// a caller who chooses reporters, such as `--reporter=json` writing to stdout, gets exactly those.
import { appendFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { Reporter, TestModule, Vitest } from 'vitest/node';

/** A file that takes this long usually starts an application for each case, or holds cases for a cheaper level. */
export const slowFileMs: number = 30_000;

/** How many files the terminal report lists. */
export const listedFiles: number = 10;

export interface TestFileTiming {
  /** Path relative to the Vitest root, with forward slashes. */
  file: string;
  /** The Vitest project name, empty when the configuration has no projects. */
  project: string;
  ms: number;
}

const defaultReporters = new Set(['default', 'agent', 'github-actions']);

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

function label({ file, project }: TestFileTiming): string {
  return project ? `${file} (${project})` : file;
}

/** The files the terminal report lists, slowest first. */
export function slowestFiles(
  timings: readonly TestFileTiming[],
  top: number = listedFiles,
): TestFileTiming[] {
  return [...timings].sort((a, b) => b.ms - a.ms).slice(0, top);
}

/** The terminal report: the slowest files, those at or over `slowFileMs` marked. Empty when no file ran. */
export function formatSlowFiles(timings: readonly TestFileTiming[]): string {
  const slowest = slowestFiles(timings);
  if (slowest.length === 0) return '';
  return [
    'Slowest test files:',
    ...slowest.map(
      (timing) =>
        `  ${seconds(timing.ms).padStart(8)}  ${label(timing)}${timing.ms >= slowFileMs ? '  (30 s or more)' : ''}`,
    ),
  ].join('\n');
}

/** The job summary section: every file at or over `slowFileMs`, or nothing when there is none. */
export function formatSlowFilesSummary(
  packageName: string,
  timings: readonly TestFileTiming[],
): string {
  const slow = [...timings]
    .filter(({ ms }) => ms >= slowFileMs)
    .sort((a, b) => b.ms - a.ms);
  if (slow.length === 0) return '';
  return [
    `#### Test files of 30 s or more in \`${packageName}\``,
    '',
    '| Time | File |',
    '| ---: | --- |',
    ...slow.map((timing) => `| ${seconds(timing.ms)} | \`${label(timing)}\` |`),
    '',
    '',
  ].join('\n');
}

function packageNameOf(root: string): string {
  try {
    const manifest = JSON.parse(
      readFileSync(path.join(root, 'package.json'), 'utf8'),
    ) as { name?: unknown };
    if (typeof manifest.name === 'string' && manifest.name)
      return manifest.name;
  } catch {
    // A root without a readable manifest is named by its directory.
  }
  return path.basename(root);
}

export class SlowFilesReporter implements Reporter {
  private readonly timings: TestFileTiming[] = [];

  constructor(private readonly vitest: Vitest) {}

  onTestModuleEnd(testModule: TestModule): void {
    try {
      this.timings.push({
        file: path
          .relative(this.vitest.config.root, testModule.moduleId)
          .split(path.sep)
          .join('/'),
        project: testModule.project.name,
        ms: Math.round(testModule.diagnostic().duration),
      });
    } catch {
      // A file that cannot be timed is left out of the report.
    }
  }

  onTestRunEnd(): void {
    try {
      const report = formatSlowFiles(this.timings);
      if (report) this.vitest.logger.log(`\n${report}`);
      const summaryFile = process.env.GITHUB_STEP_SUMMARY;
      if (!summaryFile) return;
      const summary = formatSlowFilesSummary(
        packageNameOf(this.vitest.config.root),
        this.timings,
      );
      if (summary) appendFileSync(summaryFile, summary);
    } catch {
      // The report is optional; the run's own result stands.
    }
  }
}

const reportedRuns = new WeakSet<Vitest>();

/**
 * Adds `SlowFilesReporter` to a `vitest run` that uses Vitest's default reporters. Both presets install it, so a
 * configuration whose `projects` each come from a preset gets one report for the whole run.
 */
export function slowFilesPlugin(): Plugin {
  return {
    name: 'nocobase:slow-test-files',
    configureVitest({ vitest }) {
      try {
        if (reportedRuns.has(vitest)) return;
        reportedRuns.add(vitest);
        if (vitest.config.watch) return;
        const reporters = vitest.config.reporters;
        const onlyDefaults = reporters.every(
          (reporter) =>
            Array.isArray(reporter) &&
            typeof reporter[0] === 'string' &&
            defaultReporters.has(reporter[0]),
        );
        if (onlyDefaults) reporters.push(new SlowFilesReporter(vitest));
      } catch {
        // Without the report the run is unchanged.
      }
    },
  };
}
