// Checks each template's assembled OpenAPI document with the same rules as `nocobase openapi check --all`.
// NocoBase 3 Pro calls runOpenApiCheck through its vendor/nocobase3 submodule, with an extend module adding plugins.
//
// Usage:
//   node scripts/check-openapi.mjs                 # every template
//   node scripts/check-openapi.mjs default         # the named templates only
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { resolveFrom } from './check-openapi-app.mjs';

const repositoryRoot = path.resolve(
  fileURLToPath(new URL('..', import.meta.url)),
);
const runnerPath = fileURLToPath(
  new URL('./check-openapi-app.mjs', import.meta.url),
);

const httpMethods = [
  'get',
  'put',
  'post',
  'delete',
  'options',
  'head',
  'patch',
  'trace',
];

/** The application templates this repository checks, by name. */
export function templateTargets(root = repositoryRoot) {
  const template = (name) =>
    path.join(root, 'packages/templates', `app-template-${name}`);
  return [
    {
      name: 'default',
      appDir: template('default'),
      extend: path.join(root, 'scripts/openapi-approvals.mjs'),
    },
  ];
}

/** Every documented operation in the document, as `{ operation, operationId, tags, summary, security, cli }`. */
export function documentOperations(document) {
  return Object.entries(document?.paths ?? {}).flatMap(([route, item]) =>
    httpMethods.flatMap((method) => {
      const operation = item?.[method];
      if (!operation || typeof operation !== 'object') return [];
      return [
        {
          operation: `${method.toUpperCase()} ${route}`,
          operationId: operation.operationId,
          tags: operation.tags,
          summary: operation.summary,
          security: operation.security,
          cli: operation['x-cli'],
        },
      ];
    }),
  );
}

const SPEC =
  'packages/app/app-skills/skills/nocobase-app-development/references/http-api.md';

function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ['ignore', 'inherit', 'inherit'],
      ...options,
    });
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve(signal ? 1 : (code ?? 1)));
  });
}

/**
 * Starts the target's application in a child process and returns its inspection. Output from the application goes to
 * this process's stderr and stdout; the inspection travels through a file.
 */
export async function inspectApplication(target, { cwd = process.cwd() } = {}) {
  const directory = await mkdtemp(
    path.join(tmpdir(), 'nocobase-openapi-check-'),
  );
  try {
    const requestPath = path.join(directory, 'request.json');
    const output = path.join(directory, 'inspection.json');
    await writeFile(
      requestPath,
      JSON.stringify({
        appDir: target.appDir,
        connections: target.connections,
        config: target.config,
        extend: target.extend,
        output,
      }),
    );
    const code = await run(
      process.execPath,
      ['--import', resolveFrom(target.appDir, 'tsx'), runnerPath, requestPath],
      {
        cwd,
        env: {
          ...process.env,
          // The check runs on SQLite whatever the environment selects for the test suites.
          NOCOBASE_TEST_DB_DIALECT: 'sqlite',
          NODE_ENV: process.env.NODE_ENV ?? 'test',
        },
      },
    );
    if (code !== 0) {
      throw new Error(
        `the application did not start (exit code ${code}); see the output above.`,
      );
    }
    return JSON.parse(await readFile(output, 'utf8'));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

/**
 * Checks every target and prints a report; resolves to the process exit code. A target is
 * `{ name, appDir, connections?, config?, extend? }`: the application directory (holding `server/runtime.ts` and
 * `server/app.ts`), the connections that get a test database (`['main']` by default), further configuration, and a
 * module whose default export adds plugins, as `check-openapi-app.mjs` describes.
 */
export async function runOpenApiCheck(
  targets,
  {
    inspect = inspectApplication,
    log = console.log,
    rerun = 'node scripts/check-openapi.mjs default',
    error = console.error,
  } = {},
) {
  let failed = false;
  for (const target of targets) {
    log(
      `Checking the API document of ${target.name} (${path.relative(process.cwd(), target.appDir) || '.'})`,
    );
    let problems;
    let inspection;
    try {
      inspection = await inspect(target);
      problems = inspection.problems;
    } catch (cause) {
      problems = [
        {
          message: `could not build the document: ${cause instanceof Error ? cause.message : String(cause)}`,
          fix: 'Fix the start-up error printed above; the check starts the application on SQLite test databases the way its tests do.',
        },
      ];
    }
    if (problems.length === 0) {
      const operations = documentOperations(inspection.document).length;
      log(
        `  ok: ${inspection.routes.length} routes, ${operations} documented operations`,
      );
      continue;
    }
    failed = true;
    error(
      `  ${target.name}: ${problems.length} problem${problems.length === 1 ? '' : 's'}`,
    );
    for (const { message, fix } of problems) {
      error(`    ${message}`);
      error(`      Fix: ${fix}`);
    }
  }
  if (failed) {
    error(
      `\nThe rules are in ${SPEC} ("API documentation"). Re-run the check with \`${rerun}\`.`,
    );
  }
  return failed ? 1 : 0;
}

async function main(argv) {
  const all = templateTargets();
  const names = argv.filter((argument) => !argument.startsWith('-'));
  const unknown = names.filter(
    (name) => !all.some((target) => target.name === name),
  );
  if (unknown.length > 0) {
    console.error(
      `Unknown application ${unknown.join(', ')}; expected ${all.map(({ name }) => name).join(', ')}.`,
    );
    return 2;
  }
  return runOpenApiCheck(
    names.length > 0 ? all.filter(({ name }) => names.includes(name)) : all,
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exitCode = await main(process.argv.slice(2));
}
