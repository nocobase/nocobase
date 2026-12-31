/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  CreateFormModel,
  FormGridModel,
  FormItemModel,
  FormSubmitActionModel,
  SubFormFieldModel,
  SubFormListFieldModel,
  SubTableColumnModel,
  SubTableFieldModel,
} from '@nocobase/client-v2';
import type { FlowEngineContext, FlowModelContext } from '@nocobase/flow-engine';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODELS, PUBLIC_SETTINGS } from '../../common/constants';
import type { AdminField } from '../../common/types';
import { PublicFormV2BlockModel } from '../models/PublicFormV2BlockModel';
import { PublicFormV2ColumnModel } from '../models/PublicFormV2ColumnModel';
import { PublicFormV2GridModel } from '../models/PublicFormV2GridModel';
import { PublicFormV2ItemModel } from '../models/PublicFormV2ItemModel';
import { PublicFormV2SubFormListModel } from '../models/PublicFormV2SubFormListModel';
import { PublicFormV2SubFormModel } from '../models/PublicFormV2SubFormModel';
import { PublicFormV2SubmitActionModel } from '../models/PublicFormV2SubmitActionModel';
import { PublicFormV2SubTableModel } from '../models/PublicFormV2SubTableModel';

const fields: AdminField[] = [
  { name: 'title', title: 'Title', kind: 'text', required: false },
  { name: 'secret', title: 'Secret', kind: null, required: false },
  { name: 'photos', title: 'Photos', kind: 'file', required: false, file: { multiple: true } },
];
const context = { publicFormsV2Fields: new Map(fields.map((field) => [field.name, field])) };
const stepsOf = (Model: Pick<typeof FormItemModel, 'globalFlowRegistry'>, flow: string) =>
  Model.globalFlowRegistry.getFlow(flow)?.steps ?? {};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('models', () => {
  it('are the form models of NocoBase', () => {
    expect(new Set([FormGridModel, FormItemModel, FormSubmitActionModel])).toEqual(
      new Set([PublicFormV2GridModel, PublicFormV2ItemModel, PublicFormV2SubmitActionModel].map(Object.getPrototypeOf)),
    );
  });

  it('offer fields that can be published and show the others disabled', () => {
    const item = (key: string, use: string) => ({
      key,
      useModel: 'FormItemModel',
      createModelOptions: () => ({ use: 'FormItemModel', subModels: { field: { use } } }),
    });
    vi.spyOn(FormItemModel, 'defineChildren').mockReturnValue([
      item('title', 'InputFieldModel'),
      item('secret', 'InputFieldModel'),
      item('photos', 'UploadFieldModel'),
    ] as unknown as ReturnType<typeof FormItemModel.defineChildren>);
    const collectionFields = [
      ...fields.map(({ name, title }) => ({ name, title, interface: 'any' })),
      { name: 'formula', title: 'Formula', interface: 'formula' },
      { name: 'internal', title: 'internal' },
    ];
    const i18n = { t: (key: string) => key };
    const collection = { getFields: () => collectionFields, getField: () => undefined };
    const children = PublicFormV2ItemModel.defineChildren({
      ...context,
      collection,
      i18n,
    } as unknown as FlowModelContext);
    expect(children.map(({ key, useModel, createModelOptions }) => [key, useModel, !!createModelOptions])).toEqual([
      ['title', MODELS.item, true],
      ['secret', undefined, false],
      ['photos', MODELS.item, true],
      ['formula', undefined, false],
    ]);
    const photos = children[2];
    expect(photos.createModelOptions()).toMatchObject({
      use: MODELS.item,
      subModels: { field: { stepParams: { uploadSettings: { allowSelectExistingRecord: {} } } } },
    });
  });

  it('only offer components that the server accepts', () => {
    const bindings = ['JSEditableFieldModel', 'InputFieldModel'].map((modelName) => ({ modelName }));
    vi.spyOn(FormItemModel, 'getBindingsByField').mockReturnValue(
      bindings as ReturnType<typeof FormItemModel.getBindingsByField>,
    );
    const namesOf = (name: string) =>
      PublicFormV2ItemModel.getBindingsByField(
        context as unknown as FlowEngineContext,
        { name } as Parameters<typeof FormItemModel.getBindingsByField>[1],
      ).map(({ modelName }) => modelName);
    expect(namesOf('title')).toEqual(['InputFieldModel']);
    expect(namesOf('secret')).toEqual([]);
  });

  it('have the settings of the usual forms, in the same order', () => {
    type Model = Pick<typeof FormItemModel, 'globalFlowRegistry'>;
    const flowsOf = (Model: Model) => [...Model.globalFlowRegistry.getFlows().keys()];
    const pairs: [Model, Model, string[]][] = [
      [PublicFormV2BlockModel, CreateFormModel, ['subFormLayout']],
      [PublicFormV2ItemModel, FormItemModel, [PUBLIC_SETTINGS]],
      [PublicFormV2ColumnModel, SubTableColumnModel, [PUBLIC_SETTINGS]],
    ];
    for (const [Model, Parent, own] of pairs) {
      expect(flowsOf(Model).filter((key) => !own.includes(key))).toEqual(flowsOf(Parent));
      for (const key of flowsOf(Parent)) {
        expect(Model.globalFlowRegistry.getFlow(key)).toBe(Parent.globalFlowRegistry.getFlow(key));
      }
    }
    expect(Object.keys(stepsOf(PublicFormV2ItemModel, PUBLIC_SETTINGS))).toEqual(['options', 'rows', 'files']);
  });

  it('offer sub-forms and sub-tables only where related records can be created', () => {
    const inner: AdminField = { name: 'name', title: 'Name', kind: 'text', required: false };
    const nested = { target: 'lines', targetTitle: 'Lines', fields: [inner] };
    const relation = { kind: 'relation', required: false } as const;
    const available = new Map<string, AdminField>([
      ['one', { name: 'one', title: 'One', ...relation, nested: { ...nested, multiple: false } }],
      ['many', { name: 'many', title: 'Many', kind: 'nested', required: false, nested: { ...nested, multiple: true } }],
      ['user', { name: 'user', title: 'User', ...relation }],
      ['one.user', { name: 'user', title: 'User', ...relation }],
    ]);
    const engine = { getModelClass: () => FormItemModel };
    const namesOf = (name: string, ui: string, prefixFieldPath?: string) => {
      const field = { name, interface: ui } as Parameters<typeof FormItemModel.getBindingsByField>[1];
      const ctx = { publicFormsV2Fields: available, engine, prefixFieldPath } as unknown as FlowEngineContext;
      return PublicFormV2ItemModel.getBindingsByField(ctx, field).map(({ modelName }) => modelName);
    };
    expect(namesOf('one', 'm2o')).toEqual(['RecordSelectFieldModel', MODELS.subForm]);
    expect(namesOf('many', 'o2m')).toEqual([MODELS.subFormList, MODELS.subTable]);
    expect(namesOf('user', 'm2o')).toEqual(['RecordSelectFieldModel']);
    expect(namesOf('user', 'm2o', 'one')).toEqual(['RecordSelectFieldModel']);
    // The forms on other pages are not affected.
    expect(FormItemModel.bindings.get('o2m').map(({ modelName }) => modelName)).not.toContain(MODELS.subTable);
  });

  it('start with creating records where choosing one would take it, and with a cascader for trees', () => {
    const inner: AdminField = { name: 'name', title: 'Name', kind: 'text', required: false };
    const nested = { target: 'lines', targetTitle: 'Lines', fields: [inner], multiple: true };
    const base = { target: 'lines', targetTitle: 'Lines', isUsers: false, titleFields: [], scopeFields: [] };
    const relationOf = (name: string, isExclusive: boolean, isTree: boolean): [string, AdminField] => [
      name,
      {
        name,
        title: name,
        kind: 'relation',
        required: false,
        relation: { ...base, multiple: true, isExclusive, isTree },
        nested,
      },
    ];
    const publicFormsV2Fields = new Map([
      relationOf('taken', true, false),
      relationOf('shared', false, false),
      relationOf('tree', false, true),
    ]);
    const ctx = { publicFormsV2Fields, engine: { getModelClass: () => FormItemModel } } as unknown as FlowEngineContext;
    const defaultOf = (name: string, ui: string, template?: string) => {
      const field = { name, interface: ui, targetCollection: { template } };
      return PublicFormV2ItemModel.getDefaultBindingByField(
        ctx,
        field as unknown as Parameters<typeof FormItemModel.getBindingsByField>[1],
      )?.modelName;
    };
    expect(defaultOf('taken', 'o2m')).toBe(MODELS.subTable);
    expect(defaultOf('shared', 'm2m')).toBe('RecordSelectFieldModel');
    expect(defaultOf('tree', 'm2m', 'tree')).toBe('CascadeSelectListFieldModel');
  });

  it('never let visitors choose existing records for a sub-table', () => {
    const steps = Object.keys(stepsOf(PublicFormV2SubTableModel, 'subTableColumnSettings'));
    expect(steps).toEqual(['init', 'enableIndexColumn', 'rows']);
    expect(stepsOf(PublicFormV2SubTableModel, 'selectExitRecordSettings')).toEqual({});
    expect(Object.keys(stepsOf(SubTableFieldModel, 'subTableColumnSettings'))).toContain('allowSelectExistingRecord');
    expect(stepsOf(PublicFormV2SubFormModel, 'eventSettings')).toEqual({});
    for (const flow of ['subFormListSettings', 'selectExitRecordSettings', 'eventSettings']) {
      expect(stepsOf(PublicFormV2SubFormListModel, flow)).toEqual({});
      expect(Object.keys(stepsOf(SubFormListFieldModel, flow))).not.toEqual([]);
    }
    expect(Object.keys(stepsOf(SubFormFieldModel, 'eventSettings'))).toEqual(['linkageRules']);
    expect(Object.getPrototypeOf(PublicFormV2ColumnModel)).toBe(SubTableColumnModel);
  });

  it('never write through the data API', () => {
    const steps = Object.keys(stepsOf(PublicFormV2SubmitActionModel, 'submitSettings'));
    expect(steps).toEqual(['designer', 'confirm', 'submit']);
    expect(Object.keys(stepsOf(FormSubmitActionModel, 'submitSettings'))).toContain('saveResource');
  });
});
