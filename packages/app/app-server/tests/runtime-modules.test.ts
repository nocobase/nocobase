// Runtime-compiled front-end modules: shared imports become shims, bundled packages are compiled in, other imports
// are refused with their file and line, styles are generated against the theme, and a build is compiled once.
import { existsSync } from 'node:fs';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  directoryManifestSource,
  incompatibleImports,
  respondWithRuntimeModule,
  RuntimeModuleCompileError,
  RuntimeModuleCompiler,
  runtimeModuleHash,
  RuntimeModulesUnavailableError,
  type RuntimeModulesManifest,
  type RuntimeModuleSource,
} from '../src/runtime-modules/index.js';
import { registerSpaRoutes } from '../src/spa/routes.js';

let root: string;
let manifestDir: string;
let pluginDir: string;

const manifest: RuntimeModulesManifest = {
  version: 1,
  modules: {
    react: { shim: 'shared/react.js', exports: ['useState', 'useMemo'] },
    'react/jsx-runtime': {
      shim: 'shared/jsx.js',
      exports: ['Fragment', 'jsx', 'jsxs'],
    },
    '#components/ui/button': {
      shim: 'shared/button.js',
      exports: ['Button', 'buttonVariants'],
    },
  },
  theme: 'theme.css',
  types: 'types/index.d.ts',
};

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'runtime-modules-'));
  manifestDir = path.join(root, 'client/runtime-modules');
  await mkdir(path.join(manifestDir, 'shared'), { recursive: true });
  await writeFile(
    path.join(manifestDir, 'manifest.json'),
    JSON.stringify(manifest),
  );
  await writeFile(
    path.join(manifestDir, 'shared/react.js'),
    'export const useState = 1;',
  );
  await writeFile(
    path.join(manifestDir, 'theme.css'),
    [
      "@import 'tailwindcss';",
      '@custom-variant dark (&:is(.dark *));',
      '@theme inline { --color-primary: var(--primary); }',
      ':root { --primary: oklch(0.5 0.2 260); }',
    ].join('\n'),
  );
  // A stateless package the source bundles: it imports React, which must stay the shared instance.
  pluginDir = path.join(root, 'plugin');
  const icons = path.join(pluginDir, 'node_modules/fixture-icons');
  await mkdir(icons, { recursive: true });
  await writeFile(
    path.join(icons, 'package.json'),
    JSON.stringify({
      name: 'fixture-icons',
      version: '1.0.0',
      type: 'module',
      exports: './index.js',
      sideEffects: false,
    }),
  );
  await writeFile(
    path.join(icons, 'index.js'),
    [
      "import { useMemo } from 'react';",
      'export const CheckIcon = () => useMemo(() => "check-icon-body", []);',
      'export const UnusedIcon = () => "unused-icon-body";',
    ].join('\n'),
  );
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

const compiler = (cacheDir = path.join(root, 'cache')) =>
  new RuntimeModuleCompiler({
    manifest: directoryManifestSource(manifestDir),
    publicBasePath: '/crm',
    cacheDir,
  });

const source = (
  files: Record<string, string>,
  entries = ['steps/fin.tsx'],
): RuntimeModuleSource => ({
  scope: 'approvalFlows/trip',
  files,
  entries,
  publicPath: '/api/approvalFlows/trip/modules',
  bundle: { packages: ['fixture-icons'], resolveDir: pluginDir },
  stylesheet: 'steps.css',
});

const step = [
  "import { useState } from 'react';",
  "import { Button } from '#components/ui/button';",
  "import { CheckIcon } from 'fixture-icons';",
  "import { Progress } from '#components/ui/progress';",
  "import { label } from '../lib/label';",
  'export default function Fin() {',
  '  const [value] = useState(1);',
  '  return <Button className="text-primary dark:bg-primary"><CheckIcon /><Progress value={value} />{label}</Button>;',
  '}',
].join('\n');
const files = {
  'steps/fin.tsx': step,
  'steps/start.tsx':
    'import { label } from \'../lib/label\';\nexport default function Start() { return <p className="mt-4">{label}</p>; }',
  'lib/label.ts': "export const label = 'Shared label';",
  'components/ui/progress.tsx':
    'export function Progress({ value }: { value: number }) { return <div className="h-2" data-value={value} />; }',
};

describe('RuntimeModuleCompiler', () => {
  it('compiles entries against the shims, bundles what is registered and generates the styles', async () => {
    const build = await compiler().compile(
      source(files, ['steps/fin.tsx', 'steps/start.tsx']),
    );
    const hash = runtimeModuleHash(files);
    expect(build.hash).toBe(hash);
    expect(build.id).toMatch(/^[0-9a-f]{16}$/);
    expect(build.baseUrl).toBe(
      `/crm/api/approvalFlows/trip/modules/${hash}/${build.id}`,
    );
    expect(build.entries['steps/fin.tsx']).toEqual({
      js: `${build.baseUrl}/steps/fin.js`,
      css: `${build.baseUrl}/steps.css`,
    });
    const fin = Buffer.from(
      build.files.get('steps/fin.js')!.contents,
    ).toString();
    // Shared modules are imported from their shims, from the source and from inside the bundled package.
    expect(fin).toContain('/crm/runtime-modules/shared/react.js');
    expect(fin).toContain('/crm/runtime-modules/shared/button.js');
    expect(fin).toContain('check-icon-body');
    expect(fin).not.toContain('unused-icon-body');
    // The carried component is compiled in, and code both entries use goes into a chunk.
    expect(fin).toContain('data-value');
    expect(
      [...build.files.keys()].some((file) => file.startsWith('chunks/')),
    ).toBe(true);
    expect(build.files.get('steps/fin.js.map')).toBeDefined();
    expect(build.imports).toEqual({
      '#components/ui/button': ['Button'],
      react: ['useMemo', 'useState'],
      'react/jsx-runtime': expect.arrayContaining(['jsx']),
    });
    const css = Buffer.from(build.files.get('steps.css')!.contents).toString();
    expect(css).toContain('.text-primary');
    expect(css).toContain('.mt-4');
    expect(css).toContain('.h-2');
    expect(css).toContain('.dark');
    // The theme is referenced, not emitted again: no preflight, no theme variables.
    expect(css).not.toContain('box-sizing');
    expect(css).not.toContain('--primary: oklch');
  });

  it('keeps the styles inside the scope element, so a utility mentioned in a comment never reaches the host page', async () => {
    const scoped = {
      'steps/fin.tsx':
        '// The note is hidden from the manager.\nexport default function Fin() { return <p className="mt-4 md:flex dark:bg-primary">x</p>; }',
    };
    const build = await compiler().compile({
      ...source(scoped),
      styleScope: '[data-approval-page]',
    });
    const css = Buffer.from(build.files.get('steps.css')!.contents).toString();
    expect(css).toContain(':where([data-approval-page]) .hidden');
    expect(css).toContain(':where([data-approval-page]) .mt-4');
    expect(css).toMatch(
      /@media[^{]*\{\s*:where\(\[data-approval-page\]\) \.md\\:flex/,
    );
    // No style rule escapes the scope; keyframes and registered properties are not selectors.
    const selectors = [
      ...css
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .matchAll(/(?:^|[;}])\s*([^@{};]+)\{/g),
    ]
      .map((match) => match[1].trim())
      .filter((selector) => !/^(?:from|to|\d+%)/.test(selector));
    expect(selectors.length).toBeGreaterThan(0);
    for (const selector of selectors)
      for (const part of selector.split(/,(?![^(]*\))/))
        expect(part.trim()).toMatch(/^:where\(\[data-approval-page\]\) /);
    // Unscoped, the same source styles the whole document.
    // Unscoped, the same source is the same version but other output, so it is served at another address.
    const plain = await compiler().compile(source(scoped));
    expect(plain.hash).toBe(build.hash);
    expect(plain.id).not.toBe(build.id);
    expect(plain.entries['steps/fin.tsx']!.css).not.toBe(
      build.entries['steps/fin.tsx']!.css,
    );
    expect(
      Buffer.from(plain.files.get('steps.css')!.contents).toString(),
    ).toMatch(/(?:^|\n)\.hidden\s*\{/);
  });

  it('generates no stylesheet when told so, whichever build of the source came first', async () => {
    const own = {
      'steps/fin.tsx': 'export default () => <p className="mt-4" />;',
    };
    for (const order of [
      [undefined, null],
      [null, undefined],
    ] as const) {
      const shared = compiler(
        path.join(root, `cache-styles-${String(order[0])}`),
      );
      for (const stylesheet of order) {
        const build = await shared.compile({ ...source(own), stylesheet });
        expect(build.entries['steps/fin.tsx']!.css).toBe(
          stylesheet === null ? null : `${build.baseUrl}/styles.css`,
        );
      }
    }
  });

  it('records a shared module imported dynamically, so a manifest dropping it is found', async () => {
    const build = await compiler().compile(
      source({
        'steps/fin.tsx':
          "export default async function Fin() { const { Button } = await import('#components/ui/button'); return Button; }",
      }),
    );
    expect(build.imports).toEqual({ '#components/ui/button': ['*'] });
    const { '#components/ui/button': _dropped, ...modules } = manifest.modules;
    expect(
      incompatibleImports(build.imports, { ...manifest, modules }),
    ).toEqual([{ id: '#components/ui/button', missing: ['*'] }]);
  });

  it('remembers a source that does not compile, so a broken version is not compiled again for every page', async () => {
    const shared = compiler(path.join(root, 'cache-broken'));
    const broken = source({ 'steps/fin.tsx': 'export default (' });
    const first = await shared
      .compile(broken)
      .catch((caught: unknown) => caught);
    expect(first).toBeInstanceOf(RuntimeModuleCompileError);
    expect(
      await shared.compile(broken).catch((caught: unknown) => caught),
    ).toBe(first);
  });

  it('compiles again when a bundled package is upgraded, at another address', async () => {
    const cacheDir = path.join(root, 'cache-upgrade');
    const before = await compiler(cacheDir).compile(source(files));
    const manifestFile = path.join(
      pluginDir,
      'node_modules/fixture-icons/package.json',
    );
    const original = await readFile(manifestFile, 'utf8');
    await writeFile(
      manifestFile,
      original.replace('"version":"1.0.0"', '"version":"1.0.1"'),
    );
    try {
      const after = await compiler(cacheDir).compile(source(files));
      expect(after.hash).toBe(before.hash);
      expect(after.id).not.toBe(before.id);
    } finally {
      await writeFile(manifestFile, original);
    }
  });

  it.skipIf(process.getuid === undefined)(
    'keeps no builds in a cache directory others can change',
    async () => {
      const shared = path.join(root, 'shared-tmp');
      await mkdir(shared);
      // Writable by everyone and without the sticky bit: anyone could swap the cache for code of their own.
      await chmod(shared, 0o777);
      const cacheDir = path.join(shared, 'cache');
      const build = await compiler(cacheDir).compile(source(files));
      expect(build.files.get('steps/fin.js')).toBeDefined();
      expect(existsSync(cacheDir)).toBe(false);
    },
  );

  it('refuses an import the application neither shares nor bundles, naming the file and line', async () => {
    const error = await compiler()
      .compile(
        source({
          'steps/fin.tsx':
            "import { x } from 'left-pad';\nimport { y } from '#components/ui/missing';\nexport default () => x + y;",
        }),
      )
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(RuntimeModuleCompileError);
    expect((error as RuntimeModuleCompileError).problems).toEqual([
      expect.objectContaining({
        file: 'steps/fin.tsx',
        line: 1,
        message: expect.stringContaining('"left-pad" is not available'),
      }),
      expect.objectContaining({
        file: 'steps/fin.tsx',
        line: 2,
        message: expect.stringContaining('"missing"'),
      }),
    ]);
  });

  it('compiles a build once, and finds it in the local cache after a restart', async () => {
    const cacheDir = path.join(root, 'cache-once');
    const first = compiler(cacheDir);
    const sameFiles = {
      ...files,
      'lib/label.ts': "export const label = 'Once';",
    };
    const [a, b] = await Promise.all([
      first.compile(source(sameFiles)),
      first.compile(source(sameFiles)),
    ]);
    expect(a).toBe(b);
    const restarted = await compiler(cacheDir).compile(source(sameFiles));
    expect(restarted).not.toBe(a);
    expect(restarted.hash).toBe(a.hash);
    expect([...restarted.files.keys()].sort()).toEqual(
      [...a.files.keys()].sort(),
    );
    expect(restarted.imports).toEqual(a.imports);
  });

  it('compiles alike on every instance', async () => {
    const one = await compiler(path.join(root, 'instance-a')).compile(
      source(files),
    );
    const other = await compiler(path.join(root, 'instance-b')).compile(
      source(files),
    );
    expect([...other.files.keys()].sort()).toEqual(
      [...one.files.keys()].sort(),
    );
    for (const [file, content] of one.files)
      expect(
        Buffer.from(other.files.get(file)!.contents).equals(
          Buffer.from(content.contents),
        ),
      ).toBe(true);
  });

  it('serves a version for good and a draft never', async () => {
    const build = await compiler().compile(source(files));
    const version = respondWithRuntimeModule(
      build,
      `${build.id}/steps/fin.js`,
      {
        immutable: true,
      },
    );
    expect(version.status).toBe(200);
    expect(version.headers.get('cache-control')).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(version.headers.get('content-type')).toContain('text/javascript');
    const draft = respondWithRuntimeModule(build, `${build.id}/steps.css`, {
      immutable: false,
    });
    expect(draft.headers.get('cache-control')).toBe('no-store');
    expect(
      respondWithRuntimeModule(build, `${build.id}/steps/other.js`, {
        immutable: true,
      }).status,
    ).toBe(404);
    // Another build of the same source, such as before the theme changed: never answered with this build's files.
    expect(
      respondWithRuntimeModule(build, '0000000000000000/steps/fin.js', {
        immutable: true,
      }).status,
    ).toBe(404);
  });

  it('reports an application built without runtime modules', async () => {
    const missing = new RuntimeModuleCompiler({
      manifest: directoryManifestSource(path.join(root, 'nowhere')),
      publicBasePath: '',
      cacheDir: path.join(root, 'cache-missing'),
    });
    await expect(missing.compile(source(files))).rejects.toBeInstanceOf(
      RuntimeModulesUnavailableError,
    );
  });
});

describe('incompatibleImports', () => {
  it('finds dropped modules and names a rebuilt application no longer exports', () => {
    expect(
      incompatibleImports(
        {
          react: ['useState', 'useOld', 'default'],
          '#components/ui/button': ['Button'],
          '#components/ui/gone': ['Gone'],
        },
        manifest,
      ),
    ).toEqual([
      { id: 'react', missing: ['useOld'] },
      { id: '#components/ui/gone', missing: ['Gone'] },
    ]);
  });
});

describe('SPA runtime-module shims', () => {
  it('serves the shims of the client build under the mount path, revalidated', async () => {
    const router = new Hono();
    await writeFile(path.join(root, 'client/index.html'), '<html></html>');
    registerSpaRoutes(router, {
      basePath: '/crm',
      indexPath: path.join(root, 'client/index.html'),
    });
    const response = await router.request(
      'http://localhost/crm/runtime-modules/shared/react.js',
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-cache');
    expect(await response.text()).toContain('useState');
  });
});
