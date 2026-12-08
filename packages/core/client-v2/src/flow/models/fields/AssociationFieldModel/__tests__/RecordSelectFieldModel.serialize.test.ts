/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowModel } from '@nocobase/flow-engine';
import { describe, expect, it } from 'vitest';
import '../../../index';
import { FilterFormRecordSelectFieldModel } from '../../../blocks/filter-form/fields/FilterFormRecordSelectFieldModel';
import { RecordSelectFieldModel } from '../RecordSelectFieldModel';

class HostModel extends FlowModel {}

const loadedRecords = [
  { id: 1, name: 'Record 1', secret: 'value 1' },
  { id: 2, name: 'Record 2', secret: 'value 2' },
];

describe.each([
  { use: 'RecordSelectFieldModel', ModelClass: RecordSelectFieldModel },
  { use: 'FilterFormRecordSelectFieldModel', ModelClass: FilterFormRecordSelectFieldModel },
])('$use serialize', ({ use, ModelClass }) => {
  function createEngine() {
    const engine = new FlowEngine();
    engine.registerModels({ HostModel, [use]: ModelClass });
    return engine;
  }

  it('keeps loaded options out of the serialized model', () => {
    const engine = createEngine();
    const model = engine.createModel<RecordSelectFieldModel>({
      uid: 'record-select',
      use,
      props: {
        fieldNames: { label: 'name', value: 'id' },
      },
    });

    model.setDataSource(loadedRecords);

    expect(model.getDataSource()).toEqual(loadedRecords);
    const data = model.serialize();
    expect(data.props).not.toHaveProperty('options');
    expect(data.props.fieldNames).toEqual({ label: 'name', value: 'id' });
  });

  it('keeps loaded options out of the parent serialization', () => {
    const engine = createEngine();
    const host = engine.createModel<HostModel>({
      uid: 'host',
      use: 'HostModel',
      subModels: {
        field: {
          uid: 'record-select-child',
          use,
          props: { fieldNames: { label: 'name', value: 'id' } },
        },
      },
    });
    const field = host.subModels.field as RecordSelectFieldModel;

    field.setDataSource(loadedRecords);

    const data = host.serialize();
    expect(data.subModels.field.uid).toBe('record-select-child');
    expect(data.subModels.field.props).not.toHaveProperty('options');
    expect(JSON.stringify(data)).not.toContain('value 1');
  });

  it('resets options persisted by older versions on init', () => {
    const engine = createEngine();
    const model = engine.createModel<RecordSelectFieldModel>({
      uid: 'record-select-legacy',
      use,
      props: { options: loadedRecords },
    });

    expect(model.getDataSource()).toEqual([]);
  });
});
