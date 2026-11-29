import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  collectSharedModules,
  createRuntimeModulesOutput,
  inlineTheme,
  registrySource,
  shimFileName,
  shimSource,
} from '../vite/runtime-modules.ts';

let root: string;

async function write(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(path.join(root, file)), { recursive: true });
  await writeFile(path.join(root, file), content);
}

beforeAll(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'runtime-modules-'));
  await write(
    'package.json',
    JSON.stringify({ name: 'fixture-app', type: 'module' }),
  );
  // A shared package: what it exports when loaded decides, not its declarations.
  await write(
    'node_modules/cn/package.json',
    JSON.stringify({
      name: 'cn',
      type: 'module',
      exports: { '.': { types: './index.d.ts', default: './index.js' } },
    }),
  );
  await write(
    'node_modules/cn/index.js',
    'export const cn = () => ""; export const twMerge = () => "";',
  );
  await write(
    'node_modules/cn/index.d.ts',
    'export declare const cn: () => string; export declare const declaredOnly: number;',
  );
  await write(
    'client/components/ui/button.tsx',
    [
      "import { cn } from 'cn';",
      'export type ButtonProps = { label: string };',
      'interface Hidden { a: 1 }',
      'const buttonVariants = (x?: Hidden) => cn();',
      'function Button(props: ButtonProps) { return <button>{props.label}</button>; }',
      'export { Button, buttonVariants };',
      'export type { Hidden };',
    ].join('\n'),
  );
  await write(
    'client/components/ui/badge.tsx',
    "export * from './button';\nexport const Badge = () => null;",
  );
  await write(
    'client/plugin-ui.ts',
    'export const ApprovalField = () => null;\nexport type FieldProps = {};',
  );
  await write(
    'node_modules/tw-animate-css/package.json',
    JSON.stringify({
      name: 'tw-animate-css',
      exports: { '.': { style: './dist/tw-animate.css' } },
    }),
  );
  await write(
    'node_modules/tw-animate-css/dist/tw-animate.css',
    '@keyframes enter { from { opacity: 0 } }',
  );
  await write(
    'client/styles.css',
    [
      "@import 'tailwindcss';",
      '@config "../tailwind.config.mjs";',
      "@import 'tw-animate-css';",
      "@import './theme/default.css';",
      '@source "./components/ui";',
      '@custom-variant dark (&:is(.dark *));',
    ].join('\n'),
  );
  await write('client/theme/default.css', ':root { --primary: red; }');
  await write('ui-registry/progress.json', '{"name":"progress"}');
});

afterAll(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('runtime modules output', () => {
  it('shares the installed packages, the installed components and what plugins contribute', async () => {
    const modules = await collectSharedModules({
      appRoot: root,
      componentsDir: path.join(root, 'client/components/ui'),
      contributions: {
        '@nocobase/approval-ui': {
          import: path.join(root, 'client/plugin-ui.ts'),
        },
      },
    });
    expect(modules.map((module) => [module.id, module.kind])).toEqual([
      ['cn', 'package'],
      ['#components/ui/badge', 'component'],
      ['#components/ui/button', 'component'],
      ['@nocobase/approval-ui', 'plugin'],
    ]);
    await expect(
      collectSharedModules({
        appRoot: root,
        componentsDir: path.join(root, 'client/components/ui'),
        contributions: { cn: { import: 'cn' } },
      }),
    ).rejects.toThrow('cannot replace a module the application shares');
  });

  it('writes shims exporting what each module exports, the declarations, the theme and the registry snapshot', async () => {
    const modules = await collectSharedModules({
      appRoot: root,
      componentsDir: path.join(root, 'client/components/ui'),
      contributions: {
        '@nocobase/approval-ui': {
          import: path.join(root, 'client/plugin-ui.ts'),
        },
      },
    });
    const { manifest, files } = await createRuntimeModulesOutput({
      appRoot: root,
      modules,
      styles: path.join(root, 'client/styles.css'),
      registryDir: path.join(root, 'ui-registry'),
    });
    expect(manifest.modules).toEqual({
      cn: { shim: `shared/${shimFileName('cn')}`, exports: ['cn', 'twMerge'] },
      '#components/ui/badge': {
        shim: `shared/${shimFileName('#components/ui/badge')}`,
        exports: ['Badge', 'Button', 'buttonVariants'],
      },
      '#components/ui/button': {
        shim: `shared/${shimFileName('#components/ui/button')}`,
        exports: ['Button', 'buttonVariants'],
      },
      '@nocobase/approval-ui': {
        shim: `shared/${shimFileName('@nocobase/approval-ui')}`,
        exports: ['ApprovalField'],
      },
    });
    expect(manifest).toMatchObject({
      theme: 'theme.css',
      registry: 'registry',
      types: 'types/index.d.ts',
    });
    expect(files.get(manifest.modules['#components/ui/button']!.shim)).toBe(
      shimSource('#components/ui/button', ['Button', 'buttonVariants']),
    );
    const types = files.get('types/index.d.ts')!;
    expect(types).toContain('declare module "#components/ui/button" {');
    expect(types).toContain('function Button(props: ButtonProps)');
    expect(types).not.toMatch(/^\s*export declare/m);
    expect(types).toContain(
      `declare module "@nocobase/approval-ui" {\n  export * from ${JSON.stringify(path.join(root, 'client/plugin-ui.ts'))};`,
    );
    expect(types).not.toContain('declare module "cn"');
    expect(files.get('registry/progress.json')).toBe('{"name":"progress"}');
    expect(JSON.parse(files.get('manifest.json')!)).toEqual(manifest);
  });

  it('inlines the theme except tailwindcss, dropping directives that point into the source tree', async () => {
    const theme = await inlineTheme(path.join(root, 'client/styles.css'), root);
    expect(theme).toContain("@import 'tailwindcss';");
    expect(theme).toContain('@keyframes enter');
    expect(theme).toContain('--primary: red');
    expect(theme).toContain('@custom-variant dark');
    expect(theme).not.toContain('@config');
    expect(theme).not.toContain('@source');
  });

  it('keeps a shim and the registry free of anything but the shared instance', () => {
    expect(shimFileName('#components/ui/button')).toMatch(
      /^components_ui_button-[0-9a-f]{8}\.js$/,
    );
    expect(shimFileName('a/b')).not.toBe(shimFileName('a-b'));
    const shim = shimSource('react', ['useState']);
    expect(shim).toContain('await globalThis.__NB_SHARED__.load("react")');
    expect(shim).toContain('export const useState = pick("useState");');
    const registry = registrySource([
      { id: 'react', import: 'react', kind: 'package' },
    ]);
    expect(registry).toContain('"react": () => import("react")');
    expect(registry).toContain('globalThis.__NB_SHARED__ = Object.freeze(');
  });
});
