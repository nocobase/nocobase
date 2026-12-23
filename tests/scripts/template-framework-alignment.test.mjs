import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { builtinModules } from 'node:module';
import path from 'node:path';
import test from 'node:test';

import { collectRuntimeSpecifiers } from '../../scripts/check-runtime-deps.mjs';

const directory = path.resolve(
  import.meta.dirname,
  '../../packages/templates/app-template-default',
);
const template = {
  kind: 'default',
  directory,
  manifest: JSON.parse(
    readFileSync(path.join(directory, 'package.json'), 'utf8'),
  ),
};
const runtimeExtensions = ['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs'];
const builtins = new Set(
  builtinModules.flatMap((name) => [name, name.replace(/^node:/u, '')]),
);

function runtimeFilesIn(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (
      ['dev-commands', 'dist', 'node_modules', 'tests'].includes(entry.name)
    ) {
      return [];
    }
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return runtimeFilesIn(target);
    return runtimeExtensions.includes(path.extname(entry.name)) ? [target] : [];
  });
}

function resolveRuntimeRelative(from, specifier) {
  const unresolved = path.resolve(path.dirname(from), specifier);
  const base = unresolved.replace(/\.(?:c|m)?js$/u, '');
  const candidates = [
    unresolved,
    ...runtimeExtensions.map((extension) => `${base}${extension}`),
    ...runtimeExtensions.map((extension) =>
      path.join(base, `index${extension}`),
    ),
  ];
  return candidates.find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
}

function runtimePackageName(specifier) {
  if (
    specifier.startsWith('.') ||
    specifier.startsWith('/') ||
    specifier.startsWith('#') ||
    specifier.startsWith('@/') ||
    specifier.startsWith('node:')
  ) {
    return undefined;
  }
  const segments = specifier.split('/');
  return specifier.startsWith('@')
    ? segments.slice(0, 2).join('/')
    : segments[0];
}

function runtimeDependencies(template) {
  const pending = ['server', 'database', 'cli'].flatMap((directory) =>
    runtimeFilesIn(path.join(template.directory, directory)),
  );
  const visited = new Set();
  const imported = new Map();
  while (pending.length > 0) {
    const file = pending.pop();
    if (!file || visited.has(file)) continue;
    visited.add(file);
    for (const specifier of collectRuntimeSpecifiers(
      readFileSync(file, 'utf8'),
      file,
    )) {
      if (specifier.startsWith('.')) {
        const resolved = resolveRuntimeRelative(file, specifier);
        assert.ok(resolved, `unresolved ${specifier} from ${file}`);
        if (
          !resolved.includes(`${path.sep}cli${path.sep}dev-commands${path.sep}`)
        ) {
          pending.push(resolved);
        }
        continue;
      }
      const dependency = runtimePackageName(specifier);
      if (
        dependency &&
        dependency !== template.manifest.name &&
        !builtins.has(dependency)
      ) {
        imported.set(dependency, path.relative(template.directory, file));
      }
    }
  }
  return imported;
}

test(`default does not integrate development annotations`, () => {
  for (const file of ['vite.config.ts', 'Dockerfile.dockerignore']) {
    const source = readFileSync(path.join(template.directory, file), 'utf8');
    assert.doesNotMatch(source, /agent[-_]?annotations|annotationsEnabled/iu);
  }
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    assert.equal(
      template.manifest[field]?.['@gchust/agent-annotations'],
      undefined,
    );
  }
  assert.equal(
    existsSync(
      path.join(template.directory, 'client/agent-annotations-host.ts'),
    ),
    false,
  );
});

test(`default carries no Hub publishing`, () => {
  // NocoBase Hub is discontinued: neither @nocobase/hub-cli nor the publishing flag it replaced may come back.
  assert.equal(
    template.manifest.devDependencies?.['@nocobase/hub-cli'],
    undefined,
  );
  assert.equal(
    template.manifest.dependencies?.['@nocobase/hub-cli'],
    undefined,
  );
  assert.equal(template.manifest.nocobase?.cli?.publishing, undefined);
});

test(`default publishes its Dockerfile to generated applications`, () => {
  // BuildKit reads `Dockerfile.dockerignore` only beside the Dockerfile it belongs to. Shipping one without the
  // other builds an image from a context that includes config.yml, .env, and storage/.
  for (const entry of ['Dockerfile', 'Dockerfile.dockerignore']) {
    assert.ok(
      template.manifest.files.includes(entry),
      `files must list ${entry}`,
    );
  }
});

test(`default publishes the shadcn MCP configuration for each editor`, () => {
  // Claude Code, Cursor and VS Code read these from the project; each runs the application's own shadcn CLI.
  for (const entry of ['.mcp.json', '.cursor/mcp.json', '.vscode/mcp.json']) {
    assert.ok(
      template.manifest.files.includes(entry),
      `files must list ${entry}`,
    );
    const config = readFileSync(path.join(template.directory, entry), 'utf8');
    const servers =
      JSON.parse(config)[
        entry === '.vscode/mcp.json' ? 'servers' : 'mcpServers'
      ];
    assert.deepEqual(servers.shadcn, {
      command: 'pnpm',
      args: ['exec', 'shadcn', 'mcp'],
    });
  }
});

test(`default publishes the database directory by part, not whole`, () => {
  // `files` is a whitelist npm applies ahead of every ignore file, so a bare `database` entry publishes
  // whatever `collections generate` happens to have written locally: a snapshot of one developer's database,
  // in whatever dialect they run it against, shipped to every application scaffolded from the template.
  // Neither .gitignore nor .npmignore can take it back out. Name the parts that are source instead.
  const { files } = template.manifest;
  assert.equal(files.includes('database'), false);
  for (const entry of [
    'database/tsconfig.json',
    'database/*/migrations/**',
    'database/*/seeds/**',
  ]) {
    assert.ok(files.includes(entry), `files must list ${entry}`);
  }
});

test(`default pins direct NocoBase dependencies at pack time`, () => {
  for (const section of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(template.manifest[section])) {
      if (name.startsWith('@nocobase/')) {
        assert.equal(range, 'workspace:*', `${section}.${name}`);
      }
    }
  }
});

test(`default declares server runtime packages in dependencies only`, () => {
  const { dependencies, devDependencies } = template.manifest;
  const duplicates = Object.keys(dependencies).filter(
    (name) => name in devDependencies,
  );
  assert.deepEqual(duplicates, []);
  assert.ok(dependencies['@nocobase/db']);
  const drivers = Object.keys(dependencies).filter(
    (name) => /^@nocobase\/db-/u.test(name) && name !== '@nocobase/db-testkit',
  );
  assert.deepEqual(
    drivers,
    [],
    `production dialect drivers before configuration`,
  );
  for (const dialect of ['mssql', 'mysql', 'oracle', 'postgres', 'sqlite']) {
    assert.ok(devDependencies[`@nocobase/db-${dialect}`]);
  }
  assert.equal(dependencies.hono, 'catalog:');
  assert.equal(devDependencies.hono, undefined);
  for (const [name, file] of runtimeDependencies(template)) {
    assert.ok(
      dependencies[name],
      `${name} is imported at runtime by ${file} but is not in dependencies`,
    );
  }
});

test(`default keeps the homepage lines the commercial templates rewrite`, () => {
  // The Pro repository's `scripts/home-capabilities.mjs` replaces these two passages verbatim to place its own cards
  // between the open-source ones; any other change to them breaks composing the commercial templates.
  const source = readFileSync(
    path.join(directory, 'client/pages/home/capabilities.ts'),
    'utf8',
  );
  assert.ok(
    source.includes(
      '  readonly copy?: Readonly<Record<string, CapabilityCopy>>;\n}',
    ),
    'Capability ends with its copy field',
  );
  assert.ok(
    source.includes(
      'export const CAPABILITIES: readonly Capability[] = [\n  ...OPEN_SOURCE_CAPABILITIES,\n  ...EDITION_CAPABILITIES,\n];',
    ),
    'CAPABILITIES lists the open-source cards, then the edition ones',
  );
});
