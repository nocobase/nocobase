/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, it, expect, vi } from 'vitest';
import { get } from 'lodash';
import { FlowEngine, FlowModel, FlowRuntimeContext, SingleRecordResource } from '@nocobase/flow-engine';
// 直接从 models 聚合导入，避免局部文件相互引用顺序导致的循环依赖
import { FormBlockModel, FormGridModel, FormItemModel, SubFormFieldModel } from '../../../..';
import * as actions from '../../../../actions';
import {
  getValidationNamePathsExcludingHiddenModels,
  omitHiddenModelValuesFromSubmit,
  shouldSkipSubmitValidation,
  validateSubmitForm,
} from '../submitValues';

class TestFormModel extends FormBlockModel {
  createResource(ctx: any, _params: any) {
    return ctx.createResource(SingleRecordResource);
  }

  renderComponent() {
    return null;
  }
}

function createEngine() {
  const engine = new FlowEngine();
  engine.registerModels({ TestFormModel, FormItemModel });
  return engine;
}

function createFormBlock(engine: FlowEngine, uid: string) {
  return engine.createModel<TestFormModel>({
    use: 'TestFormModel',
    uid,
    stepParams: {
      resourceSettings: {
        init: { dataSourceKey: 'main', collectionName: 'orders' },
      },
    },
  });
}

function createFieldModel(
  engine: FlowEngine,
  uid: string,
  parent: FlowModel,
  options?: {
    hidden?: boolean;
    fieldPathArray?: Array<string | number>;
    stepFieldPath?: string;
    props?: Record<string, any>;
  },
) {
  const model = engine.createModel<FlowModel>({
    use: 'FlowModel',
    uid,
    parentId: parent.uid,
    stepParams: options?.stepFieldPath
      ? {
          fieldSettings: {
            init: { fieldPath: options.stepFieldPath },
          },
        }
      : undefined,
  });

  if (options?.fieldPathArray) {
    model.context.defineProperty('fieldPathArray', { value: options.fieldPathArray });
  }
  if (options?.props && typeof options.props === 'object') {
    model.setProps(options.props);
  }
  if (typeof options?.hidden === 'boolean') {
    model.hidden = options.hidden;
  }

  return model;
}

function createCustomerForm(init: { fieldPath: string; associationPathName?: string }, values: object) {
  const engine = createEngine();
  engine.registerModels({ FormGridModel, SubFormFieldModel });
  engine.registerActions(actions);
  const ds = engine.context.dataSourceManager.getDataSource('main');
  ds.addCollection({
    name: 'customers',
    fields: ['name', 'email'].map((name) => ({ name, type: 'string', interface: 'input' })),
  });
  ds.addCollection({
    name: 'orders',
    fields: [{ name: 'customer', type: 'belongsTo', target: 'customers', interface: 'm2o' }],
  });

  const block = createFormBlock(engine, 'orders');
  block.context.defineProperty('form', {
    value: {
      getFieldValue: (path: string | string[]) => get(values, path),
      getFieldsError: () => [{ name: ['email'] }, { name: ['customer', 'email'] }, { name: ['customer', 'name'] }],
    },
  });
  const resource = { dataSourceKey: 'main', collectionName: 'orders' };
  const parent = engine.createModel<FormItemModel>({
    use: 'FormItemModel',
    parentId: block.uid,
    props: { name: 'customer' },
    stepParams: { fieldSettings: { init: { ...resource, fieldPath: 'customer' } } },
    subModels: {
      field: {
        use: 'SubFormFieldModel',
        uid: 'subform',
        props: { name: 'customer' },
        subModels: { grid: { use: 'FormGridModel', uid: 'grid' } },
      },
    },
  });
  parent.renderItem();
  const collectionName = init.fieldPath === 'email' ? 'customers' : 'orders';
  const field = engine.createModel<FormItemModel>({
    use: 'FormItemModel',
    uid: 'email',
    parentId: 'grid',
    stepParams: { fieldSettings: { init: { ...resource, collectionName, ...init } } },
    props: { name: init.fieldPath.split('.') },
  });
  return { engine, block, field };
}

describe('omitHiddenModelValuesFromSubmit', () => {
  it.each([
    { timing: 'before', init: { fieldPath: 'customer.email' } },
    { timing: 'after', init: { fieldPath: 'customer.email' } },
    { timing: 'before', init: { fieldPath: 'email' } },
    { timing: 'after', init: { fieldPath: 'email' } },
    { timing: 'before', init: { associationPathName: 'customer', fieldPath: 'email' } },
    { timing: 'after', init: { associationPathName: 'customer', fieldPath: 'customer.email' } },
  ])('omits only the nested field hidden $timing its first render with $init', async ({ timing, init }) => {
    const values = { email: 'order@example.com', customer: { email: 'test@example.com', name: 'Alice' } };
    const { engine, block, field } = createCustomerForm(init, values);
    engine.context.defineProperty('app', { value: { jsonLogic: { apply: () => true } } });
    const root = createFieldModel(engine, 'root-email', block, { stepFieldPath: 'email', fieldPathArray: ['email'] });
    if (timing === 'after') {
      field.renderItem();
    }
    const setFormValues = vi.fn();
    block.context.defineProperty('setFormValues', { value: setFormValues });
    await actions.subFormFieldLinkageRules.handler(
      new FlowRuntimeContext(engine.getModel('subform'), 'eventSettings'),
      {
        value: [
          {
            key: 'hide-email',
            enable: true,
            condition: { logic: '$and', items: [] },
            actions: [
              { name: 'subFormLinkageSetFieldProps', params: { value: { fields: [field.uid], state: 'hidden' } } },
            ],
          },
        ],
      },
    );

    expect(field.hidden).toBe(true);
    expect(root.hidden).toBeFalsy();
    expect(setFormValues.mock.calls.map(([patches]) => patches)).toEqual([
      [{ path: ['customer', 'email'], value: undefined }],
    ]);
    expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({
      email: 'order@example.com',
      customer: { name: 'Alice' },
    });
    expect(getValidationNamePathsExcludingHiddenModels(block)).toEqual([['email'], ['customer', 'name']]);
    expect(values.customer.email).toBe('test@example.com');
  });

  it.each([
    { action: 'create', denied: 'create' },
    { action: 'update', denied: 'view' },
    { action: 'update', denied: 'update' },
  ])('keeps visible subform values on $action without $denied permission on email', async ({ action, denied }) => {
    // 新增时无权填写的字段可能从未进入表单，而编辑时可能已有缓存值。
    const values = { customer: { name: 'Alice', ...(action === 'create' ? {} : { email: 'test@example.com' }) } };
    const { engine, block, field } = createCustomerForm({ fieldPath: 'customer.email' }, values);
    block.context.defineProperty('actionName', { value: action });
    engine.context.acl.setData({
      resources: ['orders', 'customers'],
      actions: Object.fromEntries(
        ['create', 'view', 'update'].map((op) => [
          `customers:${op}`,
          { fields: op === denied ? ['name'] : ['name', 'email'] },
        ]),
      ),
    });

    await field.applyFlow('editItemSettings');
    if (denied === 'update') {
      expect(field.hidden).toBeFalsy();
      expect(field.props.aclDisabled).toBe(true);
      expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual(values);
    } else {
      expect(field.hidden).toBe(true);
      expect(field.forbidden?.actionName).toBe(denied);
      expect(getValidationNamePathsExcludingHiddenModels(block)).toEqual([['email'], ['customer', 'name']]);
      expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({ customer: { name: 'Alice' } });
    }
  });

  it.each(['email', 'address.email'])('keeps the ancestor of a legacy nested field %s', (fieldPath) => {
    const engine = createEngine();
    const block = createFormBlock(engine, 'orders');
    const parent = createFieldModel(engine, 'address', block, { fieldPathArray: ['customer', 'address'] });
    parent.context.defineProperty('prefixFieldPath', { value: 'address' });
    createFieldModel(engine, 'email', parent, { hidden: true, stepFieldPath: fieldPath });
    const values = { address: { email: 'keep' }, customer: { address: { email: 'omit', name: 'Alice' } } };

    expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({
      address: { email: 'keep' },
      customer: { address: { name: 'Alice' } },
    });
  });

  it('preserves the row index when only an indexed field path is available', () => {
    const engine = createEngine();
    const block = createFormBlock(engine, 'orders');
    const field = createFieldModel(engine, 'description', block, {
      hidden: true,
      stepFieldPath: 'items.description',
      fieldPathArray: ['items', 1, 'description'],
    });
    field.context.defineProperty('prefixFieldPath', { value: 'items' });
    const values = { items: [{ description: 'first' }, { description: 'second', id: 2 }] };

    expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({ items: [{ description: 'first' }, { id: 2 }] });
  });

  it.each(['grid', 'field'])(
    'uses the current %s index when linkage created the field fork before rendering',
    async (source) => {
      const engine = createEngine();
      const block = createFormBlock(engine, 'orders');
      const fieldPath = 'items.items.description';
      const grid = engine.createModel({
        use: 'FlowModel',
        uid: 'grid',
        parentId: block.uid,
        subModels: {
          items: [
            {
              use: 'FormItemModel',
              uid: 'description',
              stepParams: { fieldSettings: { init: { fieldPath } } },
            },
          ],
        },
      });
      grid.context.defineProperty('fieldPathArray', { value: ['items'] });
      grid.context.defineProperty('prefixFieldPath', { value: 'items' });
      const row = grid.createFork({}, 'row');
      row.context.defineProperty('fieldKey', { value: ['items:1'] });
      row.context.defineProperty('fieldIndex', { value: ['items:1'] });
      await actions.subFormLinkageAssignField.handler(new FlowRuntimeContext(row, 'eventSettings'), {
        value: [{ key: 'description', targetPath: fieldPath, mode: 'assign', value: 'test' }],
        setProps: vi.fn(),
      });
      const field = engine.getModel('description').getFork('items:1:description');
      const moved = source === 'grid' ? row : field;
      moved.context.defineProperty('fieldIndex', { value: ['items:0'] });
      field.hidden = true;
      const values = { items: [{ items: { description: 'moved', id: 2 } }, { items: { description: 'other' } }] };

      expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({
        items: [{ items: { id: 2 } }, { items: { description: 'other' } }],
      });
    },
  );

  it('removes values for hidden fields in the same block', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-b', blockModel, { hidden: true, fieldPathArray: ['b'] });

    expect(omitHiddenModelValuesFromSubmit({ a: 1, b: 2 }, blockModel)).toEqual({ a: 1 });
  });

  it('does not remove values when model.hidden is false (Hidden (reserved value) semantics)', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-b', blockModel, { hidden: false, fieldPathArray: ['b'], props: { hidden: true } });

    expect(omitHiddenModelValuesFromSubmit({ a: 1, b: 2 }, blockModel)).toEqual({ a: 1, b: 2 });
  });

  it('resolves fork row index via fieldIndex and removes only the targeted row field', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    const master = createFieldModel(engine, 'field-list', blockModel, { stepFieldPath: 'list.x', hidden: false });
    const fork: any = master.createFork({}, 'row-0');
    fork.hidden = true;
    fork.context.defineProperty('fieldIndex', { value: ['list:0'] });

    expect(omitHiddenModelValuesFromSubmit({ list: [{ x: 1, y: 2 }] }, blockModel)).toEqual({ list: [{ y: 2 }] });
  });

  it('does not remove values for hidden models belonging to other blocks', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    const otherBlockModel = createFormBlock(engine, 'block-2');
    createFieldModel(engine, 'field-b2', otherBlockModel, { hidden: true, fieldPathArray: ['b'] });

    expect(omitHiddenModelValuesFromSubmit({ a: 1, b: 2 }, blockModel)).toEqual({ a: 1, b: 2 });
  });

  it('cleans up empty plain-object ancestors (but keeps arrays intact)', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-ab', blockModel, { hidden: true, stepFieldPath: 'a.b' });

    expect(omitHiddenModelValuesFromSubmit({ a: { b: 1 } }, blockModel)).toEqual({});
  });
});

describe('getValidationNamePathsExcludingHiddenModels', () => {
  it('excludes hidden field paths from validation name list', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-b', blockModel, { hidden: true, fieldPathArray: ['b'] });
    (blockModel.context as any).defineProperty('form', {
      value: {
        getFieldsError: () => [{ name: ['a'] }, { name: ['b'] }],
      },
    });

    expect(getValidationNamePathsExcludingHiddenModels(blockModel)).toEqual([['a']]);
  });

  it('keeps validation names when field uses hidden reserved value semantics', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-b', blockModel, { hidden: false, fieldPathArray: ['b'], props: { hidden: true } });
    (blockModel.context as any).defineProperty('form', {
      value: {
        getFieldsError: () => [{ name: ['a'] }, { name: ['b'] }],
      },
    });

    expect(getValidationNamePathsExcludingHiddenModels(blockModel)).toEqual([['a'], ['b']]);
  });

  it('returns null when no registered field names are available', () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    (blockModel.context as any).defineProperty('form', {
      value: {
        getFieldsError: () => [],
      },
    });

    expect(getValidationNamePathsExcludingHiddenModels(blockModel)).toBeNull();
  });
});

describe('submit validation helpers', () => {
  it('detects skip validation switch from submitSettings', () => {
    expect(
      shouldSkipSubmitValidation({
        getStepParams: (flowKey: string, stepKey: string) => {
          if (flowKey === 'submitSettings' && stepKey === 'skipRequiredValidation') {
            return { skipValidator: true };
          }
        },
      }),
    ).toBe(true);

    expect(
      shouldSkipSubmitValidation({
        getStepParams: () => ({ skipValidator: false }),
      }),
    ).toBe(false);
  });

  it('skips validateFields completely when skipValidator is enabled', async () => {
    const validateFields = vi.fn(async () => undefined);

    await validateSubmitForm({
      form: { validateFields },
      skipValidator: true,
    });

    expect(validateFields).not.toHaveBeenCalled();
  });

  it('validates only visible name paths in flow settings mode', async () => {
    const engine = createEngine();
    const blockModel = createFormBlock(engine, 'block-1');
    createFieldModel(engine, 'field-hidden', blockModel, { hidden: true, fieldPathArray: ['b'] });

    const validateFields = vi.fn(async () => undefined);
    (blockModel.context as any).defineProperty('form', {
      value: {
        validateFields,
        getFieldsError: () => [{ name: ['a'] }, { name: ['b'] }],
      },
    });

    await validateSubmitForm({
      form: blockModel.form as any,
      blockModel,
      flowSettingsEnabled: true,
      skipValidator: false,
    });

    expect(validateFields).toHaveBeenCalledWith([['a']]);
  });
});
