/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App } from 'antd';
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ListParams } from '../../api';
import SqlListPage from '../SqlListPage';

let queries: string[];

vi.mock('../../locale', () => ({ useT: () => (key: string) => key, useTitle: () => (label: string) => label }));
vi.mock('../../components/SqlDrawer', () => ({ SqlDrawer: () => null }));
vi.mock('../../api', () => ({
  useSqlApi: () => ({
    options: async () => ({ canEdit: true, dataSources: [], roles: [] }),
    list: async ({ search, page, pageSize }: ListParams) => {
      const matches = queries.filter((uid) => !search || uid === search);
      const items = matches
        .slice((page - 1) * pageSize, page * pageSize)
        .map((uid) => ({ uid, sql: 'select 1', roles: [], isChart: false }));
      return { items, total: matches.length };
    },
    destroy: async (uids: string[]) => {
      queries = queries.filter((uid) => !uids.includes(uid));
    },
  }),
}));

afterEach(cleanup);

it('clears the bulk delete selection when the search changes', async () => {
  queries = ['april', 'may'];
  const { container } = render(
    <App>
      <SqlListPage />
    </App>,
  );
  const checkbox = (uid: string) => within(screen.getByRole('row', { name: new RegExp(uid) })).getByRole('checkbox');
  await screen.findByText('april');
  const remove = container.querySelector('.anticon-delete').closest('button');
  await waitFor(() => expect(checkbox('april')).toBeEnabled());
  fireEvent.click(checkbox('april'));
  expect(remove).toBeEnabled();

  const search = screen.getByLabelText('Search title, UID or SQL');
  fireEvent.change(search, { target: { value: 'may' } });
  fireEvent.keyDown(search, { key: 'Enter', code: 'Enter', keyCode: 13 });
  await waitFor(() => expect(screen.queryByText('april')).toBeNull());
  expect(checkbox('may')).not.toBeChecked();
  expect(remove).toBeDisabled();
});

it('loads the previous page after deleting the only query on the last page', async () => {
  queries = Array.from({ length: 21 }, (_, i) => `report-${i + 1}`);
  render(
    <App>
      <SqlListPage />
    </App>,
  );
  fireEvent.click(await screen.findByTitle('2'));
  const last = await screen.findByRole('row', { name: /report-21/ });
  fireEvent.click(within(last).getByRole('button', { name: 'Delete' }));
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
  await screen.findByText('report-1');
  expect(screen.getByText('report-20')).toBeVisible();
  expect(screen.queryByText('report-21')).toBeNull();
});
