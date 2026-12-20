/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Form } from '@formily/core';
import type { ISchemaFieldProps } from '@formily/react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { RolesManagerContext, type Role } from '../../RolesManagerProvider';
import { GeneralPermissions } from '../GeneralPermissions';

const api = vi.hoisted(() => ({ setSystemSnippet: vi.fn(), list: vi.fn(), add: vi.fn(), remove: vi.fn() }));
vi.mock('@nocobase/client', async () => {
  const { createForm } = await import('@formily/core');
  const { createSchemaField, FormProvider, FormContext, FieldContext, useFieldSchema, RecursionField } = await import(
    '@formily/react'
  );
  const SchemaField = createSchemaField({
    components: {
      FormItem: ({ children }: React.PropsWithChildren) => <>{children}</>,
      FormV2: ({ form }: { form?: Form }) => {
        const schema = useFieldSchema();
        const local = React.useMemo(() => form ?? createForm(), [form]);
        return (
          <FieldContext.Provider value={undefined}>
            <FormContext.Provider value={local}>
              <RecursionField schema={schema} onlyRenderProperties />
            </FormContext.Provider>
          </FieldContext.Provider>
        );
      },
    },
  });
  const { useRequest } = await import('ahooks');
  const pluginSettingsManager = {
    getList: () => [
      { key: 'plugin-manager', title: 'Plugin manager', aclSnippet: 'pm' },
      {
        key: 'ai',
        title: 'AI',
        aclSnippet: 'pm.ai',
        children: [{ key: 'ai.employees', title: 'AI employees', aclSnippet: 'pm.ai.employees' }],
      },
    ],
    getAclSnippets: () => ['pm', 'pm.ai', 'pm.ai.employees'],
  };
  return {
    useApp: () => ({ pluginSettingsManager }),
    useCompile: () => (title: string) => title,
    useRequest,
    useAPIClient: () => ({ resource: () => api }),
    SchemaComponent: ({ schema, ...props }: ISchemaFieldProps) => {
      const form = React.useMemo(() => createForm(), []);
      // Match SchemaComponent's named root so a new schema name remounts its fields.
      return (
        <FormProvider form={form}>
          <SchemaField {...props} schema={{ properties: { [schema.name]: schema } }} />
        </FormProvider>
      );
    },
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

function Editor({ initial = role }: { initial?: Role }) {
  const [current, setRole] = React.useState(initial);
  return view(setRole, current);
}

function installSwitch() {
  return screen.getByRole('checkbox', { name: 'Allows to install, activate, disable plugins' });
}

function rowCheckbox(name: string) {
  return within(screen.getByRole('row', { name })).getByRole('checkbox');
}

function delayResponse(method: typeof api.list, snippets: string[]) {
  let release: () => void;
  method.mockReturnValueOnce(
    new Promise((resolve) => {
      release = () => resolve({ data: { data: snippets } });
    }),
  );
  return () => release();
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
      expect(installSwitch()).not.toBeChecked();
      fireEvent.click(within(screen.getByRole('columnheader', { name: 'Accessible' })).getByRole('checkbox'));

      await waitFor(() => expect(setRole).toHaveBeenCalledWith({ ...role, snippets: saved }));
      rerender(view(setRole, setRole.mock.calls[0][0]));
      expect(installSwitch()).toHaveProperty('checked', granted);
      expect(api.remove).toHaveBeenCalledWith({ values: ['!pm', '!pm.ai', '!pm.ai.employees'] });
      expect(api.setSystemSnippet).not.toHaveBeenCalled();
    },
  );

  it('keeps the install switch in sync when denying the plugin manager row', async () => {
    api.list.mockResolvedValueOnce({ data: { data: [...role.snippets, '!pm'] } });
    render(<Editor />);
    fireEvent.click(rowCheckbox('Plugin manager'));
    await waitFor(() => expect(installSwitch()).not.toBeChecked());
    expect(api.add).toHaveBeenCalledWith({ values: ['!pm'] });
    expect(api.setSystemSnippet).not.toHaveBeenCalled();
  });

  it('keeps a group collapsed when another permission is saved', async () => {
    api.list.mockResolvedValueOnce({ data: { data: [...role.snippets, '!pm'] } });
    render(<Editor />);
    fireEvent.click(screen.getByRole('button', { expanded: true }));
    fireEvent.click(rowCheckbox('Plugin manager'));
    await waitFor(() => expect(installSwitch()).not.toBeChecked());
    expect(screen.getByRole('button', { expanded: false })).toBeInTheDocument();
  });

  it('refreshes the same role after both overlapping plugin edits finish', async () => {
    let finish: () => void;
    api.remove.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const saved = [...role.snippets, '!pm.ai.employees'];
    api.list
      .mockResolvedValueOnce({ data: { data: [...saved, '!pm'] } })
      .mockResolvedValueOnce({ data: { data: saved } });
    render(<Editor initial={{ ...role, snippets: [...role.snippets, '!pm'] }} />);
    fireEvent.click(rowCheckbox('AI employees'));
    fireEvent.click(rowCheckbox('Plugin manager'));
    await waitFor(() => expect(rowCheckbox('AI employees')).not.toBeChecked());
    expect(rowCheckbox('Plugin manager')).not.toBeChecked();
    await act(async () => finish());
    expect(rowCheckbox('Plugin manager')).toBeChecked();
    expect(installSwitch()).toBeChecked();
    expect(rowCheckbox('AI employees')).not.toBeChecked();
    expect(api.setSystemSnippet).not.toHaveBeenCalled();
  });

  it('keeps the latest table edit when an earlier switch response arrives late', async () => {
    let finish: () => void;
    const first = [...role.snippets.filter((key) => key !== 'ui.*'), '!ui.*'];
    api.setSystemSnippet.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve({ data: { data: first } });
        }),
    );
    api.list.mockResolvedValueOnce({ data: { data: [...first, '!pm'] } });
    render(<Editor />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Allows to configure interface' }));
    await waitFor(() => expect(api.setSystemSnippet).toHaveBeenCalledTimes(1));
    await act(async () => {
      fireEvent.click(rowCheckbox('Plugin manager'));
    });
    expect(api.add).toHaveBeenCalledWith({ values: ['!pm'] });
    await act(async () => finish());
    expect(screen.getByRole('checkbox', { name: 'Allows to configure interface' })).not.toBeChecked();
    expect(installSwitch()).not.toBeChecked();
    expect(rowCheckbox('Plugin manager')).not.toBeChecked();
  });

  it('hides and restores the plugin table without resetting exclusions', async () => {
    const initial = { ...role, snippets: [...role.snippets, '!pm.ai.employees'] };
    const off = [...initial.snippets.filter((key) => key !== 'pm.*'), '!pm.*'];
    api.setSystemSnippet
      .mockResolvedValueOnce({ data: { data: off } })
      .mockResolvedValueOnce({ data: { data: initial.snippets } });
    render(<Editor initial={initial} />);
    const toggle = () => fireEvent.click(screen.getByRole('checkbox', { name: 'Allows to configure plugins' }));
    toggle();
    await waitFor(() => expect(screen.queryByRole('table')).toBeNull());
    toggle();
    expect(within(await screen.findByRole('row', { name: 'AI employees' })).getByRole('checkbox')).not.toBeChecked();
    expect(api.remove).not.toHaveBeenCalled();
    expect(api.add).not.toHaveBeenCalled();
  });

  it.each([false, true])('discards a table refresh after switching roles (switch back = %s)', async (switchBack) => {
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
    if (switchBack) rerender(view(setRole));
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

  it.each([true, false])(
    'keeps the last pm choice (%s) after reopening a role during a table read',
    async (enabled) => {
      const saved = (allowed: boolean) => ['ui.*', 'pm.*', '!pm.custom', '!pm.ai.employees', allowed ? 'pm' : '!pm'];
      let stored = saved(enabled);
      const release = delayResponse(api.list, stored);
      api.setSystemSnippet.mockImplementation(async ({ values }) => {
        stored = saved(values.enabled);
        return { data: { data: stored } };
      });
      const setRole = vi.fn();
      const { rerender } = render(view(setRole, { ...role, snippets: stored.filter((s) => s !== '!pm.ai.employees') }));
      fireEvent.click(rowCheckbox('AI employees'));
      await waitFor(() => expect(api.list).toHaveBeenCalledTimes(1));
      await act(async () => {
        fireEvent.click(installSwitch());
      });
      expect(stored).toEqual(saved(!enabled));

      rerender(view(setRole, { ...role, name: 'other' }));
      rerender(view(setRole, { ...role, snippets: stored }));
      fireEvent.click(installSwitch());
      await waitFor(() => expect(stored).toEqual(saved(enabled)));
      await act(async () => release());
      expect(api.setSystemSnippet).toHaveBeenCalledTimes(2);
      expect(setRole).toHaveBeenLastCalledWith({ ...role, snippets: saved(enabled) });
    },
  );

  it.each([true, false])('keeps pending switches in order across role changes (edit on return = %s)', async (edit) => {
    const first = ['!ui.*', 'pm', 'pm.*', '!pm.custom'];
    const second = ['!ui.*', '!pm', 'pm.*', '!pm.custom'];
    const release = delayResponse(api.setSystemSnippet, first);
    api.setSystemSnippet.mockImplementation(async ({ values }) => ({
      data: { data: values.enabled ? first : second },
    }));
    api.list.mockResolvedValue({ data: { data: second } });
    const setRole = vi.fn();
    const { rerender } = render(view(setRole));
    fireEvent.click(screen.getAllByRole('checkbox')[0]);
    fireEvent.click(installSwitch());
    rerender(view(setRole, { ...role, name: 'other', snippets: first }));
    fireEvent.click(installSwitch());
    await waitFor(() => expect(setRole).toHaveBeenCalledWith({ ...role, name: 'other', snippets: second }));

    rerender(view(setRole, { ...role, snippets: first }));
    if (edit) {
      fireEvent.click(installSwitch());
      await waitFor(() => expect(installSwitch()).not.toBeChecked());
      fireEvent.click(installSwitch());
      await waitFor(() => expect(installSwitch()).toBeChecked());
      expect(api.setSystemSnippet).toHaveBeenCalledTimes(2);
    }
    await act(async () => release());
    const switches = api.setSystemSnippet.mock.calls.map(([p]) => [p.filterByTk, p.values.snippet, p.values.enabled]);
    expect(switches.slice(0, 3)).toEqual([
      ['editor', 'ui.*', false],
      ['other', 'pm', false],
      ['editor', 'pm', false],
    ]);
    expect(switches.slice(3)).toEqual(
      edit
        ? [
            ['editor', 'pm', false],
            ['editor', 'pm', true],
          ]
        : [],
    );
    expect(setRole).toHaveBeenLastCalledWith({ ...role, snippets: edit ? first : second });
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
