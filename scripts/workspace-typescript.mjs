import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript6';

import { mapWithConcurrency } from './pack-check.mjs';
import { readWorkspace } from './select-quality-scope.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);

const cache = 'node_modules/.cache/nocobase-tsc';
const solution = 'tsconfig.workspace.json';
const checkSolution = 'tsconfig.workspace-check.json';
const buildConfigArgument = /^tsc -p ([\w./-]+\.json)$/u;
const checkConfigArgument = /^tsc -p ([\w./-]+\.json)(?: --noEmit)?$/u;

// These build scripts wrap tsc for standalone builds. The workspace compiler takes over the compilation here.
const wrappedBuilds = new Map([
  [
    '@nocobase/app-cli',
    {
      configs: ['tsconfig.json', 'tsconfig.scripts.json'],
      after: ['node ./scripts/build.mjs --assets-only'],
    },
  ],
  ['@nocobase/app-installer', { configs: ['tsconfig.json'] }],
  ['@nocobase/create-app', { configs: ['tsconfig.json'] }],
  ['@nocobase/create-plugin', { configs: ['tsconfig.json'] }],
]);

// These retain their own build pipelines. dev-config bootstraps the shared tooling,
// and application builds also run Vite, hooks, and deployment packaging.
const separateBuilds = new Set([
  '@nocobase/dev-config',
  '@nocobase/app-template-default',
  '@nocobase/app-template-examples',
  '@nocobase/docs',
  '@nocobase/ui-library',
]);

function buildSteps(info) {
  const { name, manifest } = info;
  const script = manifest.scripts?.build;
  if (!script || separateBuilds.has(name)) return;
  const wrapper = wrappedBuilds.get(name);
  if (wrapper && script === 'node ./scripts/build.mjs') return wrapper;

  const steps = script.split(' && ');
  // Incremental builds discard obsolete output when the compiler inputs change.
  if (['pnpm clean', 'node ./scripts/clean-dist.mjs'].includes(steps[0]))
    steps.shift();
  const configs = [];
  while (buildConfigArgument.test(steps[0]))
    configs.push(buildConfigArgument.exec(steps.shift())[1]);
  if (
    configs.length === 0 ||
    steps.some(
      (step) =>
        !/^(?:nocobase-db-manifests|node \.\/scripts\/[\w.-]+\.mjs)$/u.test(
          step,
        ),
    )
  ) {
    throw new Error(`Unsupported build script in ${name}: ${script}`);
  }
  return { configs, after: steps };
}

function checkConfigs(info) {
  return (info.manifest.scripts?.typecheck ?? '')
    .split(' && ')
    .filter(Boolean)
    .map((step) => {
      const script = /^pnpm ([\w:]+)$/u.exec(step)?.[1];
      const config = checkConfigArgument.exec(
        info.manifest.scripts[script] ?? step,
      )?.[1];
      if (!config)
        throw new Error(`Unsupported typecheck step in ${info.name}: ${step}`);
      return config;
    });
}

function parseConfig(config) {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    config,
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (error) => {
        throw new Error(
          ts.flattenDiagnosticMessageText(error.messageText, '\n'),
        );
      },
    },
  );
  if (parsed.errors.length) {
    throw new Error(
      ts.formatDiagnostics(parsed.errors, {
        getCanonicalFileName: (file) => file,
        getCurrentDirectory: () => root,
        getNewLine: () => '\n',
      }),
    );
  }
  return parsed;
}

function relative(from, to) {
  return path.relative(from, to).split(path.sep).join('/');
}

function writeJson(file, data) {
  const content = JSON.stringify(data, null, 2) + '\n';
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function references(file, projects) {
  return [...new Set(projects)].sort().map((target) => ({
    path: relative(path.dirname(file), target),
  }));
}

function projectFile(directory, config, kind) {
  return path.join(
    directory,
    '.tsbuild',
    config.replace(/\.json$/u, `.${kind}.json`),
  );
}

function writeProject(directory, config, kind, dependencies, parsed, files) {
  const file = projectFile(directory, config, kind);
  const from = path.dirname(file);
  const build = kind === 'build';
  const tsBuildInfoFile = path.join(
    directory,
    cache,
    `${config.replaceAll('/', '--')}.${kind}.tsbuildinfo`,
  );
  const compilerOptions = {
    incremental: true,
    ...(build && parsed.options.declaration === true && { composite: true }),
    ...(!build && { noEmit: true }),
    tsBuildInfoFile: `./${relative(from, tsBuildInfoFile)}`,
  };
  writeJson(file, {
    extends: `./${relative(from, path.join(directory, config))}`,
    compilerOptions,
    ...(files && {
      include: [],
      files: files.map((input) => relative(from, input)),
    }),
    references: references(file, dependencies),
  });
  return { file, tsBuildInfoFile, parsed, compilerOptions };
}

function prepareProjects(workspace) {
  const projects = new Map();
  for (const info of workspace.values()) {
    const steps = buildSteps(info);
    if (!steps) continue;
    const buildConfigs = steps.configs.map((config) =>
      parseConfig(path.resolve(root, info.directory, config)),
    );
    projects.set(info.name, { ...info, ...steps, buildConfigs });
  }

  for (const info of projects.values()) {
    const upstream = [...info.dependencies].flatMap((name) => {
      const dependency = projects.get(name);
      // Command-line tools without declarations are solution leaves. Keep their
      // JS-only output and reference only the libraries that emit types.
      if (dependency?.buildConfigs[0].options.declaration !== true) return [];
      return [
        projectFile(dependency.directory, dependency.configs[0], 'build'),
      ];
    });
    info.buildProjects = info.configs.map((config, index) => {
      const parsed = info.buildConfigs[index];
      const dependencies =
        index === 0
          ? upstream
          : [
              ...upstream,
              ...(info.buildConfigs[0].options.declaration
                ? [projectFile(info.directory, info.configs[0], 'build')]
                : []),
            ];
      return writeProject(
        info.directory,
        config,
        'build',
        dependencies,
        parsed,
      );
    });
    info.checkProjects = [];
    const emittedInputs = new Set(
      info.buildProjects.flatMap(({ parsed }) => parsed.fileNames),
    );
    for (const config of checkConfigs(info)) {
      if (info.configs.includes(config)) continue;
      const parsed = parseConfig(path.resolve(root, info.directory, config));
      const files = parsed.fileNames.filter(
        (file) => !emittedInputs.has(file) || /\.d\.[cm]?ts$/u.test(file),
      );
      if (!files.some((file) => !/\.d\.[cm]?ts$/u.test(file))) continue;
      // This suite checks private generic types whose distinctions are erased by declaration emit.
      // Keep checking that package's source while still referencing its workspace dependencies.
      const checksSource = info.name === '@nocobase/app-plugin-authorization';
      info.checkProjects.push(
        writeProject(
          info.directory,
          config,
          'check',
          checksSource || !info.buildProjects[0].compilerOptions.composite
            ? upstream
            : [...upstream, info.buildProjects[0].file],
          parsed,
          checksSource ? undefined : files,
        ),
      );
    }
  }
  return projects;
}

function run(command, args, { cwd = root, env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env, stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `${command} ${args.join(' ')} failed in ${cwd} (${signal ?? code})`,
          ),
        );
    });
  });
}

function runPnpm(info, command, env) {
  return run('pnpm', [command], {
    cwd: path.resolve(root, info.directory),
    env,
  });
}

function closure(workspace, names) {
  const selected = new Set(names);
  for (const name of selected) {
    const info = workspace.get(name);
    if (!info) throw new Error(`Unknown workspace package: ${name}`);
    for (const dependency of info.dependencies) selected.add(dependency);
  }
  return selected;
}

async function resetStaleOutputs(info) {
  const directory = path.resolve(root, info.directory);
  const state = path.join(directory, cache, 'inputs.json');
  const inputs = info.buildProjects.map(({ parsed, compilerOptions }) => ({
    outDir: relative(directory, parsed.options.outDir),
    options: { ...parsed.options, ...compilerOptions },
    files: parsed.fileNames.map((file) => relative(directory, file)).sort(),
  }));
  if (
    existsSync(state) &&
    readFileSync(state, 'utf8') === JSON.stringify(inputs, null, 2) + '\n' &&
    // TypeScript 7 considers the build info file itself as the output for freshness.
    // A partial dist deletion must invalidate it even when every input is unchanged.
    info.buildProjects.every(({ parsed }) =>
      ts
        .getAllProjectOutputs(parsed, !ts.sys.useCaseSensitiveFileNames)
        .every(
          (output) => output.endsWith('.tsbuildinfo') || existsSync(output),
        ),
    )
  ) {
    return;
  }
  for (const { outDir } of inputs) {
    if (outDir !== 'dist')
      throw new Error(
        `Unexpected output directory for ${info.name}: ${outDir}`,
      );
  }
  await rm(path.join(directory, 'dist'), { recursive: true, force: true });
  for (const { tsBuildInfoFile } of info.buildProjects)
    await rm(tsBuildInfoFile, { force: true });
  writeJson(state, inputs);
}

const mode = process.argv[2];
if (!['build', 'typecheck', 'quality', 'references'].includes(mode)) {
  throw new Error('Expected build, typecheck, quality, or references');
}
const workspace = readWorkspace(root);
const names =
  mode === 'quality' && process.env.QUALITY_PACKAGES !== undefined
    ? JSON.parse(process.env.QUALITY_PACKAGES)
    : [...workspace.keys()];
if (!Array.isArray(names) || names.some((name) => typeof name !== 'string')) {
  throw new Error(
    'QUALITY_PACKAGES must be a JSON array of workspace package names',
  );
}
const buildNames =
  mode === 'quality' && process.env.QUALITY_BUILD_FULL === 'true'
    ? [...workspace.keys()]
    : names;
const building = mode === 'build' || mode === 'quality';
const checking = mode === 'typecheck' || mode === 'quality';
const selected = closure(workspace, [...buildNames, ...names]);
const projects = prepareProjects(workspace);
const selectedProjects = [...projects.values()].filter(({ name }) =>
  selected.has(name),
);

const buildReferences = references(
  solution,
  selectedProjects.flatMap(({ buildProjects }) =>
    buildProjects.map(({ file }) => file),
  ),
);
const checkReferences = references(
  checkSolution,
  names.flatMap(
    (name) => projects.get(name)?.checkProjects.map(({ file }) => file) ?? [],
  ),
);
writeJson(solution, { files: [], references: buildReferences });
writeJson(checkSolution, { files: [], references: checkReferences });

// A scoped plan can have no emitting projects or no additional check projects.
// tsc -b rejects a solution that has neither source files nor references.
const compilerSolutions = [];
if (buildReferences.length) compilerSolutions.push(solution);
if ((checking || mode === 'references') && checkReferences.length)
  compilerSolutions.push(checkSolution);

const tsc = path.join(root, 'node_modules/typescript/bin/tsc');
const workers = Math.min(availableParallelism(), 4);
const compilerArgs = [
  '-b',
  ...compilerSolutions,
  '--builders',
  String(workers),
  '--checkers',
  '1',
  '--stopBuildOnErrors',
];
if (mode === 'references') {
  if (compilerSolutions.length)
    await run(process.execPath, [tsc, ...compilerArgs, '--dry']);
} else {
  await run('pnpm', ['dev-config:build']);
  await mapWithConcurrency(selectedProjects, workers, resetStaleOutputs);
  const sourceCount = selectedProjects.reduce(
    (count, { buildProjects }) => count + buildProjects.length,
    0,
  );
  const checkCount = checking
    ? names.reduce(
        (count, name) =>
          count + (projects.get(name)?.checkProjects.length ?? 0),
        0,
      )
    : 0;
  console.log(
    `Building ${sourceCount} source projects and checking ${checkCount} additional projects with ${workers} TypeScript builders.`,
  );
  if (compilerSolutions.length)
    await run(process.execPath, [tsc, ...compilerArgs]);

  await mapWithConcurrency(selectedProjects, workers, async (info) => {
    for (const step of info.after ?? []) {
      const [command, ...args] = step.split(' ');
      const cwd = path.resolve(root, info.directory);
      if (command === 'nocobase-db-manifests') {
        await run(
          process.execPath,
          [
            path.join(
              root,
              'packages/tools/dev-config/bin/database-manifests.js',
            ),
          ],
          { cwd },
        );
      } else {
        await run(process.execPath, args, { cwd });
      }
    }
  });
  if (building) {
    const env = {
      ...process.env,
      NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD: '1',
    };
    const separate = [...workspace.values()].filter(
      (info) =>
        buildNames.includes(info.name) &&
        info.name !== '@nocobase/dev-config' &&
        separateBuilds.has(info.name),
    );
    // UI Library builds against the templates, so finish their app builds first.
    await mapWithConcurrency(
      separate.filter(({ name }) => name !== '@nocobase/ui-library'),
      workers,
      (info) => runPnpm(info, 'build', env),
    );
    for (const info of separate.filter(
      ({ name }) => name === '@nocobase/ui-library',
    ))
      await runPnpm(info, 'build', env);
  }
  if (checking) {
    const remainingChecks = names
      .map((name) => workspace.get(name))
      .filter(
        ({ name, directory, manifest }) =>
          !projects.has(name) &&
          manifest.scripts?.typecheck &&
          // Template builds already check all three application configurations.
          !(
            building &&
            buildNames.includes(name) &&
            directory.startsWith('packages/templates/')
          ),
      );
    await mapWithConcurrency(remainingChecks, workers, (info) =>
      runPnpm(info, 'typecheck'),
    );
    if (mode === 'typecheck' || process.env.QUALITY_DB_CHECKS !== 'false')
      await run('pnpm', ['db:typecheck']);
  }
}
