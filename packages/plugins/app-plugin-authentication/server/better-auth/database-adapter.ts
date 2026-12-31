import type {
  ComparisonOperator,
  DatabaseConnection,
  DeleteQuery,
  Expression,
  ExpressionBuilder,
  SelectQuery,
  SqlBool,
  UpdateQuery,
} from '@nocobase/db';
import type { BetterAuthOptions, DBAdapterInstance, Where } from 'better-auth';
import { createAdapterFactory, type CustomAdapter } from 'better-auth/adapters';

import { bindAuthTransactionConnection } from './transaction-connection.js';

export { authTransactionConnection } from './transaction-connection.js';

export interface DatabaseAdapterOptions {
  debugLogs?: boolean;
  initializeUser?(
    user: Record<string, unknown>,
    connection: DatabaseConnection,
  ): Promise<void>;
}

type CleanWhere = Required<Where>;

function conditionExpression(
  eb: ExpressionBuilder,
  condition: CleanWhere,
  mssql: boolean,
): Expression<SqlBool> {
  const { field, value, operator } = condition;
  if (value === null) {
    return eb(field, operator === 'ne' ? 'is not' : 'is', null);
  }
  const insensitive =
    condition.mode === 'insensitive' &&
    (typeof value === 'string' ||
      (Array.isArray(value) &&
        value.every((item) => typeof item === 'string')));
  const column = insensitive ? eb.fn.lower(field) : field;
  const bind = (item: unknown) =>
    insensitive ? eb.fn.lower(eb.val(item)) : eb.val(item);
  if (operator === 'in' || operator === 'not_in') {
    const items = Array.isArray(value) ? value : [value];
    return eb(
      column,
      operator === 'in' ? 'in' : 'not in',
      insensitive ? items.map(bind) : items,
    );
  }
  if (
    operator === 'contains' ||
    operator === 'starts_with' ||
    operator === 'ends_with'
  ) {
    // With ESCAPE '!', a backslash is already literal.
    const literal = String(value).replace(
      mssql ? /[!%_[]/gu : /[!%_]/gu,
      '!$&',
    );
    const pattern =
      (operator === 'starts_with' ? '' : '%') +
      literal +
      (operator === 'ends_with' ? '' : '%');
    return eb.fn.escapedLike(column, bind(pattern));
  }
  const sqlOperator = {
    eq: '=',
    ne: '<>',
    lt: '<',
    lte: '<=',
    gt: '>',
    gte: '>=',
  }[operator] as ComparisonOperator | undefined;
  if (!sqlOperator) {
    throw new Error(`Unsupported Better Auth operator: ${operator}`);
  }
  return eb(column, sqlOperator, bind(value));
}

function buildCustomAdapter(
  connection: DatabaseConnection,
  fieldsForModel: (model: string) => string[],
  mapField: (model: string, field: string) => string,
  isUserModel: (model: string) => boolean,
  options: DatabaseAdapterOptions,
): CustomAdapter {
  const predicate =
    (where: CleanWhere[] = []) =>
    (eb: ExpressionBuilder) => {
      const required: Expression<SqlBool>[] = [];
      const alternatives: Expression<SqlBool>[] = [];
      for (const condition of where) {
        (condition.connector === 'OR' ? alternatives : required).push(
          conditionExpression(eb, condition, connection.dialect === 'mssql'),
        );
      }
      if (alternatives.length) required.push(eb.or(alternatives));
      return eb.and(required);
    };
  function filtered<Q extends SelectQuery | UpdateQuery | DeleteQuery>(
    query: Q,
    where: CleanWhere[] = [],
  ): Q {
    return where.length ? (query.where(predicate(where)) as Q) : query;
  }
  return {
    async create({ model, data, select }) {
      if (isUserModel(model) && options.initializeUser) {
        await connection.transaction(async (transaction) => {
          await transaction.query.insertInto(model).values(data).execute();
          await options.initializeUser!(data, transaction);
        });
      } else {
        await connection.query.insertInto(model).values(data).execute();
      }
      return (await connection.query
        .selectFrom(model)
        .select(select?.length ? select : fieldsForModel(model))
        .where('id', '=', data.id)
        .executeTakeFirst()) as typeof data;
    },
    async findOne({ model, where, select, join }) {
      if (join) {
        throw new Error(
          'Better Auth joins are not enabled by the NocoBase database adapter',
        );
      }
      return (
        (await filtered(connection.query.selectFrom(model), where)
          .select(select?.length ? select : fieldsForModel(model))
          .executeTakeFirst()) ?? null
      );
    },
    async findMany({ model, where, limit, select, sortBy, offset, join }) {
      if (join) {
        throw new Error(
          'Better Auth joins are not enabled by the NocoBase database adapter',
        );
      }
      let query = filtered(connection.query.selectFrom(model), where).select(
        select?.length ? select : fieldsForModel(model),
      );
      if (sortBy) {
        query = query.orderBy(mapField(model, sortBy.field), sortBy.direction);
      } else if (offset != null) {
        query = query.orderBy('id');
      }
      if (limit != null) {
        query = query.limit(limit);
      }
      if (offset != null) {
        query = query.offset(offset);
      }
      return query.execute();
    },
    async update({ model, where, update }) {
      if (!where.length) {
        return null;
      }
      const existing = await filtered(connection.query.selectFrom(model), where)
        .select('id')
        .executeTakeFirst();
      if (!existing) {
        return null;
      }
      const result = await connection.query
        .updateTable(model)
        .where(predicate(where))
        .set(update as Record<string, unknown>)
        .where('id', '=', existing.id)
        .execute();
      if (!result.updatedCount) return null;
      return (
        (await connection.query
          .selectFrom(model)
          .select(fieldsForModel(model))
          .where('id', '=', existing.id)
          .executeTakeFirst()) ?? null
      );
    },
    async updateMany({ model, where, update }) {
      const result = await filtered(
        connection.query
          .updateTable(model)
          .set(update as Record<string, unknown>),
        where,
      ).execute();
      return result.updatedCount ?? 0;
    },
    async delete({ model, where }) {
      if (!where.length) {
        return;
      }
      await filtered(connection.query.deleteFrom(model), where).execute();
    },
    async deleteMany({ model, where }) {
      const result = await filtered(
        connection.query.deleteFrom(model),
        where,
      ).execute();
      return result.deletedCount ?? 0;
    },
    async consumeOne<T>({
      model,
      where,
    }: {
      model: string;
      where: CleanWhere[];
    }): Promise<T | null> {
      while (true) {
        const existing = await filtered(
          connection.query.selectFrom(model),
          where,
        )
          .select(fieldsForModel(model))
          .executeTakeFirst<Record<string, unknown>>();
        if (!existing) {
          return null;
        }
        const result = await filtered(connection.query.deleteFrom(model), where)
          .where('id', '=', existing.id as CleanWhere['value'])
          .execute();
        if (result.deletedCount === 1) {
          return existing as T;
        }
      }
    },
    async incrementOne<T>({
      model,
      where,
      increment,
      set,
    }: {
      model: string;
      where: CleanWhere[];
      increment: Record<string, number>;
      set?: Record<string, unknown>;
    }): Promise<T | null> {
      for (let attempt = 0; attempt < 16; attempt++) {
        const existing = await filtered(
          connection.query.selectFrom(model),
          where,
        )
          .select(fieldsForModel(model))
          .executeTakeFirst<Record<string, unknown>>();
        if (!existing) {
          return null;
        }
        const update = { ...set };
        const guards = Object.entries(increment);
        for (const [field, delta] of guards) {
          const current = existing[field];
          update[field] = Number(current) + delta;
        }
        if (!Object.keys(update).length) return existing as T;
        let query = filtered(
          connection.query.updateTable(model).set(update),
          where,
        ).where('id', '=', existing.id as CleanWhere['value']);
        for (const [field] of guards) {
          const current = existing[field];
          query = query.where(
            field,
            current == null ? 'is' : '=',
            current ?? null,
          );
        }
        const result = await query.execute();
        if (!result.updatedCount && guards.every(([, delta]) => delta === 0))
          return null;
        if (result.updatedCount === 1) {
          return (await connection.query
            .selectFrom(model)
            .select(fieldsForModel(model))
            .where('id', '=', existing.id as CleanWhere['value'])
            .executeTakeFirst()) as T;
        }
      }
      return null;
    },
    async count({ model, where }) {
      const row = await filtered(connection.query.selectFrom(model), where)
        .select(({ fn }) => [fn.countAll().as('count')])
        .executeTakeFirst<{ count: number | string }>();
      return Number(row?.count ?? 0);
    },
  };
}

export function databaseAdapter(
  connection: DatabaseConnection,
  options: DatabaseAdapterOptions = {},
): DBAdapterInstance {
  let betterAuthOptions: BetterAuthOptions | undefined;
  const factory = (currentConnection: DatabaseConnection): DBAdapterInstance =>
    createAdapterFactory({
      config: {
        adapterId: 'nocobase-database',
        adapterName: 'NocoBase Database',
        debugLogs: options.debugLogs,
        supportsJSON: false,
        supportsDates: true,
        supportsBooleans: true,
        supportsNumericIds: false,
        customTransformOutput: ({ data, fieldAttributes }) =>
          fieldAttributes.type === 'date' && typeof data === 'string'
            ? new Date(data)
            : data,
        transaction: async (callback) => {
          if (!betterAuthOptions) {
            throw new Error('Better Auth adapter is not initialized');
          }
          return currentConnection.transaction(async (transaction) => {
            const adapter = factory(transaction)(betterAuthOptions!);
            const unbind = bindAuthTransactionConnection(adapter, transaction);
            try {
              return await callback(adapter);
            } finally {
              unbind();
            }
          });
        },
      },
      adapter: ({
        options: initializedOptions,
        schema,
        getDefaultModelName,
        getFieldName,
      }) => {
        betterAuthOptions = initializedOptions;
        const fieldsForModel = (model: string) => {
          const defaultModel = getDefaultModelName(model);
          const fields = new Set([
            'id',
            ...Object.keys(schema[defaultModel]?.fields ?? {}),
          ]);
          return [...fields].map((field) =>
            getFieldName({ model: defaultModel, field }),
          );
        };
        return buildCustomAdapter(
          currentConnection,
          fieldsForModel,
          (model, field) =>
            getFieldName({ model: getDefaultModelName(model), field }),
          (model) => getDefaultModelName(model) === 'user',
          options,
        );
      },
    });
  return factory(connection);
}
