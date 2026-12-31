/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockModel, RecordSelectFieldModel, createMockClient } from '@nocobase/client-v2';
import { FlowModel } from '@nocobase/flow-engine';
import Markdown from '@nocobase/plugin-block-markdown/client-v2';
import LegacyPublicForms from '@nocobase/plugin-public-forms/client-v2';
import PublicFormsV2 from '@nocobase/plugin-public-forms-v2/client-v2';
import UiTemplates from '@nocobase/plugin-ui-templates/client-v2';
import { describe, expect, it } from 'vitest';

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
  const canSave = async (block: FlowModel) => {
    expect(block).toBeInstanceOf(BlockModel);
    const items = await (block.constructor as typeof FlowModel).getExtraMenuItems(block, (key) => key);
    return items.some(({ key }) => key === 'block-reference:convert-to-template');
  };
  expect(await canSave(design.subModels.form as FlowModel)).toBe(false);
  expect(await canSave(design.subModels.success as FlowModel)).toBe(false);
  expect(await canSave(await engine.createModelAsync({ use: 'MarkdownBlockModel' }))).toBe(true);
  const select = engine.createModel({ use: RecordSelectFieldModel });
  select.setParent(design.subModels.form as FlowModel);
  const extras = await RecordSelectFieldModel.getExtraMenuItems(select, (key) => key);
  expect(extras.map(({ key }) => key)).not.toContain('block-reference:save-popup-as-template');
});

describe('Public forms with the deprecated plugin enabled', () => {
  it.each(['before', 'after'])('preserves both routes when the old plugin loads %s V2', async (order) => {
    const app = createMockClient({
      plugins:
        order === 'before'
          ? [
              [LegacyPublicForms, { name: 'public-forms' }],
              [PublicFormsV2, { name: 'public-forms-v2' }],
            ]
          : [
              [PublicFormsV2, { name: 'public-forms-v2' }],
              [LegacyPublicForms, { name: 'public-forms' }],
            ],
    });
    await app.load();

    expect(app.pluginSettingsManager.get('public-forms', false)).toMatchObject({
      title: 'Public forms (deprecated)',
      path: '/admin/settings/public-forms',
      aclSnippet: 'pm.public-forms',
    });
    expect(app.pluginSettingsManager.get('public-forms-v2', false)).toMatchObject({
      title: 'Public forms',
      path: '/admin/settings/public-forms-v2',
      aclSnippet: 'pm.public-forms-v2',
    });
    expect(app.layoutManager.getLayout('public-forms')).toMatchObject({ routePath: '/public-forms', authCheck: false });
    expect(app.router.get('public-forms-v2')?.path).toBe('/public-forms-v2/:name');
  });
});
