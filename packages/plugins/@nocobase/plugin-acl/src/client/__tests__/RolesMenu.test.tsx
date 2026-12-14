/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from 'antd';
import { RolesMenu } from '../RolesMenu';
import { RolesManagerContext } from '../RolesManagerProvider';

const { duplicate, refreshAsync, data } = vi.hoisted(() => ({
  duplicate: vi.fn().mockResolvedValue({}),
  refreshAsync: vi.fn().mockResolvedValue({}),
  data: { data: [{ name: 'member', title: 'Member', default: true }] },
}));

vi.mock('@nocobase/client', () => ({
  useResourceActionContext: () => ({ data, refreshAsync }),
  useAPIClient: () => ({ resource: () => ({ duplicate }) }),
  ActionContextProvider: () => null,
  RecordProvider: () => null,
  SchemaComponent: () => null,
}));
vi.mock('../hooks/load-more-observer', () => ({ useLoadMoreObserver: () => ({ setLastItem: vi.fn() }) }));
vi.mock('../locale', () => ({
  useACLTranslation: () => ({
    t: (key: string, options?: { title: string }) => key.replace('{{title}}', options?.title ?? ''),
  }),
}));

it('opens a copy of the role from its menu and refreshes the list after submission', async () => {
  render(
    <App>
      <RolesManagerContext.Provider value={{ role: null, setRole: vi.fn() }}>
        <RolesMenu />
      </RolesManagerContext.Provider>
    </App>,
  );
  fireEvent.mouseEnter(await screen.findByLabelText('more'));
  fireEvent.click(await screen.findByText('Duplicate'));
  expect(await screen.findByLabelText('Role display name')).toHaveValue('Copy of Member');
  fireEvent.change(screen.getByLabelText('Role UID'), { target: { value: 'copy' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  await waitFor(() =>
    expect(duplicate).toHaveBeenCalledWith({
      filterByTk: 'member',
      values: { name: 'copy', title: 'Copy of Member' },
    }),
  );
  expect(refreshAsync).toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
