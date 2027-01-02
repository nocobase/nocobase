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
const destroy = vi.fn(async (uids: string[]) => {
  queries = queries.filter((uid) => !uids.includes(uid));
});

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
    destroy,
  }),
}));

afterEach(() => {
  cleanup();
  destroy.mockClear();
});

async function respondToDelete(action: 'Delete' | 'Cancel') {
  const dialog = within(await screen.findByRole('dialog'));
  const warning = await dialog.findByText(/SQL manager does not check for references/);
  await waitFor(() => expect(warning).toBeVisible());
  expect(warning).toHaveTextContent(/removes role grants/);
  expect(warning).toHaveTextContent(/remaining calls to fail/);
  fireEvent.click(dialog.getByRole('button', { name: action }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
}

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
  await respondToDelete('Delete');
  await waitFor(() => expect(screen.getByText('SQL deleted')).toBeVisible());
  expect(destroy).toHaveBeenCalledWith(['report-21']);
  expect(screen.getByText(/Update any blocks or scripts/)).toBeVisible();
  await screen.findByText('report-1');
  expect(screen.getByText('report-20')).toBeVisible();
  expect(screen.queryByText('report-21')).toBeNull();
});

it('shows the deletion warning only after a successful bulk deletion', async () => {
  queries = ['april', 'may'];
  const { container } = render(
    <App>
      <SqlListPage />
    </App>,
  );
  await screen.findByText('april');
  const selectAll = screen.getAllByRole('checkbox')[0];
  await waitFor(() => expect(selectAll).toBeEnabled());
  fireEvent.click(selectAll);
  const remove = container.querySelector('.anticon-delete').closest('button');
  fireEvent.click(remove);
  await respondToDelete('Cancel');
  expect(destroy).not.toHaveBeenCalled();
  expect(screen.queryByText('SQL deleted')).toBeNull();

  destroy.mockRejectedValueOnce(new Error('Delete failed'));
  fireEvent.click(remove);
  await respondToDelete('Delete');
  expect(destroy).toHaveBeenCalledWith(['april', 'may']);
  expect(screen.queryByText('SQL deleted')).toBeNull();
  expect(selectAll).toBeChecked();

  fireEvent.click(remove);
  await respondToDelete('Delete');
  await waitFor(() => expect(screen.getByText('SQL deleted')).toBeVisible());
  expect(screen.getAllByText(/Update any blocks or scripts/)).toHaveLength(1);
  expect(queries).toEqual([]);
});
