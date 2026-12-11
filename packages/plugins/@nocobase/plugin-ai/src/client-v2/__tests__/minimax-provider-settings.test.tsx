/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Form, Input } from 'antd';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getBuiltinLLMProviderModelOptionFields } from '../llm-providers';
import { MiniMaxProviderSettingsForm, OptionsFields } from '../llm-providers/forms';

vi.mock('../locale', () => ({
  useT: () => (key: string) => key,
}));

vi.mock('@nocobase/client-v2', () => ({
  EnvVariableInput: () => <input />,
}));

describe('MiniMax provider settings', () => {
  it('shows the regional endpoints and the alternative Messages configuration', () => {
    render(
      <Form>
        <MiniMaxProviderSettingsForm />
      </Form>,
    );
    for (const url of ['https://api.minimax.io', 'https://api.minimaxi.com']) {
      expect(screen.getByText(url + '/v1')).toBeTruthy();
      expect(screen.getByText(url + '/anthropic')).toBeTruthy();
    }
    expect(screen.getByText(/add MiniMax-M3.1-Flash, MiniMax-M4, and MiniMax-M3/)).toBeTruthy();
  });

  it.each([false, true])('updates the model controls when the selection changes (workflow: %s)', async (workflow) => {
    const modelField = workflow ? ['config', 'model'] : ['model'];
    const fields = getBuiltinLLMProviderModelOptionFields('minimax');
    const initial = workflow ? { config: { model: 'MiniMax-M4' } } : { model: 'MiniMax-M4' };
    render(
      <Form initialValues={initial}>
        <Form.Item label="Model" name={modelField}>
          <Input />
        </Form.Item>
        <OptionsFields fields={fields} namePrefix={workflow ? ['config'] : ['options']} modelField={modelField} />
      </Form>,
    );
    expect(await screen.findByLabelText('Reasoning effort')).toBeTruthy();
    expect(screen.queryByLabelText('Thinking mode')).toBeNull();
    expect(screen.queryByLabelText('Service tier')).toBeNull();

    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'MiniMax-M3' } });
    expect(await screen.findByLabelText('Thinking mode')).toBeTruthy();
    expect(screen.getByLabelText('Service tier')).toBeTruthy();
    expect(screen.queryByLabelText('Reasoning effort')).toBeNull();

    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'custom' } });
    await waitFor(() => expect(screen.queryByLabelText('Thinking mode')).toBeNull());
    expect(screen.queryByLabelText('Service tier')).toBeNull();
    expect(screen.queryByLabelText('Reasoning effort')).toBeNull();
  });
});
