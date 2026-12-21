import {
  HOOK_OPERATION_BUDGET_MS,
  HOOK_SETTLE_TIMEOUT_MS,
  waitForPending,
} from './sandbox.js';
import type { DatabaseConnection } from '@nocobase/db';
import type { ServiceResolver } from '@nocobase/service-provider';
import { z } from 'zod';

import type { ApprovalFunctionView } from '../../shared/management-views.js';

export type { ApprovalFunctionView } from '../../shared/management-views.js';

import type { BaseContext } from '../../shared/hooks.js';

export type AsyncApprovalFunctionContext = Pick<
  ApprovalFunctionContext,
  'actor' | 'container' | 'signal' | 'idempotencyKey'
> & { readonly delivery: 'async' };
type Delivery = 'sync' | 'async' | 'both';
type Context<D extends Delivery> = D extends 'sync'
  ? ApprovalFunctionContext
  : D extends 'async'
    ? AsyncApprovalFunctionContext
    : ApprovalFunctionContext | AsyncApprovalFunctionContext;

export interface ApprovalFunctionContext {
  readonly delivery: 'sync';
  readonly db: DatabaseConnection;
  readonly transaction: DatabaseConnection;
  readonly container: ServiceResolver;
  readonly actor: BaseContext<object>['actor'];
  readonly idempotencyKey: string;
  readonly signal: AbortSignal;
  /**
   * Run work after a successful commit, when `db` and `transaction` are closed.
   * Resolve a fresh connection from `container` or enqueue a job in the callback.
   */
  afterCommit(work: () => void | Promise<void>): void;
  setRefKey(refKey: string | null): Promise<void>;
}

export interface ApprovalFunction<
  A extends z.ZodType,
  R extends z.ZodType,
  D extends Delivery = 'sync',
> {
  readonly delivery?: D;
  readonly timeoutMs?: number;
  readonly name: string;
  readonly title: string;
  readonly readOnly: boolean;
  readonly deprecated?: boolean;
  readonly args: A;
  readonly result: R;
  run(context: Context<D>, args: z.output<A>): z.input<R> | Promise<z.input<R>>;
}

export function defineApprovalFunction<
  A extends z.ZodType,
  R extends z.ZodType,
  D extends Delivery = 'sync',
>(definition: ApprovalFunction<A, R, D>): ApprovalFunction<A, R, D> {
  return definition;
}

export type ApprovalDeliveryHandler = (
  request: {
    name: string;
    args: unknown;
    actor: ApprovalFunctionContext['actor'];
    idempotencyKey: string;
  },
  signal: AbortSignal,
) => Promise<void>;

interface RegisteredFunction {
  readonly view: ApprovalFunctionView;
  invoke(
    context: ApprovalFunctionContext | AsyncApprovalFunctionContext,
    input: unknown,
  ): Promise<unknown>;
  parseArgs(input: unknown): Promise<unknown>;
  parseResult(input: unknown): Promise<unknown>;
}

export class ApprovalFunctions {
  private readonly functions = new Map<string, RegisteredFunction>();

  public register<
    A extends z.ZodType,
    R extends z.ZodType,
    D extends Delivery = 'sync',
  >(definition: ApprovalFunction<A, R, D>): void {
    const { name, title, readOnly, deprecated, args, result } = definition;
    if (!/^[A-Za-z][\w-]*(\.[A-Za-z][\w-]*)+$/.test(name))
      throw new Error('An approval function name must have a namespace.');
    if (this.functions.has(name))
      throw new Error(`Approval function "${name}" is already registered.`);
    const delivery = z
      .enum(['sync', 'async', 'both'])
      .parse(definition.delivery ?? 'sync');
    const timeoutMs = z
      .number()
      .int()
      .min(1)
      .max(HOOK_OPERATION_BUDGET_MS)
      .optional()
      .parse(definition.timeoutMs);
    const view: ApprovalFunctionView = {
      delivery,
      ...(timeoutMs === undefined ? {} : { timeoutMs }),
      name,
      title,
      readOnly,
      ...(deprecated === undefined ? {} : { deprecated }),
      args: z.toJSONSchema(args, { io: 'input' }),
      result: z.toJSONSchema(result),
    };
    this.functions.set(name, {
      view,
      parseArgs: (input) => args.parseAsync(input),
      parseResult: (input) => result.parseAsync(input),
      async invoke(context, input) {
        if (delivery !== 'both' && delivery !== context.delivery)
          throw new Error('Invalid function delivery mode.');
        const call = async (signal: AbortSignal) => {
          const parsed = await args.parseAsync(input);
          signal.throwIfAborted();
          return result.parseAsync(
            await definition.run({ ...context, signal } as Context<D>, parsed),
          );
        };
        if (timeoutMs === undefined) return call(context.signal);
        const timeout = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const pending = call(AbortSignal.any([context.signal, timeout.signal]));
        try {
          return await Promise.race([
            pending,
            new Promise<never>((_, reject) => {
              timer = setTimeout(() => {
                const error = new Error('Approval function timed out.');
                timeout.abort(error);
                reject(error);
              }, timeoutMs);
            }),
          ]);
        } finally {
          clearTimeout(timer);
          // Give in-flight transaction work the same bounded grace as a hook timeout.
          if (timeout.signal.aborted && context.delivery === 'sync')
            await waitForPending(pending, HOOK_SETTLE_TIMEOUT_MS);
        }
      },
    });
  }

  public deliveryHandler(container: ServiceResolver): ApprovalDeliveryHandler {
    return async ({ name, args, actor, idempotencyKey }, signal) => {
      const fn = this.get(name);
      if (!fn || fn.view.delivery === 'sync')
        throw new Error('Unavailable approval function.');
      await fn.invoke(
        { container, actor, idempotencyKey, signal, delivery: 'async' },
        args,
      );
    };
  }

  public async substitute(
    stubs: import('../package-tests/hook-fixtures.js').FunctionStubs,
    call: (entry: { name: string; args: unknown }) => void,
  ): Promise<ApprovalFunctions> {
    const registry = new ApprovalFunctions();
    for (const name of Object.keys(stubs)) {
      const fn = this.functions.get(name);
      if (!fn)
        throw new Error(`No registered approval function named "${name}".`);
      const stub = stubs[name];
      if ('result' in stub) await fn.parseResult(stub.result);
    }
    for (const [name, fn] of this.functions) {
      registry.functions.set(name, {
        ...fn,
        async invoke(_context, input) {
          const args = await fn.parseArgs(input);
          call({ name, args });
          const stub = Object.hasOwn(stubs, name) ? stubs[name] : undefined;
          if (!stub)
            throw new Error(
              `No test substitute for approval function "${name}".`,
            );
          if ('error' in stub) throw new Error(stub.error);
          return fn.parseResult(stub.result);
        },
      });
    }
    return registry;
  }

  public get(name: string): RegisteredFunction | undefined {
    return this.functions.get(name);
  }

  public list(): ApprovalFunctionView[] {
    return [...this.functions.values()]
      .map(({ view }) => structuredClone(view))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
}
