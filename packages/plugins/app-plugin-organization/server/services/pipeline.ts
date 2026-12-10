import { isDeepStrictEqual } from 'node:util';
import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import {
  validateOrganization,
  type OrganizationChange,
  type OrganizationModel,
  type OrganizationRecord,
} from '../../shared/index.js';
import type {
  OrganizationApiFields,
  OrganizationCollection,
  OrganizationCommitHook,
  OrganizationJsonOperation,
  OrganizationMutationContext,
  OrganizationMutationResult,
  OrganizationOperation,
  OrganizationRouteTools,
  OrganizationService,
  OrganizationStorage,
  OrganizationStorageRegistration,
  OrganizationValidator,
} from '../tokens.js';
import { coreCollections, createLiveStorage } from './storage.js';

interface ApiFieldExtension {
  operation: OrganizationJsonOperation;
  fields: z.ZodRawShape;
  apply(
    input: Record<string, unknown>,
    model: OrganizationModel,
    context: Parameters<OrganizationApiFields<z.ZodRawShape>['apply']>[2],
  ): Promise<void>;
}

export class DefaultOrganizationService implements OrganizationService {
  private readonly collections: OrganizationCollection<OrganizationRecord>[] = [
    ...coreCollections,
  ];
  private readonly live: OrganizationStorage;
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

  registerApiFields<const T extends z.ZodRawShape>(
    extension: OrganizationApiFields<T>,
  ): void {
    const schema = z.object(extension.fields);
    this.extensions.push({
      operation: extension.operation,
      fields: extension.fields,
      async apply(input, model, context) {
        // The route already validated the merged schema. Reuse its parsed values, including transforms.
        const values = Object.fromEntries(
          Object.keys(schema.shape).map((key) => [key, input[key]]),
        );
        await extension.apply(
          values as z.output<typeof schema>,
          model,
          context,
        );
      },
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
    const shape: { -readonly [K in keyof z.ZodRawShape]: z.ZodRawShape[K] } = {
      ...base,
    };
    for (const extension of this.extensions) {
      if (extension.operation !== operation) continue;
      for (const [name, schema] of Object.entries(extension.fields)) {
        if (name in shape)
          throw new Error(
            `Duplicate organization API field: ${operation}.${name}`,
          );
        shape[name] = schema;
      }
    }
    return z.strictObject(shape) as unknown as z.ZodObject<T>;
  }

  async applyApiFields(
    operation: OrganizationJsonOperation,
    input: Record<string, unknown>,
    model: OrganizationModel,
    context: Parameters<ApiFieldExtension['apply']>[2],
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

  mutate<T>(
    operation: OrganizationOperation,
    change: (
      model: OrganizationModel,
      context: OrganizationMutationContext,
    ) => T | Promise<T>,
    {
      storage = this.live,
      force = false,
    }: { storage?: OrganizationStorage; force?: boolean } = {},
  ): Promise<OrganizationMutationResult<T>> {
    return storage.transaction(async (transaction) => {
      const context = { connection: transaction.connection, now: new Date() };
      const before = await transaction.load();
      const after = structuredClone(before);
      const result = await change(after, context);
      const priorErrors = new Set<string>();
      const problems = [];
      const signature = (problem: { category: string; key: string }): string =>
        JSON.stringify([problem.category, problem.key]);
      for (const validator of this.validators) {
        for (const problem of await validator(before, context)) {
          if (problem.severity === 'error') priorErrors.add(signature(problem));
        }
      }
      for (const validator of this.validators) {
        for (const problem of await validator(after, context)) {
          if (
            problem.severity === 'error' &&
            !priorErrors.has(signature(problem))
          )
            problems.push(problem);
        }
      }
      if (problems.length && !force) {
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'organization',
          reason: 'VALIDATION_FAILED',
          message: 'The organization change introduces validation errors.',
          metadata: { problems },
        });
      }

      const changes = this.compare(before, after);
      if (!changes.length) return { result, changed: false, changes };
      await transaction.save(after, changes, context.now);
      if (storage === this.live) {
        for (const hook of this.hooks)
          await hook({ ...context, ...operation, before, after, changes });
      }
      return { result, changed: true, changes };
    });
  }
}
