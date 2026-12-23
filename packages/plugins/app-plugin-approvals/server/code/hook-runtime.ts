import type { ServiceResolver } from '@nocobase/service-provider';
import type { DatabaseConnection } from '@nocobase/db';
import type { JsonObject, LifecycleTransaction } from '@nocobase/lifecycle';
import { z } from 'zod';

import {
  eventIdempotencyKey,
  type BaseContext,
  type WriteBackResult,
} from '../../shared/hooks.js';
import { dataName } from '../../shared/definition/access.js';
import {
  HookDataError,
  hookRestriction,
  hookDataReason,
  readMethods,
  repositoryPolicy,
  runRepository,
  writeMethods,
} from './hook-data.js';
import type { FlowModel } from '../compiler/index.js';
import { writeBackDocument } from '../documents/write-back.js';
import { writeBackOptionsSchema } from '../documents/write-back-options.js';
import { ApprovalFlowsError } from '../errors.js';

export interface HookConnectionAdapter {
  execute(
    input: Pick<
      HookInvocation,
      'tx' | 'before' | 'context' | 'model' | 'approvalRunId' | 'audit'
    >,
    source: 'external' | 'outbox',
    args: unknown[],
    signal: AbortSignal,
  ): Promise<unknown>;
  enqueueFunction?(
    input: Parameters<HookConnectionAdapter['execute']>[0],
    name: string,
    args: unknown,
    optional: boolean,
  ): Promise<void>;
  effect(
    deliver: import('./functions.js').ApprovalDeliveryHandler,
  ): import('@nocobase/lifecycle').EffectDefinition<
    import('../documents/lifecycle.js').ApprovalLifecycleTypes
  >;
}
import type { ApprovalFunctions } from './functions.js';
import {
  compileHooks,
  validateHookDeclarations,
  HOOKS_GLOBAL,
} from './hooks.js';
import {
  executeHook,
  HOOK_OPERATION_BUDGET_MS,
  SandboxError,
  type HookExecutionBudget,
} from './sandbox.js';

export interface HookViolation {
  readonly field: string;
  readonly description: string;
  readonly row?: number;
  readonly line?: number;
}

interface HookInvocation {
  readonly model: FlowModel;
  readonly tx: LifecycleTransaction;
  readonly db: DatabaseConnection;
  readonly name: string;
  readonly before: boolean;
  readonly event: string;
  readonly approvalRunId?: string;
  readonly context: Record<string, unknown> &
    Pick<
      BaseContext<object>,
      'document' | 'actor' | 'idempotencyKey' | 'locale'
    >;
  readonly budget?: HookExecutionBudget | undefined;
  setRefKey(value: string | null): Promise<void>;
  readonly writeBackValues?: JsonObject;
  recordWriteBack?(results: readonly WriteBackResult[]): Promise<void>;
  audit(data: JsonObject, action?: 'hook_write' | 'hook_outbox'): Promise<void>;
}

interface HookLogger {
  info(message: string, details: Record<string, unknown>): void;
  warn(message: string, details: Record<string, unknown>): void;
  error(message: string, details: Record<string, unknown>): void;
}

const valuesSchema = z.record(z.string(), z.json());
const refKey = z.string().max(255).nullable();
const rejections = z
  .array(
    z.object({
      field: z.string().max(512).optional(),
      row: z.number().int().nonnegative().optional(),
      message: z.string().min(1).max(2000),
    }),
  )
  .min(1)
  .max(50);

export class ApprovalHookRuntime {
  public constructor(
    private readonly options: {
      readonly functions: ApprovalFunctions;
      readonly container: ServiceResolver;
      readonly reserved?: ReadonlySet<string> | undefined;
      readonly outbox?: HookConnectionAdapter;
      readonly logger?: HookLogger;
      readonly defaultLocale?: string;
      readonly operationTimeoutMs?: number;
      readonly settleTimeoutMs?: number;
    },
  ) {}

  public createBudget(): HookExecutionBudget {
    return {
      remainingMs: this.options.operationTimeoutMs ?? HOOK_OPERATION_BUDGET_MS,
    };
  }

  public async run(input: HookInvocation): Promise<JsonObject> {
    const { model, before, context, name, event } = input;
    const details = {
      approvalKey: model.key,
      documentId: context.document.id,
      event,
    };
    let kind = 'compile';
    let dataFailure: JsonObject | undefined;
    try {
      const script = await compileHooks(model.files);
      await validateHookDeclarations(model.files);
      let currentRefKey = context.document.refKey;
      const setRefKey = async (value: string | null) => {
        await input.setRefKey(value);
        currentRefKey = value;
      };
      kind = 'error';
      const result = await executeHook(
        script,
        HOOKS_GLOBAL,
        {
          name,
          before,
          context: {
            ...context,
            event,
            messages: {
              ...model.locales.get(this.options.defaultLocale ?? 'en-US'),
              ...model.locales.get(context.locale),
            },
          },
        },
        async (method, args, signal) => {
          if (method === 'enqueue') {
            const adapter = this.options.outbox;
            if (!adapter?.enqueueFunction)
              throw new ApprovalFlowsError(
                'FEATURE_UNAVAILABLE',
                'Function delivery requires a registered adapter.',
              );
            try {
              const [target, data, options] = z
                .tuple([
                  z.string(),
                  z.json(),
                  z.strictObject({ optional: z.boolean().optional() }),
                ])
                .parse(args);
              const fn = this.options.functions.get(target);
              if (
                before ||
                !fn ||
                !['async', 'both'].includes(fn.view.delivery ?? 'sync')
              )
                throw new Error('This function cannot be queued.');
              await fn.parseArgs(data);
              signal.throwIfAborted();
              await adapter.enqueueFunction(
                input,
                target,
                data,
                options.optional ?? false,
              );
              return;
            } catch (error) {
              kind = 'function';
              throw error;
            }
          }
          if (method === 'fn') {
            try {
              const key = eventIdempotencyKey(
                context.idempotencyKey,
                z.string().parse(args[2]),
              );
              const result = await this.invoke(
                input,
                args,
                signal,
                key,
                setRefKey,
              );
              return { result: result ?? null, refKey: currentRefKey };
            } catch (error) {
              kind = 'function';
              throw error;
            }
          }
          if (
            method === 'writeBack' &&
            !before &&
            input.recordWriteBack &&
            input.writeBackValues
          ) {
            const dataAccess: JsonObject[] = [];
            const results = await writeBackDocument({
              db: input.db,
              model,
              values: input.writeBackValues,
              documentId: context.document.id,
              fieldName: dataName.nullable().parse(args[0]),
              options: writeBackOptionsSchema.parse(args[1]),
              signal,
              authorize: (collection, operation) => {
                dataAccess.push({ collection, operation });
                return this.mainPolicy(input, collection);
              },
            });
            await input.recordWriteBack(results);
            await input.audit({ operation: 'writeBack', dataAccess });
            return results;
          }
          if (method === 'setRefKey' && !before)
            return setRefKey(refKey.parse(args[0]));
          if (method === 'log') {
            const [level, message, data] = z
              .tuple([
                z.enum(['info', 'warn', 'error']),
                z.string().max(2000),
                z.unknown(),
              ])
              .parse(args);
            this.options.logger?.[level](message, { ...details, data });
            return null;
          }
          if (
            method === 'repository' ||
            method === 'external' ||
            method === 'outbox'
          ) {
            try {
              return method === 'repository'
                ? await this.repository(input, args, signal)
                : await this.external(input, method, args, signal);
            } catch (error) {
              const offset = method === 'repository' ? 0 : 1;
              const collection = args[offset];
              const operation = args[offset + 1];
              dataFailure = {
                ...(offset && typeof args[0] === 'string'
                  ? { connection: args[0] }
                  : {}),
                collection: typeof collection === 'string' ? collection : '',
                operation: typeof operation === 'string' ? operation : '',
                reason: hookDataReason(error),
                ...(error instanceof HookDataError && error.code
                  ? { cause: error.code }
                  : {}),
              };
              kind = 'data';
              throw error;
            }
          }
          throw new Error('This capability is not available to this hook.');
        },
        {
          ...(input.budget ? { budget: input.budget } : {}),
          ...(this.options.operationTimeoutMs !== undefined
            ? { timeoutMs: this.options.operationTimeoutMs }
            : {}),
          ...(this.options.settleTimeoutMs !== undefined
            ? { settleTimeoutMs: this.options.settleTimeoutMs }
            : {}),
        },
      );
      if (!before || result === null) return {};
      const returned = z
        .strictObject({
          set: valuesSchema.optional(),
          rejection: z.unknown().optional(),
        })
        .parse(result);
      if (returned.rejection !== undefined) {
        const fieldViolations: HookViolation[] = rejections
          .parse(returned.rejection)
          .map(({ field, row, message }) => ({
            field:
              field === undefined
                ? 'values'
                : row === undefined
                  ? `values.${field}`
                  : `values.${field.replace('.', `[${row}].`)}`,
            description: message,
            ...(row === undefined ? {} : { row }),
          }));
        throw new ApprovalFlowsError(
          'HOOK_REJECTED',
          'The approval hook rejected this operation.',
          { event, fieldViolations },
        );
      }
      return returned.set ?? {};
    } catch (error) {
      if (
        error instanceof ApprovalFlowsError &&
        (error.code === 'FEATURE_UNAVAILABLE' ||
          error.code === 'HOOK_REJECTED' ||
          error.code === 'DOCUMENT_CHANGED' ||
          error.code === 'INVALID_ARGUMENT')
      )
        throw error;
      if (error instanceof SandboxError && error.kind !== 'error')
        kind = error.kind;
      throw this.failed(details, kind, error, dataFailure);
    }
  }

  public failed(
    details: { approvalKey: string; documentId: string; event: string },
    kind: string,
    error: unknown,
    data?: JsonObject,
  ): ApprovalFlowsError {
    this.options.logger?.error('An approval hook failed.', {
      ...details,
      kind,
      error,
    });
    return new ApprovalFlowsError(
      'HOOK_FAILED',
      kind === 'data' && typeof data?.['reason'] === 'string'
        ? `The approval hook failed: ${data['reason']}`
        : 'The approval hook failed.',
      {
        event: details.event,
        kind,
        ...(kind === 'data' ? data : {}),
      },
    );
  }

  private async repository(
    input: HookInvocation,
    args: unknown[],
    signal: AbortSignal,
  ): Promise<unknown> {
    const collection = dataName.parse(args[0]);
    const method = z.string().parse(args[1]);
    const write = writeMethods.has(method);
    if (write && input.before)
      throw new HookDataError('Interceptors may only read.');
    if (!write && !readMethods.has(method))
      throw new HookDataError('Unknown repository operation.');
    const policy = await this.mainPolicy(input, collection);
    const result = await runRepository(
      input.db,
      collection,
      policy,
      method,
      args[2],
      signal,
    );
    if (result.affected !== undefined)
      await input.audit({
        collection,
        operation: method,
        affectedRows: result.affected,
      });
    return result.value;
  }

  private async mainPolicy(input: HookInvocation, collection: string) {
    const reason = hookRestriction(collection, this.options.reserved);
    if (reason) throw new HookDataError(collection + ': ' + reason);
    const definition = await input.db.collections.get(collection);
    if (!definition) throw new HookDataError('The collection does not exist.');
    return repositoryPolicy(definition, input.before ? 'read' : 'write');
  }

  private async external(
    input: HookInvocation,
    source: 'external' | 'outbox',
    args: unknown[],
    signal: AbortSignal,
  ): Promise<unknown> {
    const adapter = this.options.outbox;
    if (!adapter)
      throw new ApprovalFlowsError(
        'FEATURE_UNAVAILABLE',
        'External connections require a registered hook adapter.',
      );
    return adapter.execute(input, source, args, signal);
  }

  private async invoke(
    input: HookInvocation,
    args: unknown[],
    signal: AbortSignal,
    idempotencyKey: string,
    setRefKey: HookInvocation['setRefKey'],
  ): Promise<unknown> {
    const name = z.string().parse(args[0]);
    const fn = this.options.functions.get(name);
    if (
      !fn ||
      fn.view.delivery === 'async' ||
      (input.before && !fn.view.readOnly)
    )
      throw new Error('The approval function is not available to this hook.');
    const requirePost = () => {
      signal.throwIfAborted();
      if (input.before)
        throw new Error('This capability is only available to post hooks.');
    };
    return fn.invoke(
      {
        delivery: 'sync',
        db: input.db,
        transaction: input.db,
        container: this.options.container,
        actor: input.context.actor,
        idempotencyKey,
        signal,
        afterCommit: (work) => {
          requirePost();
          input.tx.afterCommit(work);
        },
        setRefKey: async (value) => {
          requirePost();
          await setRefKey(refKey.parse(value));
        },
      },
      args[1],
    );
  }
}
