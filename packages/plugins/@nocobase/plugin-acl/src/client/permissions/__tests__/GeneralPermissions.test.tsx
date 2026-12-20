/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Form } from '@formily/core';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { RolesManagerContext, type Role } from '../../RolesManagerProvider';
import { GeneralPermissions } from '../GeneralPermissions';

const api = vi.hoisted(() => ({ setSystemSnippet: vi.fn(), list: vi.fn(), add: vi.fn(), remove: vi.fn() }));
vi.mock('@nocobase/client', async () => {
  const { Field, FormProvider } = await import('@formily/react');
  const { useRequest } = await import('ahooks');
  const pluginSettingsManager = {
    getList: () => [{ key: 'plugin-manager', title: 'Plugin manager', aclSnippet: 'pm' }],
    getAclSnippets: () => ['pm'],
  };
  return {
    useApp: () => ({ pluginSettingsManager }),
    useCompile: () => (title: string) => title,
    useRequest,
    useAPIClient: () => ({ resource: () => api }),
    SchemaComponent: ({
      schema,
      components,
      scope,
    }: {
      schema: { properties: { general: { 'x-component-props': { form: Form } } } };
      components: { SnippetCheckboxGroup: React.ComponentType; PluginPermissions: React.ComponentType };
      scope: { pm: boolean };
    }) => (
      <FormProvider form={schema.properties.general['x-component-props'].form}>
        <Field name="snippets" component={[components.SnippetCheckboxGroup]} />
        {scope.pm && <components.PluginPermissions />}
      </FormProvider>
    ),
  };
});
vi.mock('../StrategyActions', () => ({ StrategyActions: () => null }));
vi.mock('../../locale', () => ({ useACLTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const role: Role = {
  name: 'editor',
  title: 'Editor',
  snippets: ['ui.*', 'pm', 'pm.*', '!pm.custom'],
  createdAt: '',
  updatedAt: '',
  description: '',
  strategy: { actions: [] },
  default: false,
  hidden: false,
  allowConfigure: false,
  allowNewMenu: false,
};
function view(setRole: (next: Role) => void, current = role) {
  return (
    <RolesManagerContext.Provider value={{ role: current, setRole }}>
      <GeneralPermissions />
    </RolesManagerContext.Provider>
  );
}

describe('classic system permissions', () => {
  afterEach(() => {
    cleanup();
    Object.values(api).forEach((method) => method.mockReset());
  });

  it.each([true, false])(
    'refreshes the install switch after Select all with a prior pm grant = %s',
    async (granted) => {
      const saved = ['ui.*', 'pm.*', '!pm.custom', ...(granted ? ['pm'] : [])];
      api.list.mockResolvedValueOnce({ data: { data: saved } });
      const setRole = vi.fn();
      const { rerender } = render(view(setRole, { ...role, snippets: [...saved, '!pm'] }));
      const install = () => screen.getByRole('checkbox', { name: 'Allows to install, activate, disable plugins' });
      expect(install()).not.toBeChecked();
      fireEvent.click(within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox'));

      await waitFor(() => expect(setRole).toHaveBeenCalledWith({ ...role, snippets: saved }));
      rerender(view(setRole, setRole.mock.calls[0][0]));
      expect(install()).toHaveProperty('checked', granted);
      expect(api.remove).toHaveBeenCalledWith({ values: ['!pm'] });
      expect(api.setSystemSnippet).not.toHaveBeenCalled();
    },
  );

  it('keeps the install switch in sync when denying the plugin manager row', async () => {
    api.list.mockResolvedValueOnce({ data: { data: [...role.snippets, '!pm'] } });
    function Editor() {
      const [current, setRole] = React.useState(role);
      return view(setRole, current);
    }
    render(<Editor />);
    fireEvent.click(within(screen.getByRole('row', { name: 'Plugin manager' })).getByRole('checkbox'));
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Allows to install, activate, disable plugins' })).not.toBeChecked(),
    );
    expect(api.add).toHaveBeenCalledWith({ values: ['!pm'] });
    expect(api.setSystemSnippet).not.toHaveBeenCalled();
  });

  it('ignores a plugin table refresh that finishes after switching roles', async () => {
    let finish: () => void;
    api.list.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ data: { data: [...role.snippets, '!pm'] } });
        }),
    );
    const setRole = vi.fn();
    const { rerender } = render(view(setRole));
    fireEvent.click(within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox'));
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(1));
    rerender(view(setRole, { ...role, name: 'other' }));
    await act(async () => finish());
    expect(setRole).not.toHaveBeenCalled();
  });

  it.each(['close', 'switch roles'])('skips the plugin refresh on %s during a write', async (action) => {
    let finish: () => void;
    api.add.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    api.list.mockResolvedValueOnce({ data: { data: [...role.snippets, '!pm'] } });
    const setRole = vi.fn();
    const { unmount, rerender } = render(view(setRole));
    fireEvent.click(within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox'));
    if (action === 'close') {
      unmount();
    } else {
      rerender(view(setRole, { ...role, name: 'other' }));
    }
    await act(async () => finish());
    expect(setRole).not.toHaveBeenCalled();
    expect(api.list).not.toHaveBeenCalled();
  });

  it('saves each switch in order when the first response is delayed', async () => {
    let finish: () => void;
    const first = ['!ui.*', 'pm', 'pm.*', '!pm.custom'];
    const last = ['!ui.*', '!pm', 'pm.*', '!pm.custom'];
    api.setSystemSnippet
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = () => resolve({ data: { data: first } });
          }),
      )
      .mockResolvedValueOnce({ data: { data: last } });
    const setRole = vi.fn();
    render(view(setRole));
    const [configure, install] = screen.getAllByRole('checkbox');
    fireEvent.click(configure);
    await waitFor(() => expect(configure).not.toBeChecked());
    fireEvent.click(install);
    await waitFor(() => expect(install).not.toBeChecked());
    expect(api.setSystemSnippet).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(setRole).toHaveBeenLastCalledWith({ ...role, snippets: last }));
    expect(api.setSystemSnippet.mock.calls.map(([params]) => params.values)).toEqual([
      { snippet: 'ui.*', enabled: false },
      { snippet: 'pm', enabled: false },
    ]);
  });

  it('does not apply a delayed response to another role', async () => {
    let finish: () => void;
    api.setSystemSnippet.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ data: { data: ['!ui.*'] } });
        }),
    );
    const setRole = vi.fn();
    const { rerender } = render(view(setRole));
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    await waitFor(() => expect(api.setSystemSnippet).toHaveBeenCalledTimes(1));
    rerender(view(setRole, { ...role, name: 'other' }));
    await act(async () => finish());
    expect(setRole).not.toHaveBeenCalled();
    expect(screen.getAllByRole('checkbox')[0]).toBeChecked();
  });

  it('reloads the persisted permissions after a failed write', async () => {
    api.setSystemSnippet.mockRejectedValueOnce(new Error('failed'));
    api.list.mockResolvedValue({ data: { data: role.snippets } });
    const setRole = vi.fn();
    render(view(setRole));
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    await waitFor(() => expect(setRole).toHaveBeenCalledWith(role));
  });
});
