/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { RolesManagerContext, type Role } from '../../RolesManagerProvider';
import { PluginPermissions } from '../PluginPermissions';

const api = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn() }));
vi.mock('@nocobase/client', () => ({
  useApp: () => ({
    pluginSettingsManager: {
      getAclSnippets: () => ['pm.mobile'],
      getList: () => [{ key: 'mobile', title: 'Mobile', aclSnippet: 'pm.mobile' }],
    },
  }),
  useAPIClient: () => ({ resource: () => api }),
  useRequest: () => ({ refresh: vi.fn() }),
  useCompile: () => (value: string) => value,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

afterEach(cleanup);
it.each([true, false])('ignores retired mobile-client exclusions when mobile is enabled = %s', async (enabled) => {
  const snippets = ['pm.*', '!pm.mobile-client', '!pm.mobile-client.interface', '!pm.mobile-client.app'];
  if (!enabled) snippets.push('!pm.mobile');
  const role = { name: 'editor', snippets } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  const [all, mobile] = screen.getAllByRole('checkbox') as HTMLInputElement[];
  expect(all.checked).toBe(enabled);
  expect(mobile.checked).toBe(enabled);
  fireEvent.click(all);
  await waitFor(() => expect(enabled ? api.add : api.remove).toHaveBeenCalledWith({ values: ['!pm.mobile'] }));
});
