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
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RolesManagerContext } from '../../RolesManagerProvider';
import { PluginPermissions } from '../PluginPermissions';

const state = vi.hoisted(() => ({ snippets: [] as string[] }));

vi.mock('@nocobase/client', () => ({
  useApp: () => ({
    pluginManager: { get: (name: string) => name === '@nocobase/plugin-ui-layout' },
    pluginSettingsManager: {
      getList: () => [
        { key: 'plugin-manager', title: 'Plugin manager', aclSnippet: 'pm' },
        {
          key: 'users-permissions',
          title: 'Users & Permissions',
          aclSnippet: 'pm.users-permissions',
          children: [
            { key: 'users', title: 'Users', aclSnippet: 'pm.users' },
            { key: 'roles', title: 'Roles', aclSnippet: 'pm.acl.roles' },
          ],
        },
      ],
    },
  }),
  useCompile: () => (value: string) => value,
  useAPIClient: () => ({
    resource: () => ({
      list: async () => ({ data: { data: state.snippets } }),
      setPluginPermissions: async ({ values }: { values: { add: string[]; remove: string[] } }) => {
        state.snippets = [...state.snippets.filter((s) => !values.remove.includes(s)), ...values.add];
      },
    }),
  }),
}));

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('classic plugin permissions', () => {
  afterEach(cleanup);

  it('links independent child snippets and preserves the separate system permissions and unknown entries', async () => {
    const initial = ['pm.*', '!pm', '!pm.v2-only'];
    const unregistered = ['!pm.user-data-sync', '!pm.departments', '!pm.spaces.configuration'];
    state.snippets = [...initial, '!pm.users-permissions'];
    const setRole = vi.fn();
    const role = {
      name: 'editor',
      title: 'Editor',
      snippets: state.snippets,
      createdAt: '',
      updatedAt: '',
      description: '',
      strategy: { actions: [] },
      default: false,
      hidden: false,
      allowConfigure: false,
      allowNewMenu: false,
    };
    render(
      <RolesManagerContext.Provider value={{ role, setRole }}>
        <PluginPermissions />
      </RolesManagerContext.Provider>,
    );
    const checkbox = (name: string) => within(screen.getByRole('row', { name })).getByRole('checkbox');
    const all = screen.getByRole('checkbox', { name: 'Accessible' });
    await waitFor(() => expect(all).toBeEnabled());
    expect(checkbox('Plugin manager')).toBeDisabled();
    expect(checkbox('Mobile')).toBeChecked();
    fireEvent.click(checkbox('Mobile'));
    await waitFor(() => expect(checkbox('Mobile')).not.toBeChecked());
    expect(state.snippets).toContain('!pm.mobile');
    fireEvent.click(checkbox('Mobile'));
    await waitFor(() => expect(checkbox('Mobile')).toBeChecked());
    expect(state.snippets).not.toContain('!pm.mobile');
    expect(checkbox('Users')).not.toBeChecked();
    fireEvent.click(checkbox('Users'));
    await waitFor(() => expect(checkbox('Users')).toBeChecked());
    expect(checkbox('Roles')).not.toBeChecked();
    expect(setRole).toHaveBeenLastCalledWith({ ...role, snippets: [...initial, '!pm.acl.roles', ...unregistered] });
    expect(all).toBePartiallyChecked();
    fireEvent.click(checkbox('Users'));
    await waitFor(() => expect(checkbox('Users')).not.toBeChecked());
    expect(state.snippets).toContain('!pm.users-permissions');
    fireEvent.click(all);
    await waitFor(() => expect(all).toBeChecked());
    expect(state.snippets).toEqual([...initial, ...unregistered]);
    expect(checkbox('Users')).toBeChecked();
    expect(checkbox('Roles')).toBeChecked();
  });
});
