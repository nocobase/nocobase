/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, it, expect, vi } from 'vitest';
import { FlowEngine, FlowModel, FlowRuntimeContext, SingleRecordResource } from '@nocobase/flow-engine';
// 直接从 models 聚合导入，避免局部文件相互引用顺序导致的循环依赖
import { FormBlockModel, FormItemModel } from '../../../..';
import { subFormLinkageAssignField } from '../../../../actions/linkageRules';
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

describe('omitHiddenModelValuesFromSubmit', () => {
  it.each([
    { timing: 'before', init: { fieldPath: 'customer.email' } },
    { timing: 'after', init: { fieldPath: 'customer.email' } },
    { timing: 'before', init: { associationPathName: 'customer', fieldPath: 'email' } },
    { timing: 'after', init: { associationPathName: 'customer', fieldPath: 'customer.email' } },
  ])('omits only the nested field hidden $timing its first render with $init', ({ timing, init }) => {
    const engine = createEngine();
    const block = createFormBlock(engine, 'orders');
    const parent = createFieldModel(engine, 'customer', block, { fieldPathArray: ['customer'] });
    const field = engine.createModel<FormItemModel>({
      use: 'FormItemModel',
      uid: 'email',
      parentId: parent.uid,
      stepParams: { fieldSettings: { init } },
      props: { name: init.fieldPath.split('.') },
    });
    if (timing === 'after') {
      field.renderItem();
    }
    field.hidden = true;
    const values = { email: 'order@example.com', customer: { email: 'test@example.com', name: 'Alice' } };
    block.context.defineProperty('form', {
      value: { getFieldsError: () => [{ name: ['customer', 'email'] }, { name: ['customer', 'name'] }] },
    });

    expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({
      email: 'order@example.com',
      customer: { name: 'Alice' },
    });
    expect(field.context.fieldPathArray).toEqual(['customer', 'email']);
    expect(getValidationNamePathsExcludingHiddenModels(block)).toEqual([['customer', 'name']]);
    expect(values.customer.email).toBe('test@example.com');
  });

  it('follows the current row when linkage created the field fork before rendering', async () => {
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
    const row = grid.createFork({}, 'row');
    row.context.defineProperty('fieldKey', { value: ['items:0'] });
    row.context.defineProperty('fieldIndex', { value: ['items:0'] });
    await subFormLinkageAssignField.handler(new FlowRuntimeContext(row, 'eventSettings'), {
      value: [{ key: 'description', targetPath: fieldPath, mode: 'assign', value: 'test' }],
      setProps: vi.fn(),
    });
    const field = engine.getModel('description').getFork('items:0:description');
    expect(field.context.fieldPathArray).toEqual(['items', 0, 'items', 'description']);
    field.context.defineProperty('fieldIndex', { value: ['items:1'] });
    field.hidden = true;
    const values = { items: [{ items: { description: 'first' } }, { items: { description: 'second', id: 2 } }] };

    expect(omitHiddenModelValuesFromSubmit(values, block)).toEqual({
      items: [{ items: { description: 'first' } }, { items: { id: 2 } }],
    });
  });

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
