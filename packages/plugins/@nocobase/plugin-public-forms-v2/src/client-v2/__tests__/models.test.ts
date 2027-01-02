/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import {
  CascadeSelectFieldModel,
  CascadeSelectListFieldModel,
  CreateFormModel,
  DisplayTextFieldModel,
  DisplayTitleFieldModel,
  FormGridModel,
  FormItemModel,
  FormSubmitActionModel,
  RecordSelectFieldModel,
  SubFormFieldModel,
  SubFormListFieldModel,
  SubTableColumnModel,
  SubTableFieldModel,
  overflowMode,
} from '@nocobase/client-v2';
import {
  FlowEngine,
  type FlowEngineContext,
  type FlowModelContext,
  FlowRuntimeContext,
  shouldHideStepInSettings,
} from '@nocobase/flow-engine';
import { render } from '@testing-library/react';
import { Fragment, createElement } from 'react';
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

function fieldContext(available: Map<string, AdminField>) {
  const engine = new FlowEngine();
  engine.registerModels({
    RecordSelectFieldModel,
    CascadeSelectFieldModel,
    CascadeSelectListFieldModel,
    PublicFormV2SubFormModel,
    PublicFormV2SubFormListModel,
    PublicFormV2SubTableModel,
  });
  engine.context.defineProperty('publicFormsV2Fields', { value: available });
  return engine.context;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('models', () => {
  it('are the form models of NocoBase', () => {
    expect(new Set([FormGridModel, FormItemModel, FormSubmitActionModel])).toEqual(
      new Set([PublicFormV2GridModel, PublicFormV2ItemModel, PublicFormV2SubmitActionModel].map(Object.getPrototypeOf)),
    );
  });

  it('offers regular fields but keeps attachments and unavailable fields disabled', () => {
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
      ['photos', undefined, false],
      ['formula', undefined, false],
    ]);
    const photos = children[2];
    expect(photos).toMatchObject({ disabled: true });
    expect(photos.toggleable).toBeUndefined();
    const label = render(createElement(Fragment, null, photos.label));
    expect(label.getByText('Photos')).toHaveAttribute('aria-disabled', 'true');
    expect(children[0].createModelOptions().subModels.field.use).toBe('InputFieldModel');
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

  it.each([
    { Model: PublicFormV2ItemModel, flow: 'editItemSettings' },
    { Model: PublicFormV2ColumnModel, flow: 'subTableColumnSettings' },
  ])('hides click-to-open and popup settings in display mode ($flow)', async ({ Model, flow }) => {
    const engine = new FlowEngine();
    engine.registerActions({ overflowMode });
    const item = engine.createModel({
      use: Model,
      stepParams: { [flow]: { pattern: { pattern: 'readPretty' } } },
    });
    const collectionField = { isAssociationField: () => false, getComponentProps: () => ({}) };
    item.context.defineProperty('collectionField', { value: collectionField });
    const field = item.setSubModel('field', {
      use: DisplayTextFieldModel,
      stepParams: { displayFieldSettings: { clickToOpen: { clickToOpen: true } } },
    });
    const display = field.getFlow('displayFieldSettings');
    const popup = field.getFlow('popupSettings');
    expect(await shouldHideStepInSettings(field, display, display.steps.clickToOpen)).toBe(true);
    expect(await shouldHideStepInSettings(field, popup, popup.steps.openView)).toBe(true);
    expect(await shouldHideStepInSettings(field, display, display.steps.displayStyle)).toBe(false);
    await field.dispatchEvent('beforeRender');
    expect(field.props.clickToOpen).toBe(false);

    // Switching the field component must not bring back the association's default popup.
    item.context.defineProperty('collectionField', { value: { ...collectionField, isAssociationField: () => true } });
    const title = item.setSubModel('field', { use: DisplayTitleFieldModel });
    const titleFlow = title.getFlow('displayFieldSettings');
    expect(await shouldHideStepInSettings(title, titleFlow, titleFlow.steps.clickToOpen)).toBe(true);
    await title.dispatchEvent('beforeRender');
    expect(title.props.clickToOpen).toBe(false);

    const ordinary = engine.createModel({ use: DisplayTextFieldModel });
    const ordinaryFlow = ordinary.getFlow('displayFieldSettings');
    expect(await shouldHideStepInSettings(ordinary, ordinaryFlow, ordinaryFlow.steps.clickToOpen)).toBe(false);
  });

  it.each([
    { Model: PublicFormV2ItemModel, mode: 'quickAdd' },
    { Model: PublicFormV2ColumnModel, mode: 'modalAdd' },
  ])('keeps association selection but hides quick creation ($mode)', async ({ Model, mode }) => {
    const engine = new FlowEngine();
    const item = engine.createModel({ use: Model });
    item.context.defineProperty('collectionField', {
      value: { type: 'belongsToMany', isAssociationField: () => true, getComponentProps: () => ({}) },
    });
    const field = item.setSubModel('field', {
      use: RecordSelectFieldModel,
      stepParams: { selectSettings: { quickCreate: { quickCreate: mode } } },
    });
    expect(field).toBeInstanceOf(RecordSelectFieldModel);
    expect(field.use).toBe('RecordSelectFieldModel');
    expect(field.serialize().use).toBe('RecordSelectFieldModel');
    const select = field.getFlow('selectSettings');
    expect(await shouldHideStepInSettings(field, select, select.steps.quickCreate)).toBe(true);
    expect(field.getFlow('popupSettings').steps).toEqual({});
    expect(field.getFlow('dropdownAdd').steps).toEqual({});
    expect(await shouldHideStepInSettings(field, select, select.steps.allowMultiple)).toBe(false);
    await select.steps.quickCreate.handler(new FlowRuntimeContext(field, select.key), { quickCreate: mode });
    expect(field.props.quickCreate).toBe('none');

    const ordinary = engine.createModel({ use: RecordSelectFieldModel });
    const nativeFlow = ordinary.getFlow('selectSettings');
    expect(await shouldHideStepInSettings(ordinary, nativeFlow, nativeFlow.steps.quickCreate)).toBe(false);
    expect(ordinary.getFlow('popupSettings').steps.openView).toBeDefined();
    expect(ordinary.getFlow('dropdownAdd').steps.dropdownAdd).toBeDefined();
    await nativeFlow.steps.quickCreate.handler(new FlowRuntimeContext(ordinary, nativeFlow.key), { quickCreate: mode });
    expect(ordinary.props.quickCreate).toBe(mode);
  });

  it('keeps the native field identifier and public settings when reloading a draft or switching back to a dropdown', () => {
    const engine = new FlowEngine();
    engine.registerModels({ RecordSelectFieldModel, PublicFormV2ItemModel });
    const item = engine.createModel({
      use: MODELS.item,
      subModels: { field: { use: 'RecordSelectFieldModel' } },
    });
    const saved = item.serialize();
    // Older drafts can also specify the component via fieldBinding.
    saved.subModels.field.stepParams.fieldBinding = { use: 'RecordSelectFieldModel' };
    engine.removeModelWithSubModels(item.uid);
    const restored = engine.createModel<PublicFormV2ItemModel>({ ...saved, use: MODELS.item });
    expect(restored.component).toBeInstanceOf(RecordSelectFieldModel);
    expect(restored.component.getFlow('selectSettings').steps.quickCreate.hideInSettings).toBe(true);
    expect(restored.serialize().subModels.field.use).toBe('RecordSelectFieldModel');

    restored.setSubModel('field', { use: DisplayTitleFieldModel });
    expect(restored.component).toBeInstanceOf(DisplayTitleFieldModel);
    const dropdown = restored.setSubModel('field', { use: 'RecordSelectFieldModel' });
    expect(dropdown.getFlow('selectSettings').steps.quickCreate.hideInSettings).toBe(true);
    expect(engine.getModelClass('RecordSelectFieldModel')).toBe(RecordSelectFieldModel);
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
    const ctx = fieldContext(available);
    const namesOf = (name: string, ui: string, prefixFieldPath?: string) => {
      const field = { name, interface: ui } as Parameters<typeof FormItemModel.getBindingsByField>[1];
      ctx.defineProperty('prefixFieldPath', { value: prefixFieldPath });
      return PublicFormV2ItemModel.getBindingsByField(ctx, field).map(({ modelName }) => modelName);
    };
    expect(namesOf('one', 'm2o')).toEqual(['RecordSelectFieldModel', MODELS.subForm]);
    expect(namesOf('many', 'o2m')).toEqual([MODELS.subFormList, MODELS.subTable]);
    const many = { name: 'many', interface: 'o2m' } as Parameters<typeof FormItemModel.getBindingsByField>[1];
    expect(PublicFormV2ItemModel.getDefaultBindingByField(ctx, many)?.modelName).toBe(MODELS.subFormList);
    expect(namesOf('user', 'm2o')).toEqual(['RecordSelectFieldModel']);
    expect(namesOf('user', 'm2o', 'one')).toEqual(['RecordSelectFieldModel']);
    // The forms on other pages are not affected.
    expect(FormItemModel.bindings.get('o2m').map(({ modelName }) => modelName)).not.toContain(MODELS.subTable);
  });

  it('defaults selectable relations to dropdowns and keeps alternative components available', () => {
    const inner: AdminField = { name: 'name', title: 'Name', kind: 'text', required: false };
    const nested = { target: 'lines', targetTitle: 'Lines', fields: [inner], multiple: true };
    const base = { target: 'lines', targetTitle: 'Lines', isUsers: false, titleFields: [], scopeFields: [] };
    const relationOf = (name: string, isExclusive: boolean, isTree: boolean, multiple = true): [string, AdminField] => [
      name,
      {
        name,
        title: name,
        kind: 'relation',
        required: false,
        relation: { ...base, multiple, isExclusive, isTree },
        nested: { ...nested, multiple },
      },
    ];
    const publicFormsV2Fields = new Map([
      relationOf('taken', true, false),
      relationOf('child', true, false, false),
      relationOf('parent', false, false, false),
      relationOf('shared', false, false),
      relationOf('tree', false, true),
      relationOf('singleTree', false, true, false),
      relationOf('lines.region', false, true, false),
    ]);
    const ctx = fieldContext(publicFormsV2Fields);
    const defaultOf = (name: string, ui: string, template?: string) => {
      const field = { name, interface: ui, targetCollection: { template } };
      return PublicFormV2ItemModel.getDefaultBindingByField(
        ctx,
        field as unknown as Parameters<typeof FormItemModel.getBindingsByField>[1],
      )?.modelName;
    };
    expect(defaultOf('taken', 'o2m')).toBe('RecordSelectFieldModel');
    expect(defaultOf('child', 'oho')).toBe('RecordSelectFieldModel');
    expect(defaultOf('parent', 'obo')).toBe('RecordSelectFieldModel');
    expect(defaultOf('parent', 'm2o')).toBe('RecordSelectFieldModel');
    expect(defaultOf('shared', 'm2m')).toBe('RecordSelectFieldModel');
    expect(defaultOf('shared', 'mbm')).toBe('RecordSelectFieldModel');
    expect(defaultOf('tree', 'm2m', 'tree')).toBe('RecordSelectFieldModel');
    expect(defaultOf('singleTree', 'm2o', 'tree')).toBe('RecordSelectFieldModel');
    const parent = { name: 'region', interface: 'm2o', targetCollection: { template: 'tree' } };
    const nestedField = parent as unknown as Parameters<typeof FormItemModel.getBindingsByField>[1];
    const subForm = fieldContext(publicFormsV2Fields);
    subForm.defineProperty('prefixFieldPath', { value: 'lines' });
    const subTable = fieldContext(publicFormsV2Fields);
    subTable.defineProperty('fieldPath', { value: 'lines' });
    expect(PublicFormV2ItemModel.getDefaultBindingByField(subForm, nestedField)?.modelName).toBe(
      'RecordSelectFieldModel',
    );
    expect(PublicFormV2ColumnModel.getDefaultBindingByField(subTable, nestedField)?.modelName).toBe(
      'RecordSelectFieldModel',
    );
    const tree = { name: 'tree', interface: 'm2m', targetCollection: { template: 'tree' } };
    const bindings = PublicFormV2ItemModel.getBindingsByField(
      ctx,
      tree as unknown as Parameters<typeof FormItemModel.getBindingsByField>[1],
    );
    expect(bindings.map(({ modelName }) => modelName)).toEqual(
      expect.arrayContaining(['CascadeSelectListFieldModel', MODELS.subTable, MODELS.subFormList]),
    );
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
