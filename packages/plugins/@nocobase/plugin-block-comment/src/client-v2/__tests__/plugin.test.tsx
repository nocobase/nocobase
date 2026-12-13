/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Application } from '@nocobase/client-v2';
import PluginRecordCommentsClientV2 from '../plugin';
import { RecordCommentFieldSelect } from '../models/components/RecordCommentFieldSelect';

describe('PluginRecordCommentsClientV2', () => {
  it('registers the field selector and loads each comment model by name', async () => {
    const registerComponents = vi.fn();
    const registerModelLoaders = vi.fn();
    const app = { flowEngine: { flowSettings: { registerComponents }, registerModelLoaders } };
    const plugin = new PluginRecordCommentsClientV2({}, app as unknown as Application);
    await plugin.load();
    expect(registerComponents).toHaveBeenCalledWith({ RecordCommentFieldSelect });
    const loaders = registerModelLoaders.mock.calls[0][0] as Record<
      string,
      { loader: () => Promise<Record<string, unknown>> }
    >;
    const expectedModels = [
      'RecordCommentsBlockModel',
      'RecordCommentItemModel',
      'RecordCommentActionGroupModel',
      'RecordCommentSubmitActionGroupModel',
      'RecordCommentSubmitActionModel',
      'EditRecordCommentActionModel',
      'DeleteRecordCommentActionModel',
      'QuoteReplyRecordCommentActionModel',
    ];
    for (const name of expectedModels) {
      const module = await loaders[name].loader();
      expect(module[name]).toEqual(expect.any(Function));
    }
  });
});
