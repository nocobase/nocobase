/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowModel, type StepParams } from '@nocobase/flow-engine';
import { describe, expect, it } from 'vitest';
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
});
