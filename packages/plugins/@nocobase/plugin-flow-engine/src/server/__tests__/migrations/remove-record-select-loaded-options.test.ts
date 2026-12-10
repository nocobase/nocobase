/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { MockServer } from '@nocobase/test';
import FlowModelRepository from '../../repository';
import Migration from '../../migrations/20261205000000-remove-record-select-loaded-options';
import { createFlowEngineMockServer } from '../test-utils';

describe('remove record select loaded options migration', () => {
  let app: MockServer;
  let repository: FlowModelRepository;

  const createNode = async (uid: string, options: Record<string, unknown>) => {
    await repository.create({
      values: {
        uid,
        name: uid,
        options,
      },
      context: {
        disableInsertHook: true,
      },
    });
  };

  const runMigration = async () => {
    const context = {
      app,
      db: app.db,
      sequelize: app.db.sequelize,
      queryInterface: app.db.sequelize.getQueryInterface(),
    };
    await new Migration(context).up();
  };

  beforeEach(async () => {
    app = await createFlowEngineMockServer({
      registerActions: true,
      plugins: ['flow-engine'],
    });
    repository = app.db.getCollection('flowModels').repository as FlowModelRepository;
  });

  afterEach(async () => {
    await app.destroy();
  });

  it('removes loaded options from record select field models and keeps other props', async () => {
    const loadedRecords = [
      { id: 1, name: 'Record 1', secret: 'value 1' },
      { id: 2, name: 'Record 2', secret: 'value 2' },
    ];
    await createNode('form-field', {
      use: 'RecordSelectFieldModel',
      props: {
        options: loadedRecords,
        fieldNames: { label: 'name', value: 'id' },
        allowMultiple: false,
      },
      stepParams: {
        selectSettings: { fieldNames: { label: 'name' } },
      },
    });
    await createNode('filter-field', {
      use: 'FilterFormRecordSelectFieldModel',
      props: {
        options: loadedRecords,
        multiple: true,
      },
    });
    await createNode('custom-filter-field', {
      use: 'FilterFormCustomRecordSelectFieldModel',
      props: {
        options: [],
        valueMode: 'value',
      },
    });

    await runMigration();

    const formField = await repository.model.findByPk('form-field');
    const filterField = await repository.model.findByPk('filter-field');
    const customFilterField = await repository.model.findByPk('custom-filter-field');

    expect(formField?.get('options')).toEqual({
      use: 'RecordSelectFieldModel',
      props: {
        fieldNames: { label: 'name', value: 'id' },
        allowMultiple: false,
      },
      stepParams: {
        selectSettings: { fieldNames: { label: 'name' } },
      },
    });
    expect(filterField?.get('options')).toEqual({
      use: 'FilterFormRecordSelectFieldModel',
      props: {
        multiple: true,
      },
    });
    expect(customFilterField?.get('options')).toEqual({
      use: 'FilterFormCustomRecordSelectFieldModel',
      props: {
        valueMode: 'value',
      },
    });
  });

  it('removes only the record-select options in approval form fields', async () => {
    const relationField = {
      use: 'PatternFormFieldModel',
      stepParams: { fieldBinding: { use: 'RecordSelectFieldModel' } },
      props: { allowClear: true, options: [{ id: 1, name: 'Record 1' }] },
    };
    const staticField = {
      use: 'PatternFormFieldModel',
      stepParams: { fieldBinding: { use: 'SelectFieldModel' } },
      props: { options: [{ label: 'A', value: 'a' }] },
    };
    await createNode('approval-relation', relationField);
    await createNode('approval-static', staticField);

    await runMigration();

    const relation = await repository.model.findByPk('approval-relation');
    const select = await repository.model.findByPk('approval-static');
    expect(relation?.get('options')).toEqual({ ...relationField, props: { allowClear: true } });
    expect(select?.get('options')).toEqual(staticField);
  });

  it('keeps props.options on other models', async () => {
    const staticOptions = [
      { label: 'A', value: 'a' },
      { label: 'B', value: 'b' },
    ];
    await createNode('select-field', {
      use: 'SelectFieldModel',
      props: {
        options: staticOptions,
      },
    });

    await runMigration();

    const selectField = await repository.model.findByPk('select-field');
    expect(selectField?.get('options')).toEqual({
      use: 'SelectFieldModel',
      props: {
        options: staticOptions,
      },
    });
  });
});
