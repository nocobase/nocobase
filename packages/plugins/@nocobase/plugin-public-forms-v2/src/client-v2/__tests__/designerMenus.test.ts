/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockModel, RecordSelectFieldModel, createMockClient } from '@nocobase/client-v2';
import type { FlowModel } from '@nocobase/flow-engine';
import Markdown from '@nocobase/plugin-block-markdown/client-v2';
import UiTemplates from '@nocobase/plugin-ui-templates/client-v2';
import { expect, it } from 'vitest';
import PublicFormsV2 from '../plugin';

it('excludes the public form and success message from Save as template without changing ordinary blocks', async () => {
  const app = createMockClient({
    plugins: [
      [PublicFormsV2, { name: 'public-forms-v2' }],
      [Markdown, { name: 'block-markdown' }],
      [UiTemplates, { name: 'ui-templates' }],
    ],
  });
  await app.load();
  const engine = app.flowEngine;
  engine.registerModels({ RecordSelectFieldModel });
  const design = await engine.createModelAsync({
    use: 'PublicFormV2DesignModel',
    subModels: {
      form: {
        use: 'PublicFormV2BlockModel',
        stepParams: { resourceSettings: { init: { dataSourceKey: 'main', collectionName: 'tickets' } } },
      },
      success: { use: 'MarkdownBlockModel' },
    },
  });
  const menuKeys = async (model: FlowModel) => {
    const items = await (model.constructor as typeof FlowModel).getExtraMenuItems(model, (key) => key);
    return items.map(({ key }) => key);
  };
  const form = design.subModels.form as FlowModel;
  const success = design.subModels.success as FlowModel;
  expect(form).toBeInstanceOf(BlockModel);
  expect(success).toBeInstanceOf(BlockModel);
  expect(success.serialize().use).toBe('MarkdownBlockModel');
  expect(success.getFlow('markdownBlockSettings')).toBeDefined();
  const ordinary = await engine.createModelAsync({ use: 'MarkdownBlockModel' });
  const saveBlock = 'block-reference:convert-to-template';
  expect(await menuKeys(form)).not.toContain(saveBlock);
  expect(await menuKeys(success)).not.toContain(saveBlock);
  expect(await menuKeys(ordinary)).toContain(saveBlock);

  const item = await engine.createModelAsync({
    use: 'PublicFormV2ItemModel',
    parentId: form.uid,
    subModels: { field: { use: 'RecordSelectFieldModel' } },
  });
  const field = item.subModels.field as FlowModel;
  expect(field).toBeInstanceOf(RecordSelectFieldModel);
  const savePopup = 'block-reference:save-popup-as-template';
  expect(await menuKeys(field)).not.toContain(savePopup);
  expect(await menuKeys(engine.createModel({ use: 'RecordSelectFieldModel' }))).toContain(savePopup);
});
