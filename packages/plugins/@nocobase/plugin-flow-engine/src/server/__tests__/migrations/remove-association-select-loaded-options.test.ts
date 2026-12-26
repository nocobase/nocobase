/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { MockServer } from '@nocobase/test';
import Migration from '../../migrations/20261226000000-remove-association-select-loaded-options';
import { createFlowEngineMockServer } from '../test-utils';

describe('remove loaded association select options', () => {
  let app: MockServer;

  beforeEach(async () => {
    app = await createFlowEngineMockServer({
      resourcer: { prefix: '/api' },
      plugins: ['error-handler', 'flow-engine'],
    });
  });

  afterEach(async () => {
    await app.destroy();
  });

  async function migrate() {
    await new Migration({
      db: app.db,
      sequelize: app.db.sequelize,
      queryInterface: app.db.sequelize.getQueryInterface(),
    }).up();
  }

  async function saveGrid(items: Record<string, unknown>[]) {
    const response = await app
      .agent()
      .post('/api/flowModels:save')
      .send({
        uid: 'form',
        use: 'ApplyFormModel',
        subModels: { grid: { uid: 'grid', use: 'PatternFormGridModel', subModels: { items } } },
      });
    expect(response.status).toBe(200);
  }

  async function readGrid() {
    const response = await app.agent().get('/api/flowModels:findOne').query({ parentId: 'form', subKey: 'grid' });
    expect(response.status).toBe(200);
    return response.body.data;
  }

  it('cleans direct and bound fields in existing grids without changing their settings', async () => {
    const tree = [{ id: 1, name: 'Root', children: [{ id: 2, name: 'Loaded child' }] }];
    const settings = { fieldNames: { label: 'name', value: 'id' }, allowClear: true };
    const fields = [
      { use: 'CascadeSelectFieldModel' },
      { use: 'CascadeSelectListFieldModel' },
      { use: 'PatternFormFieldModel', stepParams: { fieldBinding: { use: 'CascadeSelectFieldModel' } } },
      { use: 'PatternFormFieldModel', stepParams: { fieldBinding: { use: 'CascadeSelectListFieldModel' } } },
      { use: 'FieldModel', stepParams: { fieldBinding: { use: 'CascadeSelectFieldModel' } } },
      { use: 'FieldModel', stepParams: { fieldBinding: { use: 'RecordSelectFieldModel' } } },
      { use: 'PatternRecordSelectFieldModel' },
    ].map((field, index) => ({ ...field, uid: 'field-' + index, props: { ...settings, options: tree } }));

    await saveGrid(fields);
    const before = await readGrid();
    expect(before.subModels.items).toHaveLength(fields.length);
    for (const field of before.subModels.items) {
      expect(field.props.options).toEqual(tree);
    }

    await migrate();

    const after = await readGrid();
    expect(after.subModels.items).toEqual(
      fields.map((field) => expect.objectContaining({ ...field, props: settings })),
    );
    await migrate();
    expect(await readGrid()).toEqual(after);
  });

  it('removes descendants from single and multiple Cascader values without changing defaults or other selectors', async () => {
    const selected = { id: 2, name: 'District', parentId: 1, parent: { id: 1, name: 'Root' } };
    const leaf = { id: 3, name: 'Leaf' };
    const branch = { ...selected, children: [{ id: 4, name: 'Unselected' }] };
    const defaults = { initialValue: branch, defaultValue: branch };
    const items = [
      { use: 'CascadeSelectFieldModel', props: { ...defaults, options: [branch], value: branch } },
      {
        use: 'PatternFormFieldModel',
        stepParams: { fieldBinding: { use: 'CascadeSelectListFieldModel' } },
        props: { value: [leaf, branch] },
      },
      { use: 'RecordSelectFieldModel', props: { options: [branch], value: branch } },
      { use: 'SelectFieldModel', props: { value: branch } },
      { use: 'CascadeSelectListFieldModel', props: { value: [null, 0, 'id', { id: 1, children: 'custom' }] } },
    ].map((item, i) => ({ ...item, uid: 'selector-' + i }));
    await saveGrid(items);
    const before = (await readGrid()).subModels.items;
    expect(before[1].props.value).toEqual([leaf, branch]);
    await migrate();

    const after = await readGrid();
    expect(after.subModels.items).toEqual([
      { ...before[0], props: { ...defaults, value: selected } },
      { ...before[1], props: { value: [leaf, selected] } },
      { ...before[2], props: { value: branch } },
      before[3],
      before[4],
    ]);
    await migrate();
    expect(await readGrid()).toEqual(after);
  });

  it('recognizes bulk edit field slots where the constructor was omitted from JSON', async () => {
    const field = {
      uid: 'bulk-field',
      subKey: 'field',
      subType: 'object',
      stepParams: { fieldBinding: { use: 'CascadeSelectFieldModel' } },
      props: { disabled: false, options: [{ id: 1, name: 'Loaded record' }] },
    };
    await saveGrid([{ uid: 'bulk-item', use: 'BulkEditFormItemModel', subModels: { field } }]);
    const before = (await readGrid()).subModels.items[0].subModels.field;
    expect(before.use).toBeUndefined();
    expect(before.props.options).toEqual(field.props.options);

    await migrate();

    const after = (await readGrid()).subModels.items[0].subModels.field;
    expect(after).toEqual({ ...before, props: { disabled: false } });
  });

  it('leaves static choices, unrelated bindings and non-array options untouched', async () => {
    const props = { options: [{ label: 'A', value: 'a' }] };
    const items = [
      { use: 'SelectFieldModel', props },
      { use: 'CascadeSelectFieldModel', stepParams: { fieldBinding: { use: 'SelectFieldModel' } }, props },
      { use: 'CollectionSelectorFieldModel', props },
      { use: 'DisplayEnumFieldModel', props },
      { use: 'PatternFormFieldModel', stepParams: { fieldBinding: { use: 'SelectFieldModel' } }, props },
      { use: 'FieldModel', stepParams: { fieldBinding: { use: 'SelectFieldModel' } }, props },
      { use: 'CustomFieldModel', stepParams: { fieldBinding: { use: 'CascadeSelectFieldModel' } }, props },
      { stepParams: { fieldBinding: { use: 'CascadeSelectFieldModel' } }, props },
      { use: 'CascadeSelectFieldModel', props: { options: 'custom' } },
      { use: 'CascadeSelectListFieldModel', props: { disabled: true } },
    ].map((field, index) => ({ ...field, uid: 'other-' + index }));
    await saveGrid(items);
    const before = await readGrid();
    await migrate();
    expect(await readGrid()).toEqual(before);
  });
});
