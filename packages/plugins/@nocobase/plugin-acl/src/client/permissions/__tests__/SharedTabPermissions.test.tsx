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

const desktop = { key: 'routes.desktop', title: 'Desktop routes', aclSnippet: 'pm.routes' };
const mobile = { key: 'routes.mobile', title: 'Mobile routes', aclSnippet: 'pm.routes' };
const templates = [
  { key: 'ui-templates.block', title: 'Block templates', aclSnippet: 'pm.ui-templates.templates' },
  { key: 'ui-templates.popup', title: 'Popup templates', aclSnippet: 'pm.ui-templates.templates' },
];

function renderPermissions(routeTabs = [desktop, mobile], templateTabs = templates, snippets = ['pm.*']) {
  const groups = [
    { key: 'routes', title: 'Routes', aclSnippet: 'pm.routes', children: routeTabs },
    { key: 'ui-templates', title: 'UI templates', aclSnippet: 'pm.ui-templates.templates', children: templateTabs },
  ];
  settings.getList.mockReturnValue(groups);
  settings.getAclSnippets.mockReturnValue(
    groups.flatMap((group) => [group.aclSnippet, ...group.children.map((tab) => tab.aclSnippet)]),
  );
  const role = { name: 'editor', snippets } as Role;
  render(
    <RolesManagerContext.Provider value={{ role, setRole: vi.fn() }}>
      <PluginPermissions active />
    </RolesManagerContext.Provider>,
  );
}

function checkbox(title: string) {
  return within(screen.getByText(title).closest('tr')).getByRole('checkbox');
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it.each([true, false])('uses one Routes switch with mobile enabled = %s', async (enabled) => {
  renderPermissions(enabled ? [desktop, mobile] : [desktop]);
  expect(screen.queryByText('Desktop routes')).toBeNull();
  expect(screen.queryByText('Mobile routes')).toBeNull();
  fireEvent.click(checkbox('Routes'));
  await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.routes'] }));
});

it.each([true, false])('folds shared UI template tabs with Classic templates enabled = %s', async (enabled) => {
  const legacy = [
    { key: 'ui-templates.reference-v1', title: 'Reference template (v1)', aclSnippet: 'pm.ui-templates.reference-v1' },
    { key: 'ui-templates.inherited-v1', title: 'Inherited template (v1)', aclSnippet: 'pm.ui-templates.inherited-v1' },
  ];
  renderPermissions([desktop, mobile], enabled ? [...templates, ...legacy] : templates, [
    'pm.*',
    '!pm.routes',
    '!pm.ui-templates.templates',
  ]);
  expect(checkbox('UI templates')).not.toBeChecked();
  expect(screen.queryByText('Block templates')).toBeNull();
  expect(screen.queryByText('Popup templates')).toBeNull();
  if (enabled) {
    for (const tab of legacy) expect(checkbox(tab.title)).toHaveProperty('checked', true);
  }
  fireEvent.click(checkbox('Routes'));
  await waitFor(() => expect(api.remove).toHaveBeenCalledWith({ values: ['!pm.routes'] }));
  if (enabled) {
    fireEvent.click(checkbox(legacy[0].title));
    await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.ui-templates.reference-v1'] }));
  }
  fireEvent.click(checkbox('UI templates'));
  const values = enabled ? legacy.map((tab) => '!' + tab.aclSnippet) : [];
  await waitFor(() =>
    expect(api.remove).toHaveBeenLastCalledWith({ values: [...values, '!pm.ui-templates.templates'] }),
  );
});

it('keeps an independently authorized route tab editable', async () => {
  const extra = { key: 'routes.extra', title: 'Extra routes', aclSnippet: 'pm.routes.extra' };
  renderPermissions([desktop, extra]);
  fireEvent.click(checkbox(extra.title));
  await waitFor(() => expect(api.add).toHaveBeenCalledWith({ values: ['!pm.routes.extra'] }));
});
