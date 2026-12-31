import { describe, expect, expectTypeOf, it } from 'vitest';

import {
  count,
  days,
  defineHook,
  empty,
  len,
  match,
  round,
  sum,
  type Rejection,
} from '../../shared/hooks.js';

interface Values {
  amount?: number | null;
  reason?: string | null;
}

describe('@nocobase/app-plugin-approvals/hooks', () => {
  it('helpers are null-safe and keep money exact', () => {
    expect(len(null)).toBe(0);
    expect(empty('')).toBe(true);
    expect(empty([])).toBe(true);
    expect(count([1, 2, 3], (x) => x > 1)).toBe(2);
    expect(sum(null, () => 1)).toBe(0);
    expect(sum([0.1, 0.2], (x) => x)).toBe(0.3);
    expect(round(2.345, 1)).toBe(2.3);
    expect(round(null)).toBe(0);
    expect(days('2026-12-01', null)).toBeNull();
    expect(days('2026-12-01', '2026-12-03')).toBe(2);
    expect(match('A-1', '^A-')).toBe(true);
    expect(match(null, '^A-')).toBe(false);
  });

  it('types an event by its values and moment', () => {
    const event = defineHook<Values, 'node.fin.beforeAct'>({
      id: 'check-amount',
      title: 'Check amount',
      description: 'Check a field',
      kind: 'validate',
      run(ctx) {
        if ((ctx.values.amount ?? 0) < 0)
          return ctx.reject({ field: 'amount', message: ctx.t('amount') });
      },
    });
    expect(event.id).toBe('check-amount');
    expectTypeOf(event.run).toEqualTypeOf<
      import('../../shared/hooks.js').BeforeHook<
        Values,
        import('../../shared/hooks.js').ActContext<Values>
      >
    >();
    expectTypeOf<Rejection>().not.toBeAny();
  });
});

it('D24: the ./hooks build has no imports outside its exported entry', async () => {
  const { readFile } = await import('node:fs/promises');
  const { fileURLToPath } = await import('node:url');
  const { build } = await import('esbuild');
  const manifestUrl = new URL('../../package.json', import.meta.url);
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));
  const entry = fileURLToPath(
    new URL(manifest.exports['./hooks'].import, manifestUrl),
  );
  expect(manifest.publishConfig.exports['./hooks']).toEqual({
    import: './dist/shared/hooks.js',
    types: './dist/shared/hooks.d.ts',
  });
  const output = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    metafile: true,
    platform: 'browser',
    format: 'esm',
  });
  expect(Object.values(output.metafile.inputs)).toEqual([
    expect.objectContaining({ imports: [] }),
  ]);
  expect(Object.values(output.metafile.outputs)[0]?.imports).toEqual([]);
});
