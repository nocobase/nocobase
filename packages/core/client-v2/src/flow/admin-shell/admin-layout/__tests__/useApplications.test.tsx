/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowModel, observer } from '@nocobase/flow-engine';
import { act, render, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { AdminLayoutModel } from '../AdminLayoutModel';
import { AppSwitcherActionPanelModel } from '../AppSwitcherActionPanelModel';
import { ADMIN_LAYOUT_MODEL_UID } from '../constants';
import { APP_SWITCHER_ACTION_PANEL_MODEL_UID, useApplications } from '../useApplications';

const { useApp } = vi.hoisted(() => ({ useApp: vi.fn() }));
vi.mock('../../../../flow-compat', () => ({ useApp }));
vi.mock('../../../../components', () => ({ Icon: () => null }));

class TestAction extends FlowModel {
  getTitle() {
    return 'Test application';
  }
  onClick() {}
}

function setup() {
  const flowEngine = new FlowEngine();
  flowEngine.registerModels({ AppSwitcherActionPanelModel, TestAction });
  const repo = { findOne: vi.fn(), save: vi.fn(), destroy: vi.fn(), move: vi.fn(), duplicate: vi.fn() };
  flowEngine.setModelRepository(repo);
  const layout = flowEngine.createModel<AdminLayoutModel>({ uid: ADMIN_LAYOUT_MODEL_UID, use: 'FlowModel' });
  useApp.mockReturnValue({ flowEngine, apps: {} });

  const Switcher = observer(() => {
    const { appList } = useApplications(layout);
    return appList.length ? <div>Switcher</div> : null;
  });
  return { flowEngine, layout, repo, Switcher };
}

describe('useApplications', () => {
  it('only creates a missing switcher when the UI editor is enabled after browsing', async () => {
    const { flowEngine, repo, Switcher } = setup();
    repo.findOne.mockResolvedValue(null);
    const view = render(<Switcher />);
    await waitFor(() =>
      expect(repo.findOne).toHaveBeenCalledWith(expect.objectContaining({ uid: APP_SWITCHER_ACTION_PANEL_MODEL_UID })),
    );
    expect(repo.save).not.toHaveBeenCalled();
    expect(view.queryByText('Switcher')).toBeNull();

    await act(() => flowEngine.flowSettings.enable());
    expect(view.getByText('Switcher')).toBeTruthy();
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(repo.save.mock.calls[0][0].uid).toBe(APP_SWITCHER_ACTION_PANEL_MODEL_UID);

    await act(() => flowEngine.flowSettings.disable());
    expect(view.queryByText('Switcher')).toBeNull();
    await act(() => flowEngine.flowSettings.enable());
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('mounts the saved panel once and keeps its actions visible across editor toggles without writing', async () => {
    const { flowEngine, layout, repo, Switcher } = setup();
    const onAdded = vi.fn();
    layout.emitter.on('onSubModelAdded', onAdded);
    repo.findOne.mockResolvedValue({
      uid: APP_SWITCHER_ACTION_PANEL_MODEL_UID,
      use: 'AppSwitcherActionPanelModel',
      parentId: ADMIN_LAYOUT_MODEL_UID,
      subKey: 'appSwitcher',
      subType: 'object',
      subModels: { actions: [{ uid: 'action', use: 'TestAction' }] },
    });
    const view = render(<Switcher />);
    expect(await view.findByText('Switcher')).toBeTruthy();
    const panel = flowEngine.getModel(APP_SWITCHER_ACTION_PANEL_MODEL_UID);
    expect(flowEngine.findModelByParentId(layout.uid, 'appSwitcher')).toBe(panel);
    expect(onAdded).toHaveBeenCalledWith(panel);
    await act(() => flowEngine.flowSettings.enable());
    await act(() => flowEngine.flowSettings.disable());
    expect(view.getByText('Switcher')).toBeTruthy();
    expect(flowEngine.findModelByParentId(layout.uid, 'appSwitcher')).toBe(panel);
    expect(onAdded).toHaveBeenCalledTimes(1);
    expect(repo.findOne).toHaveBeenCalledTimes(1);
    expect(repo.save).not.toHaveBeenCalled();

    view.unmount();
    flowEngine.removeModelWithSubModels(layout.uid);
    expect(flowEngine.getModel(APP_SWITCHER_ACTION_PANEL_MODEL_UID)).toBeUndefined();
    expect(flowEngine.getModel('action')).toBeUndefined();
  });
});
