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

const api = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn() }));
const settings = vi.hoisted(() => ({ getList: vi.fn(), getAclSnippets: vi.fn() }));
vi.mock('@nocobase/client', () => ({
  useApp: () => ({ pluginSettingsManager: settings }),
  useAPIClient: () => ({ resource: () => api }),
  useRequest: () => ({ refresh: vi.fn() }),
  useCompile: () => (value: string) => value,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function renderTable(snippets: string[], registered = ['pm', 'pm.mobile']) {
  settings.getAclSnippets.mockReturnValue(registered);
  settings.getList.mockReturnValue(registered.map((key) => ({ key, title: key, aclSnippet: key })));
  const role = { name: 'editor', snippets } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
  return within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox');
}

const savedExclusions = ['!pm.mobile-client', '!pm.mobile-client.interface', '!pm.mobile-client.app'];

it.each([
  { name: 'only unregistered exclusions', rules: ['pm', ...savedExclusions], checked: true },
  { name: 'plugin manager disabled', rules: ['!pm'], checked: false },
  { name: 'plugin manager excluded by its row', rules: ['pm', '!pm', ...savedExclusions], checked: false },
  { name: 'mobile disabled', rules: ['pm', '!pm.mobile', ...savedExclusions], checked: false },
])('uses registered permissions for Select all with $name', async ({ rules, checked }) => {
  const all = renderTable(['pm.*', ...rules]);
  expect(all).toHaveProperty('checked', checked);
  fireEvent.click(all);
  await waitFor(() => expect(checked ? api.add : api.remove).toHaveBeenCalledWith({ values: ['!pm', '!pm.mobile'] }));
});

it('counts a saved exclusion again when its plugin is registered', async () => {
  const all = renderTable(['pm.*', 'pm', ...savedExclusions], ['pm', 'pm.mobile', 'pm.mobile-client']);
  expect(all).toHaveProperty('checked', false);
  fireEvent.click(all);
  await waitFor(() => expect(api.remove).toHaveBeenCalledWith({ values: ['!pm', '!pm.mobile', '!pm.mobile-client'] }));
});

it('requires the system permission even if no registered entry is excluded', () => {
  expect(renderTable(['!pm.*', 'pm'])).toHaveProperty('checked', false);
});
