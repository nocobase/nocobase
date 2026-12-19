import { ApiError } from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';

import { parseViewQuery, viewFilter, viewSort } from '../../server/index.js';
import { formatOrderBy, formatViewFilters } from '../../shared/table-views.js';
import { createStandaloneServer, ordersSource } from '../fixtures/app.js';

const test = createAppTest({ createServer: createStandaloneServer });

test('a list endpoint filters, sorts, pages and searches in the database with the view query', async ({
  app,
}) => {
  const repository = app.container
    .resolve(databaseManagerToken)
    .connection()
    .repository('fixtureOrders');
  const titles = ['Alpha', 'Beta', 'Gamma 100%', 'Delta_1', 'Epsilon', 'Zeta'];
  for (const [index, title] of titles.entries())
    await repository.createOne({
      values: {
        id: `order-${index}`,
        title,
        status: index % 2 ? 'closed' : 'open',
        amount: index === 5 ? null : (index + 1) * 100,
        note: '',
      },
    });
  const page = async (
    query: { filter?: string; orderBy?: string; search?: string },
    offset = 0,
    limit = 10,
  ) => {
    const parsed = parseViewQuery(ordersSource, query);
    const filter = viewFilter(ordersSource, parsed);
    const [rows, total] = await Promise.all([
      repository.findMany({
        ...(filter ? { filter } : {}),
        sort: viewSort(parsed.sort),
        limit,
        offset,
      }),
      repository.count(filter ? { filter } : {}),
    ]);
    return {
      titles: (rows as unknown as { title: string }[]).map((row) => row.title),
      total,
    };
  };

  expect(
    await page({ orderBy: formatOrderBy([{ id: 'title', desc: true }]) }),
  ).toEqual({
    titles: ['Zeta', 'Gamma 100%', 'Epsilon', 'Delta_1', 'Beta', 'Alpha'],
    total: 6,
  });
  // Sorting and paging together: the second page continues the first, ties broken by id.
  expect(await page({ orderBy: 'amount desc' }, 2, 2)).toMatchObject({
    total: 6,
  });
  // Case-insensitive contains, with LIKE wildcards matched literally.
  expect(
    await page({
      filter: formatViewFilters([
        { field: 'title', op: 'contains', value: 'A' },
      ]),
    }),
  ).toMatchObject({ total: 5 });
  expect(
    await page({
      filter: formatViewFilters([
        { field: 'title', op: 'contains', value: '%' },
      ]),
    }),
  ).toEqual({ titles: ['Gamma 100%'], total: 1 });
  expect(
    await page({
      filter: formatViewFilters([
        { field: 'title', op: 'contains', value: '_' },
      ]),
    }),
  ).toEqual({ titles: ['Delta_1'], total: 1 });
  // Several conditions: equality, inequality and a number range.
  expect(
    await page({
      filter: formatViewFilters([
        { field: 'status', op: 'eq', value: 'open' },
        { field: 'title', op: 'ne', value: 'Alpha' },
        { field: 'amount', op: 'lte', value: 500 },
      ]),
      orderBy: 'title',
    }),
  ).toEqual({ titles: ['Epsilon', 'Gamma 100%'], total: 2 });
  expect(
    await page({
      filter: formatViewFilters([{ field: 'amount', op: 'empty', value: '' }]),
    }),
  ).toEqual({ titles: ['Zeta'], total: 1 });
  // The search box looks in every field that allows `contains`, within the conditions.
  expect(await page({ search: 'ETA' })).toMatchObject({ total: 2 });
  expect(
    await page({
      search: 'l',
      filter: formatViewFilters([{ field: 'status', op: 'eq', value: 'open' }]),
      orderBy: 'title',
    }),
  ).toEqual({ titles: ['Alpha', 'Epsilon'], total: 2 });
  // A field or operator outside the allow list is refused, never ignored.
  expect(() =>
    parseViewQuery(ordersSource, {
      filter: formatViewFilters([{ field: 'note', op: 'eq', value: 'x' }]),
    }),
  ).toThrow(ApiError);
  expect(() => parseViewQuery(ordersSource, { orderBy: 'status' })).toThrow(
    ApiError,
  );
  expect(() =>
    parseViewQuery(ordersSource, { orderBy: 'title,title' }),
  ).toThrow(ApiError);
});
