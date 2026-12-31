// The compiler, type checker and sandbox of an approval's server-side code (hooks.md sections 9.3 and 11.1).
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';

import manifest from '../../package.json' with { type: 'json' };
import {
  approvalEnv,
  CodeCompileError,
  compileCode,
  typecheckCode,
  type CodeSource,
} from '../../server/code/compile.js';
import {
  evaluateInSandbox,
  executeHook,
  SandboxError,
  type HookExecutionBudget,
} from '../../server/code/sandbox.js';

const source = (files: Record<string, string>): CodeSource => ({
  files: new Map(Object.entries(files)),
  entry: 'entry.ts',
  library: '@nocobase/app-plugin-approvals/hooks',
  imports: (path) => /^lib\/[^/]+\.ts$/.test(path),
  importsLabel: 'lib/*.ts',
});

const MAIN = `import hooks from '#entry';
export const keys = () => Object.keys(hooks);`;

const NOW = '2026-11-30T08:00:00.000Z';

describe('compileCode', () => {
  it('bundles the entry with the library and lib/*.ts into one script the sandbox runs', async () => {
    const script = await compileCode(
      source({
        'entry.ts': `import { node } from './lib/keys';
export default { [\`node.\${node}.afterEnter\`]: () => {} };`,
        'lib/keys.ts': `import { len } from '@nocobase/app-plugin-approvals/hooks';
export const node = 'fin'.slice(0, len('fin'));`,
      }),
      MAIN,
      '__hooks',
    );
    expect(await evaluateInSandbox(script, '__hooks', 'keys', [], NOW)).toEqual(
      ['node.fin.afterEnter'],
    );
  });

  it('refuses any other import, with its file and line', async () => {
    const failure = await compileCode(
      source({
        'entry.ts': `import { readFileSync } from 'node:fs';
export default { readFileSync };`,
      }),
      MAIN,
      '__hooks',
    ).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(CodeCompileError);
    expect((failure as CodeCompileError).diagnostics).toEqual([
      expect.objectContaining({
        file: 'entry.ts',
        line: 1,
        message: expect.stringContaining('may only import'),
      }),
    ]);
  });

  it('D24: applies the allowlist to type-only imports', async () => {
    await expect(
      compileCode(
        source({
          'entry.ts': "import type { JSX } from 'react';\nexport default {};",
        }),
        MAIN,
        '__hooks',
      ),
    ).rejects.toMatchObject({
      diagnostics: [expect.objectContaining({ file: 'entry.ts', line: 1 })],
    });
  });
});

describe('typecheckCode', () => {
  const env = approvalEnv({
    model: {
      type: 'object',
      properties: {
        amount: { type: ['number', 'null'] },
        reason: { type: 'string' },
      },
    },
    nodeKeys: ['lead', 'fin'],
  });

  it('generates Values from the fields and NodeKey from flow.json', () => {
    expect(env).toContain('readonly "amount"?: number | null;');
    expect(env).toContain('export type NodeKey = "fin" | "lead";');
  });

  it('checks hooks after deployment pruning removes the published declaration', async ({
    onTestFinished,
  }) => {
    expect(manifest.files).toContain('shared');
    const root = await mkdtemp(join(tmpdir(), 'approval-hooks-'));
    onTestFinished(() => rm(root, { recursive: true, force: true }));
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({ exports: manifest.publishConfig.exports }),
    );
    await mkdir(join(root, 'shared'));
    await copyFile(
      new URL('../../shared/hooks.ts', import.meta.url),
      join(root, 'shared/hooks.ts'),
    );
    const library = `${root}/hooks`;
    const entry = `import { defineHook } from ${JSON.stringify(library)};
import type { Values } from './approval-env';
export default defineHook<Values, 'beforeStart'>({
  id: 'amount', title: 'Amount', description: 'Check amount', kind: 'validate',
  run(ctx) { if (Number(ctx.values.amount) < 0) return ctx.reject({ message: 'Negative' }); }
});`;
    const check = (code: string) =>
      typecheckCode({ ...source({ 'entry.ts': code }), library }, env);
    expect(await check(entry)).toEqual([]);
    expect(
      await check(entry.replace('ctx.values.amount', 'ctx.values.missing')),
    ).toEqual([
      expect.objectContaining({
        file: 'entry.ts',
        message: expect.stringContaining("Property 'missing' does not exist"),
      }),
    ]);
  });

  it('passes correct code and reports an unknown node with its file and line', async () => {
    const ok = `import type { ApprovalHooks } from '@nocobase/app-plugin-approvals/hooks';
import type { NodeKey, Values } from './approval-env';
export default {
  'node.fin.beforeAct': { id: 'test', title: 'Test', description: 'Test', kind: 'validate', __approvalEvent: true, run: (ctx) => (ctx.values.amount ?? 0) > 1 ? ctx.reject({ message: 'no' }) : undefined },
} satisfies ApprovalHooks<Values, NodeKey>;`;
    expect(await typecheckCode(source({ 'entry.ts': ok }), env)).toEqual([]);
    const problems = await typecheckCode(
      source({
        'entry.ts': ok.replace('node.fin.beforeAct', 'node.finance.beforeAct'),
        'lib/sum.ts': `export const total: number = 'x';`,
      }),
      env,
    );
    expect(problems[0]).toMatchObject({
      file: 'entry.ts',
      line: 4,
      message: expect.stringMatching(
        /node\.finance\.beforeAct.*does not exist/,
      ),
    });
    // A lib file the entry does not import is not checked.
    expect(problems.every((problem) => problem.file === 'entry.ts')).toBe(true);
  });

  it('checks the lib files the entry imports', async () => {
    const problems = await typecheckCode(
      source({
        'entry.ts': `import { total } from './lib/sum';
export default { total };`,
        'lib/sum.ts': `export const total: number = 'x';`,
      }),
      env,
    );
    expect(problems).toEqual([
      expect.objectContaining({ file: 'lib/sum.ts', line: 1 }),
    ]);
  });
});

describe('evaluateInSandbox', () => {
  const script = (body: string) => `var __code = { run: ${body} };`;

  it('sees the given time and refuses Math.random', async () => {
    expect(
      await evaluateInSandbox(
        script('() => new Date().toISOString()'),
        '__code',
        'run',
        [],
        NOW,
      ),
    ).toBe(NOW);
    await expect(
      evaluateInSandbox(
        script('() => Math.random()'),
        '__code',
        'run',
        [],
        NOW,
      ),
    ).rejects.toMatchObject({ kind: 'error' });
  });

  it('stops code that runs too long or uses too much memory', async () => {
    await expect(
      evaluateInSandbox(
        script('() => { for (;;) {} }'),
        '__code',
        'run',
        [],
        NOW,
      ),
    ).rejects.toMatchObject({ kind: 'timeout' });
    const memory = await evaluateInSandbox(
      script(
        "() => { let s = 'x'; for (let i = 0; i < 40; i++) s = s + s; return s.length; }",
      ),
      '__code',
      'run',
      [],
      NOW,
    ).catch((error: unknown) => error);
    expect(memory).toBeInstanceOf(SandboxError);
    expect((memory as SandboxError).kind).toMatch(/memory|timeout/);
  });
});

describe('executeHook', () => {
  const hookScript = (body: string) =>
    `var __hook = { run: async (input, host) => { ${body} } };`;

  it('validates enqueue data separately from optional delivery settings', async () => {
    const script = hookScript(`
      const child = { id: '1' };
      const cycle = { child: {} };
      cycle.child.parent = cycle;
      const enqueue = (data, options = {}) => host('enqueue', 'notify', data, options);
      return [
        await enqueue(cycle),
        await enqueue({ a: child, b: child }, { optional: undefined }),
        await enqueue(child, { optional: true }),
        await enqueue({ missing: undefined }),
        await enqueue(child, { extra: undefined }),
        await enqueue(child, { optional: 0 }),
        await enqueue(child, []),
        await enqueue(child, null),
      ];
    `);
    expect(
      await executeHook(script, '__hook', {}, async (_name, args) => args),
    ).toEqual([
      [],
      ['notify', { a: { id: '1' }, b: { id: '1' } }, {}],
      ['notify', { id: '1' }, { optional: true }],
      [],
      [],
      [],
      [],
      [],
    ]);
  });

  async function trackUnhandledRejections<T>(
    work: () => Promise<T>,
  ): Promise<{ result: T; unhandled: unknown[] }> {
    const unhandled: unknown[] = [];
    const listener = (reason: unknown) => {
      unhandled.push(reason);
    };
    process.on('unhandledRejection', listener);
    try {
      const result = await work();
      await new Promise((resolve) => setTimeout(resolve, 30));
      return { result, unhandled };
    } finally {
      process.off('unhandledRejection', listener);
    }
  }

  it('waits for an in-flight capability to settle before rejecting on timeout, without unhandled rejections', async () => {
    for (const outcome of ['resolve', 'reject'] as const) {
      const order: string[] = [];
      const { unhandled } = await trackUnhandledRejections(async () => {
        vi.useFakeTimers({
          toFake: ['setTimeout', 'clearTimeout', 'performance'],
        });
        try {
          let markStarted!: () => void;
          const started = new Promise<void>((resolve) => {
            markStarted = resolve;
          });
          let finishCapability!: () => void;
          const release = new Promise<void>((resolve) => {
            finishCapability = resolve;
          });

          const execution = executeHook(
            hookScript("return await host('slow', input);"),
            '__hook',
            { outcome },
            async (_name, _args, signal) => {
              order.push('capability:start');
              signal.addEventListener('abort', () =>
                order.push('signal:abort'),
              );
              markStarted();
              await release;
              order.push('capability:end');
              if (outcome === 'reject') throw new Error('late failure');
              return { ok: true };
            },
            { timeoutMs: 35, settleTimeoutMs: 500 },
          ).catch((err: unknown) => {
            order.push('executeHook:reject');
            return err;
          });

          await started;
          await vi.advanceTimersByTimeAsync(35);
          expect(order).toEqual(['capability:start', 'signal:abort']);

          finishCapability();
          const error = await execution;
          expect(error).toBeInstanceOf(SandboxError);
          expect((error as SandboxError).kind).toBe('timeout');
          expect((error as SandboxError).message).toContain(
            'Wall time timeout after 35.0 ms',
          );
        } finally {
          vi.useRealTimers();
        }
      });
      expect(order).toEqual([
        'capability:start',
        'signal:abort',
        'capability:end',
        'executeHook:reject',
      ]);
      expect(unhandled).toEqual([]);
    }
  });

  it('caps the settle wait for a stuck capability and ignores late rejection after disposal', async () => {
    let rejectLate: ((error: Error) => void) | undefined;
    const { unhandled } = await trackUnhandledRejections(async () => {
      vi.useFakeTimers({
        toFake: ['setTimeout', 'clearTimeout', 'performance'],
      });
      try {
        let markStarted!: () => void;
        const started = new Promise<void>((resolve) => {
          markStarted = resolve;
        });

        const execution = executeHook(
          hookScript("return await host('stuck');"),
          '__hook',
          {},
          () =>
            new Promise((_resolve, reject) => {
              rejectLate = reject;
              markStarted();
            }),
          { timeoutMs: 30, settleTimeoutMs: 60 },
        ).catch((err: unknown) => err);

        await started;
        await vi.advanceTimersByTimeAsync(30);
        await vi.advanceTimersByTimeAsync(60);

        const error = await execution;
        expect(error).toBeInstanceOf(SandboxError);
        expect((error as SandboxError).kind).toBe('timeout');
        expect(rejectLate).toBeDefined();
        rejectLate!(new Error('settled after VM disposal'));
      } finally {
        vi.useRealTimers();
      }
    });
    expect(unhandled).toEqual([]);
  });

  it('reuses the cached async WASM module while isolating sequential and concurrent invocations', async () => {
    const script = hookScript(`
      const seenBefore = globalThis.__leaked ?? null;
      globalThis.__leaked = input.id;
      const echoed = await host('echo', input.id);
      return { seenBefore, after: globalThis.__leaked, echoed };
    `);
    const sequential = [];
    for (const id of ['first', 'second']) {
      sequential.push(
        await executeHook(script, '__hook', { id }, async (_name, args) => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          return args[0];
        }),
      );
    }
    expect(sequential).toEqual([
      { seenBefore: null, after: 'first', echoed: 'first' },
      { seenBefore: null, after: 'second', echoed: 'second' },
    ]);

    const concurrent = await Promise.all(
      ['a', 'b', 'c', 'd'].map((id, index) =>
        executeHook(script, '__hook', { id }, async (_name, args) => {
          await new Promise((resolve) => setTimeout(resolve, (4 - index) * 15));
          return args[0];
        }),
      ),
    );
    expect(concurrent).toEqual([
      { seenBefore: null, after: 'a', echoed: 'a' },
      { seenBefore: null, after: 'b', echoed: 'b' },
      { seenBefore: null, after: 'c', echoed: 'c' },
      { seenBefore: null, after: 'd', echoed: 'd' },
    ]);
  });

  it('enforces a shared operation budget across sequential hook invocations', async () => {
    const budget: HookExecutionBudget = { remainingMs: 140 };
    const script = hookScript("return await host('delay', input.ms);");
    const invoke = (ms: number) =>
      executeHook(
        script,
        '__hook',
        { ms },
        async (_name, args) => {
          vi.advanceTimersByTime(Number(args[0]));
          return 'ok';
        },
        { budget },
      );

    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'performance'],
    });
    try {
      await expect(invoke(55)).resolves.toBe('ok');
      expect(budget.remainingMs).toBe(85);
      await expect(invoke(55)).resolves.toBe('ok');
      expect(budget.remainingMs).toBe(30);
      await expect(invoke(60)).rejects.toMatchObject({ kind: 'timeout' });
      expect(budget.remainingMs).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
