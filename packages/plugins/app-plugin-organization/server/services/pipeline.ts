import { isDeepStrictEqual } from 'node:util';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import {
  validateOrganization,
  type OrganizationChange,
  type OrganizationModel,
  type OrganizationProblem,
  type OrganizationRecord,
} from '../../shared/index.js';
import type {
  FormerDepartmentsFactory,
  SnapshotView,
  SnapshotViewFactory,
  ManagementLineFactory,
  OrganizationApiFields,
  OrganizationCollection,
  OrganizationCommitHook,
  OrganizationJsonOperation,
  OrganizationMutationContext,
  OrganizationMutationResult,
  OrganizationMutationOptions,
  OrganizationOperation,
  OrganizationRouteTools,
  OrganizationService,
  OrganizationStorage,
  OrganizationStorageRegistration,
  OrganizationStorageSession,
  OrganizationValidationContext,
  OrganizationValidator,
} from '../tokens.js';
import { coreCollections, createLiveStorage } from './storage.js';
import { OrganizationSnapshots } from './snapshots.js';

type ApiFieldContext = Parameters<
  NonNullable<OrganizationApiFields<z.ZodRawShape>['apply']>
>[2];
type ApiResponseContext = Parameters<
  NonNullable<OrganizationApiFields<z.ZodRawShape, z.ZodRawShape>['respond']>
>[0];

interface ApiFieldExtension {
  operation: OrganizationJsonOperation;
  fields: z.ZodRawShape;
  response: z.ZodRawShape;
  apply(
    input: Record<string, unknown>,
    model: OrganizationModel,
    context: ApiFieldContext,
  ): Promise<void>;
  respond?(context: ApiResponseContext): Promise<Record<string, unknown>>;
}

export class DefaultOrganizationService implements OrganizationService {
  private readonly collections: OrganizationCollection<OrganizationRecord>[] = [
    ...coreCollections,
  ];
  private readonly live: OrganizationStorage;
  readonly snapshots: OrganizationSnapshots;
  private readonly validators: OrganizationValidator[] = [validateOrganization];
  private readonly hooks: OrganizationCommitHook[] = [];
  private readonly storages = new Map<
    string,
    OrganizationStorageRegistration
  >();
  private readonly extensions: ApiFieldExtension[] = [];
  readonly routes: Map<string, (tools: OrganizationRouteTools) => Hono> =
    new Map<string, (tools: OrganizationRouteTools) => Hono>();

  constructor(connection: DatabaseConnection) {
    this.live = createLiveStorage(connection, this.collections);
    this.snapshots = new OrganizationSnapshots(connection, this.collections);
  }

  registerManagementLine(create: ManagementLineFactory): void {
    this.snapshots.registerManagementLine(create);
  }

  registerFormerDepartments(create: FormerDepartmentsFactory): void {
    this.snapshots.registerFormerDepartments(create);
  }

  registerSnapshotView<T>(create: SnapshotViewFactory<T>): SnapshotView<T> {
    return this.snapshots.registerSnapshotView(create);
  }

  registerCollection<T extends OrganizationRecord>(
    collection: OrganizationCollection<T>,
  ): void {
    if (
      this.collections.some(({ name }) => name === collection.name) ||
      collection.name in Object.prototype
    ) {
      throw new Error(
        `Organization collection already exists: ${collection.name}`,
      );
    }
    this.collections.push({
      ...collection,
      id: (row) => collection.id(row as T),
      fields: collection.fields as never[],
      references: collection.references
        ? (row) => collection.references!(row as T)
        : undefined,
      load: (connection) => collection.load(connection),
      write: (connection, changes, rows, now) =>
        collection.write(connection, changes, rows as T[], now),
    });
  }

  registerValidator(validator: OrganizationValidator): void {
    this.validators.push(validator);
  }

  registerCommitHook(hook: OrganizationCommitHook): void {
    this.hooks.push(hook);
  }

  registerStorage(storage: OrganizationStorageRegistration): void {
    if (storage.name === 'live' || this.storages.has(storage.name)) {
      throw new Error(`Organization storage already exists: ${storage.name}`);
    }
    this.storages.set(storage.name, storage);
  }

  registerApiFields<
    const T extends z.ZodRawShape,
    const R extends z.ZodRawShape,
  >(extension: OrganizationApiFields<T, R>): void {
    const fields: z.ZodRawShape = extension.fields ?? {};
    const keys = Object.keys(fields);
    this.extensions.push({
      operation: extension.operation,
      fields,
      response: extension.response ?? {},
      async apply(input, model, context) {
        if (!extension.apply) return;
        // The route already validated the merged schema. Reuse its parsed values, including transforms.
        const values = Object.fromEntries(keys.map((key) => [key, input[key]]));
        await extension.apply(
          values as z.output<z.ZodObject<T>>,
          model,
          context,
        );
      },
      respond: extension.respond
        ? async (context) => ({ ...(await extension.respond!(context)) })
        : undefined,
    });
  }

  registerRoutes(
    prefix: string,
    factory: (tools: OrganizationRouteTools) => Hono,
  ): void {
    if (!prefix.startsWith('/') || prefix === '/' || this.routes.has(prefix)) {
      throw new Error(
        `Invalid or duplicate organization route prefix: ${prefix}`,
      );
    }
    this.routes.set(prefix, factory);
  }

  apiSchema<T extends z.ZodRawShape>(
    operation: OrganizationJsonOperation,
    base: T,
  ): z.ZodObject<T> {
    return z.strictObject(
      this.mergeFields(operation, 'fields', base),
    ) as unknown as z.ZodObject<T>;
  }

  /** The operation's response object with the registered response fields; unchanged when none are registered. */
  apiResponseSchema<T>(
    operation: OrganizationJsonOperation,
    base: z.ZodType<T>,
  ): z.ZodType<T> {
    if (
      !this.extensions.some(
        (extension) =>
          extension.operation === operation &&
          Object.keys(extension.response).length,
      )
    )
      return base;
    const object = base as unknown as z.ZodObject;
    return z.object(
      this.mergeFields(operation, 'response', object.shape),
    ) as unknown as z.ZodType<T>;
  }

  private mergeFields(
    operation: OrganizationJsonOperation,
    kind: 'fields' | 'response',
    base: z.ZodRawShape,
  ): z.ZodRawShape {
    const shape: { -readonly [K in keyof z.ZodRawShape]: z.ZodRawShape[K] } = {
      ...base,
    };
    for (const extension of this.extensions) {
      if (extension.operation !== operation) continue;
      for (const [name, schema] of Object.entries(extension[kind])) {
        if (name in shape)
          throw new Error(
            `Duplicate organization API ${kind === 'fields' ? 'field' : 'response field'}: ${operation}.${name}`,
          );
        shape[name] = schema;
      }
    }
    return shape;
  }

  /** Resolve the registered response fields inside the write transaction. */
  async resolveApiResponse(
    operation: OrganizationJsonOperation,
    context: ApiResponseContext,
  ): Promise<Record<string, unknown>> {
    const fields: Record<string, unknown> = {};
    for (const extension of this.extensions) {
      if (extension.operation === operation && extension.respond)
        Object.assign(fields, await extension.respond(context));
    }
    return fields;
  }

  async applyApiFields(
    operation: OrganizationJsonOperation,
    input: Record<string, unknown>,
    model: OrganizationModel,
    context: ApiFieldContext,
  ): Promise<void> {
    for (const extension of this.extensions) {
      if (extension.operation === operation)
        await extension.apply(input, model, context);
    }
  }

  async storageFor(
    context: Context,
    name = 'live',
  ): Promise<OrganizationStorage> {
    if (name === 'live') return this.live;
    const registration = this.storages.get(name);
    if (!registration)
      throw new Error(`Organization storage is unregistered: ${name}`);
    const storage = await registration.select(context);
    if (!storage) {
      throw new ApiError({
        status: 'NOT_FOUND',
        domain: 'organization',
        reason: 'PLAN_NOT_FOUND',
        message: 'Organization draft not found.',
      });
    }
    return storage;
  }

  withLiveTransaction<T>(
    run: (session: OrganizationStorageSession) => Promise<T>,
  ): Promise<T> {
    return this.live.transaction(run);
  }

  read<T>(
    run: (
      model: OrganizationModel,
      connection: DatabaseConnection,
    ) => Promise<T>,
    storage: OrganizationStorage = this.live,
  ): Promise<T> {
    return storage.read(async (session) =>
      run(await session.load(), session.connection),
    );
  }

  compare(
    before: Readonly<OrganizationModel>,
    after: Readonly<OrganizationModel>,
  ): OrganizationChange[] {
    const changes: OrganizationChange[] = [];
    for (const collection of this.collections) {
      const { name, fields } = collection;
      const previous = new Map(
        (before[name] ?? []).map((row) => [collection.id(row), row]),
      );
      for (const row of after[name] ?? []) {
        const key = collection.id(row);
        const old = previous.get(key);
        if (!old) {
          changes.push({
            collection: name,
            id: key,
            op: 'create',
            record: row,
          });
          continue;
        }
        previous.delete(key);
        for (const field of fields) {
          const from = Reflect.get(old, field) as unknown;
          const to = Reflect.get(row, field) as unknown;
          if (!isDeepStrictEqual(from, to))
            changes.push({
              collection: name,
              id: key,
              op: 'update',
              field,
              from,
              to,
            });
        }
      }
      for (const [key, row] of previous)
        changes.push({ collection: name, id: key, op: 'remove', record: row });
    }
    return changes;
  }

  private removeReferences(
    before: Readonly<OrganizationModel>,
    after: OrganizationModel,
  ): OrganizationValidationContext['removed'] {
    const departmentIds = new Set(after.departments.map(({ id }) => id));
    const positionIds = new Set(after.positions.map(({ id }) => id));
    const departments = before.departments.filter(
      ({ id }) => !departmentIds.has(id),
    );
    const positions = before.positions.filter(({ id }) => !positionIds.has(id));
    if (!departments.length && !positions.length)
      return { departments, positions };

    const removedDepartmentIds = new Set(departments.map(({ id }) => id));
    const removedPositionIds = new Set(positions.map(({ id }) => id));
    for (const collection of this.collections) {
      const { name } = collection;
      if (!collection.references || !after[name]) continue;
      after[name] = after[name].filter((row) => {
        const links = collection.references!(row);
        return (
          !links.departmentIds?.some((id) => removedDepartmentIds.has(id)) &&
          !links.positionIds?.some((id) => removedPositionIds.has(id))
        );
      });
    }
    return { departments, positions };
  }

  mutate<T>(
    operation: OrganizationOperation,
    change: (
      model: OrganizationModel,
      context: OrganizationMutationContext,
    ) => T | Promise<T>,
    options: OrganizationMutationOptions = {},
  ): Promise<OrganizationMutationResult<T>> {
    const storage = options.storage ?? this.live;
    return this.runMutation(
      operation,
      change,
      storage,
      options.force ?? false,
      options.finalize,
      options.recordUnchanged,
      storage === this.live,
      options.dryRun,
    );
  }

  /** Join the authentication service's active deletion transaction. */
  mutateDuringUserRemoval(
    connection: DatabaseConnection,
    operation: OrganizationOperation,
    change: (
      model: OrganizationModel,
      context: OrganizationMutationContext,
    ) => void,
  ): Promise<OrganizationMutationResult<void>> {
    return this.runMutation(
      operation,
      change,
      createLiveStorage(connection, this.collections, true),
      false,
      undefined,
      false,
      true,
    );
  }

  async assess(
    before: Readonly<OrganizationModel>,
    after: OrganizationModel,
    context: OrganizationMutationContext,
  ): Promise<{
    problems: OrganizationProblem[];
    introduced: OrganizationProblem[];
  }> {
    const removed = this.removeReferences(before, after);
    const priorErrors = new Set<string>();
    const signature = ({ category, key }: OrganizationProblem) =>
      JSON.stringify([category, key]);
    const problems: OrganizationProblem[] = [];
    for (const validator of this.validators) {
      const prior = await validator(before, {
        ...context,
        before,
        removed: { departments: [], positions: [] },
      });
      for (const problem of prior)
        if (problem.severity === 'error') priorErrors.add(signature(problem));
    }
    for (const validator of this.validators)
      problems.push(
        ...(await validator(after, { ...context, before, removed })),
      );
    return {
      problems,
      introduced: problems.filter(
        (problem) =>
          problem.severity === 'error' && !priorErrors.has(signature(problem)),
      ),
    };
  }

  private runMutation<T>(
    operation: OrganizationOperation,
    change: (
      model: OrganizationModel,
      context: OrganizationMutationContext,
    ) => T | Promise<T>,
    storage: OrganizationStorage,
    force: boolean,
    finalize?: OrganizationMutationOptions['finalize'],
    recordUnchanged = false,
    live = storage === this.live,
    dryRun = false,
  ): Promise<OrganizationMutationResult<T>> {
    return storage.transaction(async (transaction) => {
      const context = {
        connection: transaction.connection,
        now: new Date(),
        source: operation.source,
      };
      const before = await transaction.load();
      const after = structuredClone(before);
      const result = await change(after, context);
      transaction.normalize?.(after);
      const { introduced: problems } = await this.assess(
        before,
        after,
        context,
      );
      if (problems.length && !force) {
        const specific = problems.find(({ reason }) => reason);
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'organization',
          reason: specific?.reason ?? 'VALIDATION_FAILED',
          message:
            specific?.message ??
            'The organization change introduces validation errors.',
          metadata: { problems },
        });
      }

      const changes = this.compare(before, after);
      if (dryRun) {
        await finalize?.(context, false);
        return { result, changed: false, changes };
      }
      const changed = changes.length > 0;
      if (changed) await transaction.save(after, changes, context.now);
      if (live && (changed || recordUnchanged)) {
        for (const hook of this.hooks)
          await hook({ ...context, ...operation, before, after, changes });
      }
      await finalize?.(context, changed);
      return { result, changed, changes };
    });
  }
}
