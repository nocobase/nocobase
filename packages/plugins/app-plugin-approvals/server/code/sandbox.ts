/**
 * Reads hook outlines and executes locked hook code in QuickJS WASM (hooks.md sections 9.2 and 11).
 * Each evaluation owns its runtime and context. Hook data and host capability results cross the sandbox as JSON.
 */
import type {
  QuickJSAsyncWASMModule,
  QuickJSWASMModule,
} from 'quickjs-emscripten-core';

export interface SandboxLimits {
  readonly timeoutMs: number;
  readonly memoryBytes: number;
  readonly stackBytes: number;
}

/** Fixed sandbox resource limits for all approval hooks. */
export const SANDBOX_LIMITS: SandboxLimits = {
  timeoutMs: 50,
  memoryBytes: 16 * 1024 * 1024,
  stackBytes: 512 * 1024,
};

/** D24: total wall-clock budget shared across all hooks in one approval operation. */
export const HOOK_OPERATION_BUDGET_MS = 3000;
/** Per-hook pure JS CPU limit. */
export const HOOK_CPU_LIMIT_MS = 200;
/** Short cap to let an in-flight host capability settle before rolling back the transaction. */
export const HOOK_SETTLE_TIMEOUT_MS = 1000;

export interface HookExecutionBudget {
  remainingMs: number;
  calls?: number;
}

export interface ExecuteHookOptions {
  readonly budget?: HookExecutionBudget;
  readonly timeoutMs?: number;
  readonly cpuLimitMs?: number;
  readonly settleTimeoutMs?: number;
}

function threadCpuMs(): number {
  const { user, system } = process.threadCpuUsage();
  return (user + system) / 1000;
}

export type SandboxFailureKind = 'error' | 'timeout' | 'memory';

export class SandboxError extends Error {
  public constructor(
    public readonly kind: SandboxFailureKind,
    message: string,
  ) {
    super(message);
  }
}

// The WASM modules are loaded once per process; each evaluation still creates and disposes its own runtime/context.
let modulePromise: Promise<QuickJSWASMModule> | undefined;
const quickjs = (): Promise<QuickJSWASMModule> =>
  (modulePromise ??= import('quickjs-emscripten-core')
    .then((m) =>
      m.newQuickJSWASMModuleFromVariant(
        import('@jitl/quickjs-wasmfile-release-sync'),
      ),
    )
    .catch((error) => {
      modulePromise = undefined;
      throw error;
    }));

let asyncModulePromise: Promise<QuickJSAsyncWASMModule> | undefined;
const asyncQuickjs = (): Promise<QuickJSAsyncWASMModule> =>
  (asyncModulePromise ??= import('quickjs-emscripten-core')
    .then((m) =>
      m.newQuickJSAsyncWASMModuleFromVariant(
        import('@jitl/quickjs-wasmfile-release-asyncify'),
      ),
    )
    .catch((error) => {
      asyncModulePromise = undefined;
      throw error;
    }));

export async function waitForPending(
  pending: Promise<unknown>,
  limitMs: number,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      pending.catch(() => undefined),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, Math.max(0, limitMs));
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

const PRELUDE = `(() => {
  const fixed = Date.parse(JSON.parse(__input).now);
  const D = Date;
  function FixedDate(...a) { return a.length ? new D(...a) : new D(fixed); }
  FixedDate.prototype = D.prototype; FixedDate.UTC = D.UTC; FixedDate.parse = D.parse; FixedDate.now = () => fixed;
  globalThis.Date = FixedDate;
  Math.random = () => { throw new Error('Math.random is not available in approval code'); };
})();`;
const call = (globalName: string): string =>
  `;(() => { const i = JSON.parse(__input); return JSON.stringify(globalThis[${JSON.stringify(globalName)}][i.fn](...i.args)); })()`;

function describe(dumped: unknown): string {
  if (dumped && typeof dumped === 'object') {
    const { name, message } = dumped as { name?: unknown; message?: unknown };
    if (typeof message === 'string')
      return typeof name === 'string' ? `${name}: ${message}` : message;
  }
  return typeof dumped === 'string' ? dumped : JSON.stringify(dumped);
}

/** Calls `fn(...args)` of `script`, which defines `globalThis[globalName]`, at the time `now`. */
export async function evaluateInSandbox(
  script: string,
  globalName: string,
  fn: string,
  args: readonly unknown[],
  now: string,
  limits: SandboxLimits = SANDBOX_LIMITS,
): Promise<unknown> {
  const QuickJS = await quickjs();
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(limits.memoryBytes);
  runtime.setMaxStackSize(limits.stackBytes);
  const vm = runtime.newContext();
  let deadline = Infinity;
  const timedOut = () => threadCpuMs() >= deadline;
  runtime.setInterruptHandler(timedOut);
  try {
    const input = vm.newString(JSON.stringify({ fn, args, now }));
    vm.setProp(vm.global, '__input', input);
    input.dispose();
    deadline = threadCpuMs() + limits.timeoutMs;
    const result = vm.evalCode(
      PRELUDE + script + call(globalName),
      'approval.js',
    );
    if (result.error) {
      const message = describe(vm.dump(result.error));
      result.error.dispose();
      if (timedOut())
        throw new SandboxError(
          'timeout',
          `Load CPU timeout after ${(threadCpuMs() - deadline + limits.timeoutMs).toFixed(1)} ms (limit ${limits.timeoutMs} ms).`,
        );
      if (/out of memory/i.test(message))
        throw new SandboxError(
          'memory',
          'The code used more memory than allowed.',
        );
      throw new SandboxError('error', message);
    }
    const out = vm.getString(result.value);
    result.value.dispose();
    return JSON.parse(out) as unknown;
  } catch (error) {
    if (error instanceof SandboxError) throw error;
    // QuickJS throws on the host side when an allocation runs out of memory.
    if (error instanceof Error && /memory/i.test(error.message))
      throw new SandboxError(
        'memory',
        'The code used more memory than allowed.',
      );
    throw error;
  } finally {
    vm.dispose();
    runtime.dispose();
  }
}

export type SandboxCapability = (
  name: string,
  args: unknown[],
  signal: AbortSignal,
) => unknown;

/** D24: cached async WASM module, with a fresh runtime and context per invocation. */
export async function executeHook(
  script: string,
  globalName: string,
  argument: unknown,
  capability: SandboxCapability,
  options: ExecuteHookOptions = {},
): Promise<unknown> {
  const limitMs =
    options.budget !== undefined
      ? options.budget.remainingMs
      : (options.timeoutMs ?? HOOK_OPERATION_BUDGET_MS);
  if (limitMs <= 0)
    throw new SandboxError(
      'timeout',
      'The hook execution budget is exhausted.',
    );

  const module = await asyncQuickjs();
  const runtime = module.newRuntime();
  runtime.setMemoryLimit(32 * 1024 * 1024);
  runtime.setMaxStackSize(512 * 1024);
  const startedAt = performance.now();
  const deadline = startedAt + limitMs;
  const cpuLimit = options.cpuLimitMs ?? HOOK_CPU_LIMIT_MS;
  let cpu = cpuLimit;
  const timeout = () => {
    const wall = performance.now() - startedAt;
    const detail =
      cpu <= 0
        ? `CPU timeout after ${(cpuLimit - cpu).toFixed(1)} ms (limit ${cpuLimit} ms)`
        : `Wall time timeout after ${wall.toFixed(1)} ms (limit ${limitMs} ms)`;
    return new SandboxError('timeout', detail + '.');
  };
  const settleTimeoutMs = options.settleTimeoutMs ?? HOOK_SETTLE_TIMEOUT_MS;
  let started = threadCpuMs();
  let calls = 0;
  const timedOut = () => performance.now() >= deadline;
  runtime.setInterruptHandler(
    () => timedOut() || threadCpuMs() - started >= cpu,
  );
  const vm = runtime.newContext();
  const controller = new AbortController();
  const TIMED_OUT = Symbol('timeout');
  let timer: ReturnType<typeof setTimeout> | undefined;
  const budget = new Promise<typeof TIMED_OUT>((resolve) => {
    timer = setTimeout(
      () => {
        controller.abort();
        resolve(TIMED_OUT);
      },
      Math.max(0, limitMs),
    );
  });
  const deferreds = new Set<ReturnType<typeof vm.newPromise>>();
  let pending: Promise<void> | undefined;
  let completed = false;
  let disposed = false;
  let failure: { error: unknown } | undefined;
  try {
    const input = vm.newString(JSON.stringify(argument));
    vm.setProp(vm.global, '__input', input);
    input.dispose();
    const host = vm.newFunction('__host', (name, data) => {
      const method = vm.getString(name);
      calls += 1;
      const total = options.budget
        ? (options.budget.calls = (options.budget.calls ?? 0) + 1)
        : calls;
      if (total > 50) {
        failure ??= {
          error: new SandboxError(
            'error',
            'The hook made more than 50 capability calls.',
          ),
        };
        throw failure.error;
      }
      if (timedOut()) throw timeout();
      const args = JSON.parse(vm.getString(data)) as unknown[];
      const deferred = vm.newPromise();
      deferreds.add(deferred);
      pending = (pending ?? Promise.resolve())
        .then(async () => {
          if (failure || controller.signal.aborted || disposed) return;
          try {
            if (timedOut()) throw timeout();
            const result = await capability(method, args, controller.signal);
            if (controller.signal.aborted || disposed) return;
            if (timedOut()) throw timeout();
            const value = vm.newString(
              JSON.stringify(result ?? null, (_key, value: unknown) =>
                typeof value === 'bigint' ? value.toString() : value,
              ),
            );
            try {
              deferred.resolve(value);
            } finally {
              value.dispose();
            }
          } catch (error) {
            failure ??= { error };
          }
        })
        .finally(() => {
          if (!disposed && deferreds.delete(deferred)) deferred.dispose();
        });
      return deferred.handle.dup();
    });
    vm.setProp(vm.global, '__host', host);
    host.dispose();

    const errorOf = (message: string): SandboxError => {
      if (timedOut() || cpu <= 0) return timeout();
      if (/out of memory/i.test(message))
        return new SandboxError(
          'memory',
          'The hook exceeded its memory limit.',
        );
      return new SandboxError('error', message);
    };
    const evaluate = <T>(work: () => T): T => {
      started = threadCpuMs();
      try {
        return work();
      } finally {
        cpu -= threadCpuMs() - started;
      }
    };
    const result = evaluate(() =>
      vm.evalCode(
        `globalThis.__bootstrap = (() => {
        const parse = JSON.parse, stringify = JSON.stringify;
        const input = parse(__input), host = __host;
        delete globalThis.__input; delete globalThis.__host;
        const date = Date.prototype.constructor;
        const unavailable = () => { throw new Error('Use ctx.now for the current time'); };
        const deterministic = new Proxy(date, {
          apply: unavailable,
          construct(target, args) {
            if (!args.length) return unavailable();
            return Reflect.construct(target, args);
          },
          get(target, key, receiver) {
            return key === 'now' ? unavailable : Reflect.get(target, key, receiver);
          },
        });
        Object.defineProperty(date.prototype, 'constructor', { value: deterministic });
        globalThis.Date = deterministic;
        Math.random = unavailable;
        // Validate before JSON can silently drop or coerce a value. Route errors
        // through the host so a catch in the hook cannot suppress the failure.
        const valid = (value, path) => {
          if (value === null || typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)) return true;
          if (typeof value !== 'object' || path.has(value)) return false;
          const proto = Object.getPrototypeOf(value);
          if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) return false;
          const keys = Object.keys(value);
          path.add(value);
          const ok = (!Array.isArray(value) || keys.length === value.length) &&
            Reflect.ownKeys(value).length === keys.length + Number(Array.isArray(value)) &&
            keys.every(key => valid(Object.getOwnPropertyDescriptor(value,key).value, path));
          path.delete(value);
          return ok;
        };
        const validOptions = options => {
          if (!options || typeof options !== 'object') return false;
          const proto = Object.getPrototypeOf(options);
          if (proto !== Object.prototype && proto !== null) return false;
          return Reflect.ownKeys(options).every(key => {
            if (key !== 'optional') return false;
            const field = Object.getOwnPropertyDescriptor(options, key);
            return field.enumerable && 'value' in field && (field.value === undefined || typeof field.value === 'boolean');
          });
        };
        return async (run) => stringify(await run(input, async (name, ...args) => {
          if(name !== 'enqueue') return parse(await host(name,stringify(args)));
          let data;
          try {
            if (typeof args[0] === 'string' && valid(args[1], new Set()) && validOptions(args[2])) data = stringify(args);
          } catch {}
          return parse(await host(name,data ?? '[]'));
        }));
      })();\n` +
          script +
          `\n;__bootstrap(globalThis[${JSON.stringify(globalName)}].run)`,
        'approval-hook.js',
      ),
    );
    if (result.error) {
      const message = describe(vm.dump(result.error));
      result.error.dispose();
      throw errorOf(message);
    }
    try {
      for (;;) {
        if (timedOut() || cpu <= 0) throw timeout();
        if (pending) {
          const active = pending;
          const outcome = await Promise.race([active, budget]);
          if (outcome === TIMED_OUT) throw timeout();
          if (pending === active) pending = undefined;
        }
        if (failure) throw failure.error;
        if (timedOut()) throw timeout();
        const jobs = evaluate(() => runtime.executePendingJobs());
        if (jobs.error) {
          const message = describe(vm.dump(jobs.error));
          jobs.error.dispose();
          throw errorOf(message);
        }
        if (pending) continue;
        const state = vm.getPromiseState(result.value);
        if (state.type === 'pending')
          throw new SandboxError(
            'error',
            'The hook returned an unresolved promise with no pending work.',
          );
        if (state.type === 'rejected') {
          const message = describe(vm.dump(state.error));
          state.error.dispose();
          throw errorOf(message);
        }
        try {
          if (timedOut() || cpu <= 0) throw timeout();
          const data = JSON.parse(vm.getString(state.value)) as unknown;
          completed = true;
          return data;
        } finally {
          if (!state.notAPromise) state.value.dispose();
        }
      }
    } finally {
      result.value.dispose();
    }
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    if (!completed) controller.abort();
    if (options.budget) {
      options.budget.remainingMs = Math.max(
        0,
        options.budget.remainingMs - (performance.now() - startedAt),
      );
    }
    if (pending) await waitForPending(pending, settleTimeoutMs);
    disposed = true;
    for (const deferred of deferreds) deferred.dispose();
    deferreds.clear();
    vm.dispose();
    runtime.dispose();
  }
}
