/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  FlowEngine,
  FlowEngineGlobalsContextProvider,
  FlowEngineProvider,
  FlowModelProvider,
  type FlowModel,
} from '@nocobase/flow-engine';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from 'antd';
import { createInstance } from 'i18next';
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BlockGridModel,
  DisplayTextFieldModel,
  FormGridModel,
  PopupSubTableFieldModel,
  PopupSubTableEditActionModel,
  PopupSubTableFormModel,
  TableAssociationFieldGroupModel,
  TableColumnModel,
  TableCustomColumnModel,
} from '../../../..';
import * as actions from '../../../../../actions';

const savedGrid = {
  uid: 'popup-grid',
  use: 'BlockGridModel',
  subModels: {
    items: [
      {
        uid: 'popup-form',
        use: 'PopupSubTableFormModel',
        stepParams: { resourceSettings: { init: { dataSourceKey: 'main', collectionName: 'orgs' } } },
        subModels: { grid: { uid: 'form-grid', use: 'FormGridModel' } },
      },
    ],
  },
};

describe('Popup subtable configuration mode', () => {
  afterEach(cleanup);

  it.each([
    { type: 'hasMany', relation: 'o2m', local: true, global: false },
    { type: 'belongsToMany', relation: 'm2m', local: true, global: false },
    { type: 'belongsToArray', relation: 'mbm', local: true, global: false },
    { type: 'hasMany', relation: 'o2m', local: false, global: true },
  ])(
    'uses the form configuration mode for the $relation Fields column (local=$local, global=$global)',
    async ({ type, relation, local, global }) => {
      const engine = new FlowEngine();
      engine.registerModels({
        PopupSubTableFieldModel,
        TableColumnModel,
        TableAssociationFieldGroupModel,
        TableCustomColumnModel,
        DisplayTextFieldModel,
      });
      engine.registerActions(actions);
      engine.flowSettings.enabled = global;
      const i18n = createInstance();
      await i18n.init({ lng: 'en', resources: {} });
      engine.context.defineProperty('t', { value: i18n.t.bind(i18n) });
      engine.context.defineMethod('aclCheck', async () => true);
      const save = vi.fn(async (model: FlowModel) => model.serialize());
      engine.setModelRepository({ findOne: vi.fn(), save, destroy: vi.fn(), move: vi.fn(), duplicate: vi.fn() });
      const source = engine.dataSourceManager.getDataSource('main');
      source.addCollection({
        name: 'orgs',
        filterTargetKey: 'id',
        fields: [{ name: 'name', title: 'Company name', type: 'string', interface: 'input' }],
      });
      source.addCollection({
        name: 'users',
        fields: [{ name: 'orgs', type, interface: relation, target: 'orgs' }],
      });
      const users = source.getCollection('users');
      const form = engine.createModel({ use: 'FlowModel' });
      form.context.defineProperty('flowSettingsEnabled', { value: local });
      form.context.defineProperty('blockModel', { value: { collection: users, addAppends: vi.fn() } });
      form.context.defineProperty('fieldPath', { value: 'orgs' });
      form.context.defineProperty('collectionField', { value: users.getField('orgs') });
      const field = engine.createModel<PopupSubTableFieldModel>({
        use: 'PopupSubTableFieldModel',
        parentId: form.uid,
        subModels: { subTableColumns: [] },
      });

      render(
        <I18nextProvider i18n={i18n}>
          <FlowEngineProvider engine={engine}>
            <FlowEngineGlobalsContextProvider>
              <FlowModelProvider model={field}>{field.render()}</FlowModelProvider>
            </FlowEngineGlobalsContextProvider>
          </FlowEngineProvider>
        </I18nextProvider>,
      );

      expect(!!screen.queryByRole('button', { name: /Fields/ })).toBe(local);
      // The index and spacer columns remain in both modes.
      expect(screen.getAllByRole('columnheader')).toHaveLength(local ? 3 : 2);
      if (local) {
        await act(async () => {
          await userEvent.hover(screen.getByRole('button', { name: /Fields/ }));
        });
        const companyName = await screen.findByText('Company name');
        await act(async () => {
          await userEvent.click(companyName);
        });
        expect(await screen.findByRole('columnheader', { name: /Company name/ })).toBeInTheDocument();
        await waitFor(() => expect(save).toHaveBeenCalledOnce());
        expect(save.mock.calls[0][0].getStepParams('fieldSettings', 'init')).toMatchObject({ fieldPath: 'orgs.name' });
      }
      expect(engine.context.flowSettingsEnabled).toBe(global);
    },
  );

  it.each([
    { mode: 'drawer', scene: 'create', local: true, global: false, saved: true },
    { mode: 'dialog', scene: 'create', local: true, global: true, saved: false },
    { mode: 'dialog', scene: 'update', local: true, global: false, saved: false },
    { mode: 'drawer', scene: 'create', local: true, global: false, saved: false },
    { mode: 'drawer', scene: 'create', local: false, global: true, saved: false },
    { mode: 'dialog', scene: 'create', local: false, global: true, saved: true },
    { mode: 'drawer', scene: 'update', local: false, global: false, saved: false },
  ])(
    'uses form settings in the $scene $mode (local=$local, global=$global, saved=$saved)',
    async ({ mode, scene, local, global, saved }) => {
      const engine = new FlowEngine();
      engine.registerModels({
        BlockGridModel,
        FormGridModel,
        PopupSubTableFieldModel,
        PopupSubTableEditActionModel,
        PopupSubTableFormModel,
      });
      engine.registerActions(actions);
      engine.flowSettings.enabled = global;
      const i18n = createInstance();
      await i18n.init({ lng: 'en', resources: {} });
      engine.context.defineProperty('t', { value: i18n.t.bind(i18n) });
      engine.context.defineMethod('aclCheck', async () => true);
      engine.context.defineProperty('location', { value: { search: '' } });
      engine.dataSourceManager.getDataSource('main').addCollection({
        name: 'orgs',
        filterTargetKey: 'id',
        fields: [{ name: 'id', type: 'integer', interface: 'number' }],
      });
      const save = vi.fn(async (model: FlowModel) => model.serialize());
      engine.setModelRepository({
        findOne: async (query) => (saved ? { ...query, ...savedGrid } : null),
        save,
        destroy: vi.fn(),
        move: vi.fn(),
        duplicate: vi.fn(),
      });
      render(
        <I18nextProvider i18n={i18n}>
          <App>
            <FlowEngineProvider engine={engine}>
              <FlowEngineGlobalsContextProvider>{null}</FlowEngineGlobalsContextProvider>
            </FlowEngineProvider>
          </App>
        </I18nextProvider>,
      );
      const form = engine.createModel({ use: 'FlowModel' });
      form.context.defineProperty('flowSettingsEnabled', { value: local });
      form.context.defineProperty('collectionField', {
        value: { target: 'orgs', targetCollection: { dataSourceKey: 'main', filterTargetKey: 'id' } },
      });
      const field = engine.createModel<PopupSubTableFieldModel>({ use: 'PopupSubTableFieldModel', parentId: form.uid });
      await field.onDispatchEventStart('beforeRender');

      await act(async () => {
        if (scene === 'create') {
          await field.dispatchEvent('openAddRecordView', { mode });
        } else {
          const edit = engine.createModel({ use: 'PopupSubTableEditActionModel', parentId: field.uid });
          edit.context.defineProperty('record', { value: { id: 1 } });
          await edit.dispatchEvent('openView', { mode });
        }
      });

      await waitFor(() => expect(document.querySelector('.nb-block-grid')).toBeInTheDocument(), { timeout: 3000 });
      expect(!!screen.queryByRole('button', { name: /Add block/ })).toBe(local);
      if (saved) {
        await waitFor(() => expect(document.querySelector('form')).toBeInTheDocument(), { timeout: 3000 });
        expect(!!screen.queryByRole('button', { name: /Fields/ })).toBe(local);
        expect(!!screen.queryByRole('button', { name: /Actions/ })).toBe(local);
      }
      expect(save).toHaveBeenCalledTimes(local && !saved ? 1 : 0);
      expect(engine.context.flowSettingsEnabled).toBe(global);
      act(() => {
        engine.nextEngine?.destroyView();
      });
    },
  );
});
