/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { PluginManager } from '../PluginManager';

vi.mock('../../api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api-client')>()),
  useAPIClient: () => ({}),
  useRequest: () => ({
    data: { data: [{ name: 'example', displayName: 'Example', updatable: true, isCompatible: true }] },
    loading: false,
  }),
}));

it('keeps enable controls visible and hides add and update actions for updatable plugins', () => {
  render(
    <MemoryRouter>
      <PluginManager />
    </MemoryRouter>,
  );

  const card = screen.getByRole('button', { name: 'Example' });
  expect(within(card).getByRole('switch', { name: 'enable' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Bulk enable' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Add & Update' })).not.toBeInTheDocument();
  expect(within(card).queryByText('Update')).not.toBeInTheDocument();
});
