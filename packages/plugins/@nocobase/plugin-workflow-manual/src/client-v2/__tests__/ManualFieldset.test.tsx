/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Form, Input, InputNumber } from 'antd';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { createManualForm } from '../manualForm';
import ManualFieldset from '../nodes/ManualFieldset';

const node = vi.hoisted(() => ({ config: {} }));
vi.mock('@nocobase/plugin-workflow/client-v2', () => ({
  useNodeContext: () => node,
  UsersSelect: (props) => <InputNumber aria-label="Assignee" {...props} />,
  WorkflowVariableInput: (props) => <Input {...props} />,
}));
vi.mock('@nocobase/flow-engine', () => ({
  randomId: () => 'f_notes',
  useFlowEngine: () => ({ context: { t: (key: string) => key } }),
}));

function renderEditor(config: Record<string, unknown>) {
  node.config = config;
  const save = vi.fn();
  render(
    <Form initialValues={{ config }} onFinish={save}>
      <ManualFieldset />
      <button type="submit">Save node</button>
    </Form>,
  );
  return save;
}

describe('manual node configuration', () => {
  it('saves the assignee, stable field key and final action in the workflow node config', async () => {
    const save = renderEditor({ assignees: [], mode: 0, forms: { task: createManualForm() } });
    const saveButton = screen.getByRole('button', { name: 'Save node' });
    fireEvent.click(saveButton);
    expect(await screen.findByText('Select at least one assignee')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Add assignee' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Assignee' }), { target: { value: '42' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add field' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Field title' }), { target: { value: 'Review notes' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Required' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Save temporarily' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Continue the process' }));
    fireEvent.click(saveButton);
    expect(await screen.findByText('Select an action that completes the task')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Continue the process' }));
    fireEvent.click(saveButton);
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({
        config: {
          assignees: [42],
          mode: 0,
          title: undefined,
          forms: {
            task: {
              type: 'custom',
              interfaceVersion: 2,
              fields: [{ name: 'f_notes', title: 'Review notes', type: 'string', required: true }],
              actions: [
                { key: 'continue', status: 1 },
                { key: 'save', status: 0 },
              ],
            },
          },
        },
      }),
    );
  });

  it('preserves every setting when an existing legacy node is saved', async () => {
    const config = {
      assignees: [7],
      mode: -1,
      schema: { 'x-component': 'Grid' },
      forms: { old: { type: 'create', collection: 'posts' } },
    };
    const save = renderEditor(config);
    expect(screen.queryByRole('button', { name: 'Add field' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save node' }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ config }));
  });
});
