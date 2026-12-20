/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { RolesManagerContext, type Role } from '../../RolesManagerProvider';
import { PluginPermissions } from '../PluginPermissions';

const api = vi.hoisted(() => ({ add: vi.fn() }));
vi.mock('@nocobase/client', () => ({
  useApp: () => ({
    pluginSettingsManager: {
      getAclSnippets: () => ['pm.routes', 'pm.other', 'pm.other.tab'],
      getList: () => [
        {
          key: 'routes',
          title: 'Routes',
          aclSnippet: 'pm.routes',
          children: [
            { key: 'routes.desktop', title: 'Desktop routes', aclSnippet: 'pm.routes' },
            { key: 'routes.mobile', title: 'Mobile routes', aclSnippet: 'pm.routes' },
          ],
        },
        {
          key: 'other',
          title: 'Other',
          aclSnippet: 'pm.other',
          children: [{ key: 'other.tab', title: 'Separate tab', aclSnippet: 'pm.other.tab' }],
        },
      ],
    },
  }),
  useAPIClient: () => ({ resource: () => api }),
  useRequest: () => ({ refresh: vi.fn() }),
  useCompile: () => (value: string) => value,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

afterEach(cleanup);
it('shows one switch for tabs that all share the group permission, keeping independent tabs', async () => {
  const role = { name: 'editor', snippets: ['pm.*'] } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  expect(screen.queryByText('Desktop routes')).toBeNull();
  expect(screen.queryByText('Mobile routes')).toBeNull();
  expect(screen.queryByText('Separate tab')).not.toBeNull();
  const row = screen.getByText('Routes').closest('tr');
  fireEvent.click(within(row).getByRole('checkbox'));
  await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.routes'] }));
});
