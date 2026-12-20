import {
  RepositoryError,
  writableFields,
  type CollectionDefinition,
  type DatabaseConnection,
  type DatabaseManager,
  type RepositoryPolicy,
  type ScopedRepository,
} from '@nocobase/db';
import { z } from 'zod';

import {
  MAIN_CONNECTION,
  dataName,
  dataOperations,
  dataScalar,
  type DataOperation,
} from '../../shared/definition/access.js';
import { COLLECTIONS } from '../../shared/names.js';

export const HOOK_RECEIPTS = 'approvalHookReceipts';
export const approvalCollections: ReadonlySet<string> = new Set([
  ...Object.values(COLLECTIONS),
  HOOK_RECEIPTS,
]);

export function hookRestriction(
  name: string,
  reserved?: ReadonlySet<string>,
): string | undefined {
  // Approval state and delivery receipts must only change through the engine.
  if (approvalCollections.has(name) || reserved?.has(name))
    return 'This collection is reserved for internal use.';
}

export function externalConnection(
  database: Pick<DatabaseManager, 'connection'>,
  name: string,
): DatabaseConnection {
  if (name === MAIN_CONNECTION || name === database.connection().name)
    throw new HookDataError(
      'Use the main hook database for the default connection.',
    );
  return database.connection(name);
}

export async function requireHookReceipts(
  db: DatabaseConnection,
): Promise<void> {
  const table = await db.collections.get(HOOK_RECEIPTS);
  const primary =
    table?.constraints?.find((constraint) => constraint.type === 'primary')
      ?.fields ??
    table?.fields
      ?.filter((field) => field.primaryKey)
      .map((field) => field.name);
  if (primary?.length !== 1 || primary[0] !== 'id')
    throw new HookDataError(
      `External writes require the "${HOOK_RECEIPTS}" collection with "id" as its primary key.`,
    );
}

const scalarFields = (definition: CollectionDefinition) =>
  (definition.fields ?? []).filter((field) => !('target' in field));

export interface HookDataOptions {
  connections: {
    name: string;
    write: 'transaction' | 'outbox';
    collections: {
      name: string;
      operations: readonly DataOperation[];
      fields: { name: string; type: string; writable: boolean }[];
    }[];
  }[];
}

/** Discovery exposes schema only, never records or connection settings. */
export async function hookDataOptions(
  database: DatabaseManager,
  configuredConnections: readonly string[],
  reserved?: ReadonlySet<string>,
): Promise<HookDataOptions> {
  const connections: HookDataOptions['connections'] = [];
  const names = new Set([
    MAIN_CONNECTION,
    ...configuredConnections.filter(
      (name) => name !== database.connection().name,
    ),
  ]);
  for (const name of names) {
    const main = name === MAIN_CONNECTION;
    const db = main
      ? database.connection()
      : externalConnection(database, name);
    const collections: HookDataOptions['connections'][number]['collections'] =
      [];
    for await (const definition of db.collections.scan()) {
      const collection = definition.name;
      if (
        !collection ||
        hookRestriction(collection, reserved) ||
        !dataName.safeParse(collection).success
      )
        continue;
      const writable = new Set(writableFields(definition));
      collections.push({
        name: collection,
        operations: dataOperations,
        fields: scalarFields(definition).map(({ name, type }) => ({
          name,
          type,
          writable: writable.has(name),
        })),
      });
    }
    if (collections.length)
      connections.push({
        name,
        write: main ? 'transaction' : 'outbox',
        collections,
      });
  }
  return { connections };
}

export class HookDataError extends Error {
  public constructor(
    message: string,
    public readonly code?: 'external_read_timeout',
  ) {
    super(message);
  }
}

export function hookDataReason(error: unknown): string {
  if (error instanceof HookDataError) return error.message;
  if (error instanceof RepositoryError) return error.code;
  if (error instanceof z.ZodError) return 'Invalid repository arguments.';
  return 'The database operation failed.';
}

/** Only scalar columns cross the sandbox boundary. Never traverse relations implicitly. */
export function repositoryPolicy(
  definition: CollectionDefinition,
  mode: 'read' | 'write',
): RepositoryPolicy {
  const reason = definition.name && hookRestriction(definition.name);
  if (reason) throw new HookDataError(reason);
  const write = mode === 'write' && {
    scope: true as const,
    fields: writableFields(definition),
    relations: false as const,
  };
  return {
    read: {
      scope: true,
      fields: scalarFields(definition).map(({ name }) => name),
      relations: false,
    },
    create: write,
    update: write,
    delete: mode === 'write' && { scope: true },
  };
}

const filter = z
  .record(dataName, dataScalar)
  .refine((value) => Object.keys(value).length > 0);
const values = z.record(dataName, z.json());
const changes = z.record(
  dataName,
  z.union([
    z.strictObject({ increment: z.number() }),
    z.strictObject({ decrement: z.number() }),
    z
      .json()
      .refine(
        (value) =>
          !value ||
          typeof value !== 'object' ||
          !['increment', 'decrement', 'multiply', 'divide'].some((key) =>
            Object.hasOwn(value, key),
          ),
      ),
  ]),
);
const readOptions = {
  filter: filter.optional(),
  fields: z.array(dataName).min(1).optional(),
  sort: z
    .array(
      z.strictObject({
        field: dataName,
        direction: z.enum(['asc', 'desc']).optional(),
      }),
    )
    .min(1)
    .optional(),
};
const findOne = z.strictObject(readOptions);
const findMany = z.strictObject({
  ...readOptions,
  limit: z.int().min(1).max(200),
});
const filterOnly = z.strictObject({ filter: filter.optional() });
const createOne = z.strictObject({ values });
const updateMany = z.strictObject({
  filter: filter.optional(),
  values: changes,
});
const deleteMany = filterOnly;
const upsertOne = z.strictObject({ filter, create: values, update: changes });
export const readMethods: ReadonlySet<string> = new Set([
  'findOne',
  'findMany',
  'count',
  'exists',
]);
export const writeMethods: ReadonlySet<string> = new Set([
  'createOne',
  'updateMany',
  'deleteMany',
  'upsertOne',
]);

export function validateRepositoryWrite(
  method: string,
  args: unknown,
): unknown {
  switch (method) {
    case 'createOne':
      return createOne.parse(args);
    case 'updateMany':
      return updateMany.parse(args);
    case 'deleteMany':
      return deleteMany.parse(args);
    case 'upsertOne':
      return upsertOne.parse(args);
    default:
      throw new HookDataError('Unknown external write operation.');
  }
}

function selection(
  repo: ScopedRepository,
  { filter, fields, sort }: z.output<typeof findOne>,
) {
  return {
    ...(filter ? { filter } : {}),
    ...(fields
      ? {
          select: ((select) => select.fields(...fields)) as NonNullable<
            Parameters<typeof repo.findMany>[0]
          >['select'],
        }
      : {}),
    ...(sort
      ? {
          sort: ((builder) =>
            sort.map(({ field, direction }) =>
              direction === 'desc'
                ? builder.field(field).desc()
                : builder.field(field).asc(),
            )) as NonNullable<Parameters<typeof repo.findMany>[0]>['sort'],
        }
      : {}),
  };
}

export async function runRepository(
  db: DatabaseConnection,
  collection: string,
  policy: RepositoryPolicy,
  method: string,
  args: unknown,
  signal?: AbortSignal,
): Promise<{ value: unknown; affected?: number }> {
  const repo = db.restrict({ [collection]: policy }, {}).repository(collection);
  const input = args ?? {};
  signal?.throwIfAborted();
  switch (method) {
    case 'findOne': {
      const options = findOne.parse(input);
      if (!options.filter && !options.sort)
        throw new HookDataError('findOne requires a filter or sort.');
      return {
        value: await repo.findOne(
          selection(repo, options) as Parameters<typeof repo.findOne>[0],
        ),
      };
    }
    case 'findMany': {
      const options = findMany.parse(input);
      return {
        value: await repo.findMany({
          ...selection(repo, options),
          limit: options.limit,
        }),
      };
    }
    case 'count':
      return { value: await repo.count(filterOnly.parse(input)) };
    case 'exists':
      return { value: await repo.exists(filterOnly.parse(input)) };
    case 'createOne': {
      const { record } = await repo.createOne(createOne.parse(input));
      return { value: { record }, affected: 1 };
    }
    case 'upsertOne': {
      const { record } = await repo.upsertOne(upsertOne.parse(input));
      return { value: { record }, affected: 1 };
    }
    case 'updateMany':
    case 'deleteMany': {
      const options =
        method === 'updateMany'
          ? updateMany.parse(input)
          : deleteMany.parse(input);
      if (!options.filter)
        throw new HookDataError(`${method} requires a filter.`);
      const target = { filter: options.filter };
      if ((await db.repository(collection).count(target)) > 200)
        throw new HookDataError('The write matches more than 200 rows.');
      signal?.throwIfAborted();
      const result =
        method === 'updateMany'
          ? await repo.updateMany({
              ...target,
              values: (options as z.output<typeof updateMany>).values,
            })
          : await repo.deleteMany(target);
      const affected =
        'updatedCount' in result ? result.updatedCount : result.deletedCount;
      // A concurrent commit can change the match set between count and mutation.
      if (affected > 200)
        throw new HookDataError('The write matches more than 200 rows.');
      return { value: result, affected };
    }
    default:
      throw new HookDataError('Unknown repository operation.');
  }
}
