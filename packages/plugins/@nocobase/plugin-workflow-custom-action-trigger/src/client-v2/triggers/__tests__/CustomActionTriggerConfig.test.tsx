/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { FlowEngine, FlowEngineProvider } from '@nocobase/flow-engine';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Form, type FormInstance } from 'antd';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONTEXT_TYPE } from '../../../common/constants';
import { CustomActionTriggerConfig, CustomActionTriggerPresetConfig } from '../CustomActionTriggerConfig';

function renderForm(preset = false) {
  const engine = new FlowEngine();
  const t = vi.fn((key: string, options?: { ns?: string }) => (options?.ns === 'client' ? `client:${key}` : key));
  engine.context.defineProperty('i18n', { value: { t } });
  const list = vi.fn().mockResolvedValue({
    data: {
      data: [
        { name: 'member', title: 'Member' },
        { name: 'reviewer', title: 'Reviewer' },
      ],
    },
  });
  const resource = vi.fn(() => ({ list }));
  engine.context.defineProperty('api', { value: { resource } });
  const onValuesChange = vi.fn();
  const form = React.createRef<FormInstance>();
  render(
    <FlowEngineProvider engine={engine}>
      <Form ref={form} onValuesChange={onValuesChange}>
        {preset ? <CustomActionTriggerPresetConfig /> : <CustomActionTriggerConfig />}
      </Form>
    </FlowEngineProvider>,
  );
  if (!preset) {
    act(() => {
      form.current.setFieldsValue({
        config: { type: CONTEXT_TYPE.SINGLE_RECORD, collection: 'posts', triggerRoles: ['member'] },
      });
    });
  }
  return { resource, list, onValuesChange, form, t };
}

vi.mock('@nocobase/plugin-workflow/client-v2', () => ({
  AppendsSelect: () => <div data-testid="appends-select" />,
  CollectionCascader: () => <div data-testid="collection-cascader" />,
}));

describe('CustomActionTriggerConfig', () => {
  const originalUrl = window.location.href;

  beforeEach(() => {
    vi.stubGlobal('__nocobase_modern_client_prefix__', 'v');
    vi.stubGlobal('__nocobase_public_path__', '/v/');
    window.history.replaceState(null, '', '/v/admin/workflow/workflows/1');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', originalUrl);
  });

  it.each([true, false])('keeps the role picker out of the legacy form (preset = %s)', async (preset) => {
    vi.stubGlobal('__nocobase_public_path__', '/');
    window.history.replaceState(null, '', '/admin/settings/workflow/workflows/1');
    const { resource, form } = renderForm(preset);
    expect(screen.queryByText('Allowed roles')).not.toBeInTheDocument();
    expect(resource).not.toHaveBeenCalled();
    await act(async () => {
      const { config } = await form.current.validateFields();
      expect(config.triggerRoles).toEqual(preset ? undefined : ['member']);
    });
  });

  it('uses the core client namespace for the collection field label', async () => {
    renderForm();

    expect(await screen.findByText('client:Collection')).toBeInTheDocument();
  });

  it('stores role names when creating a global trigger', async () => {
    const { resource, list, onValuesChange, t } = renderForm(true);
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Allowed roles' }));
    fireEvent.click(await screen.findByText('Reviewer'));
    expect(t.mock.calls.map(([key]) => key)).not.toContain('Reviewer');
    expect(resource).toHaveBeenCalledWith('roles');
    expect(list).toHaveBeenCalledWith({ fields: ['name', 'title'], paginate: false });
    expect(onValuesChange.mock.calls.at(-1)[0]).toEqual({ config: { triggerRoles: ['reviewer'] } });
  });

  it('shows existing roles by title and allows multiple selections on a record trigger', async () => {
    const { onValuesChange } = renderForm();
    expect(await screen.findByText('Member')).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Allowed roles' }));
    fireEvent.click(await screen.findByText('Reviewer'));
    expect(onValuesChange.mock.calls.at(-1)[0]).toEqual({ config: { triggerRoles: ['member', 'reviewer'] } });
  });
});
