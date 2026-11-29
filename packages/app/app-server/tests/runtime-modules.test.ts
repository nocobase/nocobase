import { mkdtemp, mkdir, rm, writeFile, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';
import {
  RuntimeModuleCompiler,
  incompatibleRuntimeImports,
  type RuntimeHostManifest,
} from '../src/runtime-modules/index.js';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});
const manifest: RuntimeHostManifest = {
  modules: {
    react: {
      file: 'runtime-modules/shared/react.js',
      exports: ['default', 'forwardRef', 'createElement', 'useState'],
    },
    'react/jsx-runtime': {
      file: 'runtime-modules/shared/jsx.js',
      exports: ['jsx', 'jsxs', 'Fragment'],
    },
    '#components/ui/button': {
      file: 'runtime-modules/shared/button.js',
      exports: ['Button'],
    },
  },
  styles: 'runtime-modules/styles/host.css',
};
async function fixture() {
  const clientDir = await mkdtemp(path.join(os.tmpdir(), 'runtime-client-'));
  roots.push(clientDir);
  const cacheDir = path.join(clientDir, 'cache');
  await mkdir(path.join(clientDir, 'runtime-modules/styles'), {
    recursive: true,
  });
  await writeFile(
    path.join(clientDir, 'runtime-modules/manifest.json'),
    JSON.stringify(manifest),
  );
  await writeFile(
    path.join(clientDir, manifest.styles!),
    '@theme {--color-brand: #abcdef;} @custom-variant dark (&:where(.dark *));',
  );
  return {
    options: { clientDir, cacheDir, publicBase: '/nested/app/' },
    cacheDir,
  };
}
it('compiles immutable version sources against the host, including package-local components, assets and theme utilities', async () => {
  const { options, cacheDir } = await fixture();
  const compiler = new RuntimeModuleCompiler(options);
  const source = {
    files: {
      'steps/start.tsx': `import {Button} from '#components/ui/button'; import {Label} from '#components/ui/label'; import image from '../assets/logo.svg'; export default function Start(){return <Button className="bg-brand dark:mt-[47px]"><Label src={image}/></Button>}`,
      'components/ui/label.tsx':
        'export function Label({src}){ return <img src={src}/> }',
    },
    entries: ['steps/start.tsx'],
    assets: { 'assets/logo.svg': '/nested/app/media/logo.svg' },
  };
  const [one, two] = await Promise.all([
    compiler.compile(source),
    compiler.compile(source),
  ]);
  expect(one).toBe(two);
  expect(await readdir(cacheDir)).toHaveLength(1);
  expect(one.files['steps/start.js']).toContain(
    '/nested/app/runtime-modules/shared/button.js',
  );
  expect(one.files['steps/start.js']).toContain('/nested/app/media/logo.svg');
  expect(one.files['steps.css']).toMatch(/margin-top:\s*47px/u);
  expect(one.files['steps.css']).toContain('var(--color-brand');
  expect(one.required['#components/ui/button']).toEqual(['Button']);
  expect(one.required['react/jsx-runtime']).toContain('jsx');
  expect(await compiler.compatibility(one.required)).toEqual([]);
  expect(incompatibleRuntimeImports(one.required, { modules: {} })).toContain(
    '#components/ui/button',
  );
  expect(await new RuntimeModuleCompiler(options).compile(source)).toEqual(one);
});
it('reports unregistered imports and unknown host exports at compile time', async () => {
  const { options } = await fixture();
  const compiler = new RuntimeModuleCompiler(options);
  for (const [id, name] of [
    ['unregistered-module', 'Something'],
    ['#components/ui/button', 'Missing'],
  ]) {
    await expect(
      compiler.compile({
        entries: ['x.ts'],
        files: { 'x.ts': `export { ${name} } from "${id}";` },
      }),
    ).rejects.toThrow();
  }
});
it('tree-shakes bundled icons and imports their React from the host', async () => {
  const { options } = await fixture();
  const compiler = new RuntimeModuleCompiler(options);
  const result = await compiler.compile({
    entries: ['steps/start.ts'],
    files: {
      'steps/start.ts': 'export { Calendar as default } from "lucide-react";',
    },
  });
  expect(result.files['steps/start.js']!.length).toBeLessThan(12000);
  expect(result.required.react?.length).toBeGreaterThan(0);
});

it('authorizes every module request, prewarms current versions, and reports incompatible archives without compiling them', async () => {
  const { options } = await fixture();
  const { RuntimeModuleHost } = await import('../src/runtime-modules/index.js');
  const host = new RuntimeModuleHost(new RuntimeModuleCompiler(options));
  const loaded: string[] = [],
    failed: string[] = [];
  host.register('forms', {
    async authorize(version, request) {
      return request.headers.get('x-api-key') === 'fixture'
        ? version.hash === 'draft'
          ? 'draft'
          : 'published'
        : null;
    },
    async load(version) {
      loaded.push(version.hash);
      return {
        entries: ['entry.ts'],
        files: { 'entry.ts': 'export default 1' },
      };
    },
    async *versions() {
      yield {
        key: 'form',
        hash: 'old',
        current: false,
        required: { missing: ['default'] },
      };
      yield { key: 'form', hash: 'published', current: true, required: {} };
    },
    async incompatible(version) {
      failed.push(version.hash);
    },
  });
  await host.prepare();
  expect(loaded).toEqual(['published']);
  expect(failed).toEqual(['old']);
  const authorized = new Request('https://example.test/', {
    headers: { 'x-api-key': 'fixture' },
  });
  const version = { key: 'form', hash: 'published' };
  expect(
    (
      await host.serve(
        'forms',
        version,
        'entry.js',
        new Request(authorized.url),
      )
    ).status,
  ).toBe(404);
  expect(loaded).toEqual(['published']);
  const js = await host.serve('forms', version, 'entry.js', authorized);
  expect(js.headers.get('cache-control')).toContain('immutable');
  expect(js.headers.get('vary')).toContain('X-API-Key');
  expect(
    (
      await host.serve(
        'forms',
        { ...version, hash: 'draft' },
        'steps.css',
        authorized,
      )
    ).headers.get('cache-control'),
  ).toBe('no-store');
  expect(
    (await host.serve('forms', version, 'missing.js', authorized)).status,
  ).toBe(404);
});
