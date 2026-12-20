import type { DatabaseConnection } from '@nocobase/db';
import type { ServiceResolver } from '@nocobase/service-provider';
import { z } from 'zod';

import type { ApprovalFunctionView } from '../../shared/management-views.js';

export type { ApprovalFunctionView } from '../../shared/management-views.js';

import type { BaseContext } from '../../shared/hooks.js';

export interface ApprovalFunctionContext {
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

export interface ApprovalFunction<A extends z.ZodType, R extends z.ZodType> {
  readonly name: string;
  readonly title: string;
  readonly readOnly: boolean;
  readonly deprecated?: boolean;
  readonly args: A;
  readonly result: R;
  run(
    context: ApprovalFunctionContext,
    args: z.output<A>,
  ): z.input<R> | Promise<z.input<R>>;
}

export function defineApprovalFunction<
  A extends z.ZodType,
  R extends z.ZodType,
>(definition: ApprovalFunction<A, R>): ApprovalFunction<A, R> {
  return definition;
}

interface RegisteredFunction {
  readonly view: ApprovalFunctionView;
  invoke(context: ApprovalFunctionContext, input: unknown): Promise<unknown>;
  parseArgs(input: unknown): Promise<unknown>;
  parseResult(input: unknown): Promise<unknown>;
}

export class ApprovalFunctions {
  private readonly functions = new Map<string, RegisteredFunction>();

  public register<A extends z.ZodType, R extends z.ZodType>(
    definition: ApprovalFunction<A, R>,
  ): void {
    const { name, title, readOnly, deprecated, args, result } = definition;
    if (!/^[A-Za-z][\w-]*(\.[A-Za-z][\w-]*)+$/.test(name))
      throw new Error('An approval function name must have a namespace.');
    if (this.functions.has(name))
      throw new Error(`Approval function "${name}" is already registered.`);
    const view: ApprovalFunctionView = {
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
        const parsed = await args.parseAsync(input);
        return result.parseAsync(await definition.run(context, parsed));
      },
    });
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
