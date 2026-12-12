import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const appRoot = path.resolve(
  fileURLToPath(new URL('.', import.meta.url)),
  '../..',
);
const script = path.join(appRoot, 'scripts/lint-ui.mjs');
const roots: string[] = [];

function app(files: Record<string, string>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'lint-ui-'));
  roots.push(root);
  writeFileSync(path.join(root, 'package.json'), '{"name":"lint-ui-app"}');
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  return root;
}
const run = (root: string) =>
  spawnSync(process.execPath, [script, '--root', root], { encoding: 'utf8' });

afterEach(() => {
  for (const root of roots.splice(0))
    rmSync(root, { recursive: true, force: true });
});

describe('pnpm lint runs the UI component check', () => {
  it('chains the check after oxlint and ships the script', () => {
    const manifest = JSON.parse(
      readFileSync(path.join(appRoot, 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string>; files: string[] };
    expect(manifest.scripts.lint).toBe(
      'oxlint --disable-nested-config --type-aware --deny-warnings && node scripts/lint-ui.mjs',
    );
    expect(manifest.files).toContain('scripts/lint-ui.mjs');
  });

  it('fails on a business page that breaks the frontend rules and names each finding', () => {
    const root = app({
      'client/pages/orders/index.tsx': `export default function Orders() {
        return <div className='bg-red-100'><button>Save</button><input required /></div>;
      }`,
      // The template's own pages are not scanned by lint.
      'client/pages/auth/login.tsx':
        'export default () => <button>Sign in</button>;',
    });
    const result = run(root);
    expect(result.status).toBe(1);
    expect(result.stdout).toContain('client/pages/orders/index.tsx:2');
    expect(result.stdout).toContain('(F1)');
    expect(result.stdout).toContain('(V1)');
    expect(result.stdout).not.toContain('client/pages/auth');
  });

  it('checks package clients with package-local primitives and exemptions', () => {
    const result = run(
      app({
        'packages/portal/client/pages/home/overview.tsx':
          'export default () => <button/>;',
        'packages/plugin/client/feature.tsx': `import { Input } from './components/ui/input.js';
        export default () => <Input type="date"/>;`,
        'packages/plugin/client/components/ui/input.tsx':
          'export const Input = () => <input/>;',
        'packages/plugin/client/pages/sample.test.tsx':
          'export default () => <button/>;',
      }),
    );
    expect(result.status).toBe(1);
    expect(result.stdout).toContain(
      'packages/portal/client/pages/home/overview.tsx',
    );
    expect(result.stdout).toContain('packages/plugin/client/feature.tsx');
    expect(result.stdout).toContain('DatePicker');
    expect(result.stdout).not.toContain('input.tsx');
    expect(result.stdout).not.toContain('sample.test.tsx');
  });

  it('warns when packages exist but no business pages were scanned', () => {
    const result = run(
      app({
        'packages/server/package.json': '{}',
        'packages/plugin/client/components/ui/input.tsx':
          'export const Input = () => <input/>;',
        'packages/plugin/client/index.ts': 'export {};',
        'packages/plugin/client/components/title.tsx':
          'export const Title = () => <h1/>;',
      }),
    );
    expect(result.stderr).toContain(
      'warning: packages exist but no business pages',
    );
    expect(result.status).toBe(0);
    expect(result.stdout).toBe('');
  });

  it('passes business pages built from template components, and an application without any yet', () => {
    expect(
      run(
        app({
          'client/pages/orders/index.tsx': `import { Button } from '#components/ui/button';
            export default () => <div className='bg-muted'><Button>Save</Button></div>;`,
        }),
      ).status,
    ).toBe(0);
    const empty = run(
      app({ 'client/pages/home/index.tsx': 'export default () => null;' }),
    );
    expect(empty.status).toBe(0);
    expect(empty.stdout).toContain('no business pages');
  });
});
