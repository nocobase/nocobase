/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowModel, type StepParams } from '@nocobase/flow-engine';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '../../../index';
import { FieldModel } from '../../../base/FieldModel';
import {
  CascadeSelectFieldModel,
  CascadeSelectInnerFieldModel,
  CascadeSelectListFieldModel,
} from '../CascadeSelectFieldModel';

class HostModel extends FlowModel {}

const fieldNames = { label: 'name', value: 'id' };
const tree = [{ id: 1, name: 'Root', children: [{ id: 2, name: 'Loaded child' }] }];

function createEngine() {
  const engine = new FlowEngine();
  engine.registerModels({ HostModel, FieldModel, CascadeSelectFieldModel, CascadeSelectListFieldModel });
  return engine;
}

describe.each(['CascadeSelectFieldModel', 'CascadeSelectListFieldModel'])('%s', (use) => {
  afterEach(cleanup);

  it('serializes field settings without changing the loaded options', () => {
    const field = createEngine().createModel<CascadeSelectInnerFieldModel>({ use, props: { fieldNames } });
    field.setDataSource(tree);

    const saved = field.serialize();
    expect(saved.props).not.toHaveProperty('options');
    expect(saved.props.fieldNames).toEqual(fieldNames);
    expect(field.getDataSource()).toEqual(tree);
  });

  it('excludes loaded records when saving the parent of a bound field', () => {
    // Legacy field bindings store the model name directly under fieldBinding.use.
    const stepParams = { fieldBinding: { use } } as unknown as StepParams;
    const host = createEngine().createModel<HostModel>({
      use: 'HostModel',
      subModels: {
        field: { use: 'FieldModel', stepParams, props: { fieldNames } },
      },
    });
    const field = host.subModels.field as CascadeSelectInnerFieldModel;
    field.setDataSource(tree);

    const saved = host.serialize().subModels.field;
    expect(saved.stepParams.fieldBinding.use).toBe(use);
    expect(saved.props).not.toHaveProperty('options');
    expect(JSON.stringify(saved)).not.toContain('Loaded child');
    expect(field.getDataSource()).toEqual(tree);
  });

  it('ignores previously saved options and preserves the selected path before loading', () => {
    const item = { id: 2, name: 'Selected', parent: { id: 1, name: 'Root' } };
    const value = use === 'CascadeSelectListFieldModel' ? [item] : item;
    const field = createEngine().createModel<CascadeSelectInnerFieldModel>({
      use,
      props: { fieldNames, options: tree, value },
    });

    expect(field.getDataSource()).toBeUndefined();
    expect(field.props.value).toEqual(value);
    expect(field.serialize().props).not.toHaveProperty('options');
  });

  it('saves selected paths without descendants and renders them before loading options', () => {
    const parent = { id: 1, name: 'Root', parent: null };
    const selected = { id: 2, name: 'District', parentId: 1, parent, code: 'D' };
    const other = { id: 3, name: 'Other', parent: null };
    const children = [{ id: 4, name: 'Unselected', parentId: 2 }];
    const branch = { ...selected, children };
    const multiple = use === 'CascadeSelectListFieldModel';
    const value = multiple ? [branch, { ...other, children: [{ id: 5, name: 'Another child' }] }] : branch;
    const original = structuredClone(value);
    const expected = multiple ? [selected, other] : selected;
    const host = createEngine().createModel<HostModel>({
      use: 'HostModel',
      subModels: { field: { use, props: { fieldNames, value } } },
    });
    const field = host.subModels.field as CascadeSelectInnerFieldModel;
    const rule = { key: 'default-area', targetPath: 'area', mode: 'default', value };
    host.setStepParams('formModelSettings', 'assignRules', { value: [rule] });
    field.setDataSource([{ ...parent, children: [branch] }, other]);

    const saved = host.serialize();
    const props = saved.subModels.field.props;
    expect(props).not.toHaveProperty('options');
    expect(props.value).toEqual(expected);
    expect(field.serialize().props.value).toEqual(expected);
    expect(field.props.value).toEqual(original);
    expect(field.getDataSource()[0].children[0].children).toEqual(children);
    expect(saved.stepParams.formModelSettings.assignRules.value).toEqual([{ ...rule, value: original }]);

    const restored = createEngine().createModel<CascadeSelectFieldModel | CascadeSelectListFieldModel>({ use, props });
    const view = render(restored.render());
    expect(view.getByText('Root / District')).toBeTruthy();
    if (multiple) {
      expect(view.getByText('Other')).toBeTruthy();
    }
  });

  it('preserves empty values, keys and non-tree data', () => {
    const field = createEngine().createModel<CascadeSelectInnerFieldModel>({ use, props: { fieldNames } });
    expect(field.serialize().props).not.toHaveProperty('value');
    const values =
      use === 'CascadeSelectListFieldModel'
        ? [[], [0, null, 'abc', { id: 5, children: 'custom' }]]
        : [null, 0, 'abc', { id: 5, children: 'custom' }];
    for (const value of values) {
      field.setProps({ value });
      expect(field.serialize().props.value).toEqual(value);
    }
  });
});
