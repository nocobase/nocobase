/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine } from '@nocobase/flow-engine';
import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { Form, Input } from 'antd';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { FilterFormBlockModel } from '../FilterFormBlockModel';

function setup() {
  const engine = new FlowEngine();
  engine.registerModels({ FilterFormBlockModel });
  const model = engine.createModel<FilterFormBlockModel>({
    uid: 'filter',
    use: 'FilterFormBlockModel',
    stepParams: {
      formFilterBlockModelSettings: {
        defaultValues: {
          value: [
            { field: 'title', value: 'Initial title' },
            { field: 'note', value: { code: 'return "Initial note"', version: 'v2' } },
          ],
        },
      },
    },
    subModels: {
      grid: {
        use: 'FlowModel',
        subModels: {
          items: ['title', 'note', 'tag'].map((name) => ({ use: 'FlowModel', uid: name, props: { name } })),
        },
      },
    },
  });
  const runjs = vi.fn().mockResolvedValue({ success: true, value: 'Initial note' });
  model.context.defineMethod('runjs', runjs);

  function Filter() {
    model.useHooksBeforeRender();
    // Keep the block's form and change handlers, replacing the grid with plain inputs.
    return React.cloneElement(
      model.renderComponent(),
      undefined,
      ['title', 'note', 'tag'].map((name) => (
        <Form.Item name={name} key={name} normalize={(value) => value || undefined}>
          <Input aria-label={name} />
        </Form.Item>
      )),
    );
  }

  const view = render(<Filter key="view" />);
  const prepare = () =>
    act(async () => {
      await Promise.all([model.prepareInitialFilterValues(), model.prepareInitialFilterValues()]);
    });
  async function remount(configuring: boolean) {
    model.context.defineProperty('flowSettingsEnabled', { value: configuring });
    view.rerender(<Filter key={configuring ? 'settings' : 'view'} />);
    await prepare();
  }
  return { model, view, prepare, remount, runjs };
}

describe('FilterFormBlockModel remount', () => {
  it('keeps initialized defaults across UI editor remounts without rerunning successful scripts', async () => {
    const { model, prepare, remount, runjs } = setup();
    await prepare();
    expect(model.form.getFieldValue('note')).toBe('Initial note');
    for (const configuring of [true, false]) {
      await remount(configuring);
      expect(model.form.getFieldValue('title')).toBe('Initial title');
      expect(model.form.getFieldValue('note')).toBe('Initial note');
    }
    expect(runjs).toHaveBeenCalledTimes(1);
  });

  it('retains edits, cleared defaults and fields without default rules', async () => {
    const { model, view, prepare, remount } = setup();
    await prepare();
    fireEvent.change(view.getByLabelText('title'), { target: { value: 'Manual' } });
    fireEvent.change(view.getByLabelText('note'), { target: { value: '' } });
    fireEvent.change(view.getByLabelText('tag'), { target: { value: 'User filter' } });
    for (const configuring of [true, false]) {
      await remount(configuring);
      expect(model.form.getFieldsValue()).toEqual({ title: 'Manual', note: undefined, tag: 'User filter' });
    }
  });

  it('retries a failed script on entry to the editor and shares the result across target blocks', async () => {
    const { model, prepare, remount, runjs } = setup();
    const refreshTargets = vi.fn();
    model.context.defineMethod('refreshTargets', refreshTargets);
    runjs.mockResolvedValueOnce({ success: false });
    await prepare();
    expect(model.form.getFieldValue('note')).toBeUndefined();
    model.markInitialTargetRefreshHandled('table');
    await remount(true);
    expect(model.form.getFieldValue('note')).toBe('Initial note');
    model.onMount();
    await waitFor(() => expect(refreshTargets).toHaveBeenCalledWith({ excludeTargetIds: new Set() }));
    model.onUnmount();
    await remount(false);
    expect(runjs).toHaveBeenCalledTimes(2);
  });
});
