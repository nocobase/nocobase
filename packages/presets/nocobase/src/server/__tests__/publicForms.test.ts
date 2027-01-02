/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer } from '@nocobase/test';
import { describe, expect, it } from 'vitest';
import PresetNocoBase from '../index';

describe('Public forms in the NocoBase preset', () => {
  it('offers V2 for new installations and retains an already enabled legacy plugin', async () => {
    const app = await createMockServer();
    try {
      const preset = new PresetNocoBase(app);
      const available = await preset.getAllPluginNames();
      expect(available).toContain('public-forms-v2');
      expect(available).not.toContain('public-forms');
      expect(await preset.getBuiltInPlugins()).not.toContain('public-forms-v2');

      await app.db.getRepository('applicationPlugins').create({
        values: {
          name: 'public-forms',
          packageName: '@nocobase/plugin-public-forms',
          installed: true,
          enabled: true,
        },
      });
      expect(await preset.getAllPluginNamesAndDB()).toEqual(
        expect.arrayContaining(['public-forms', 'public-forms-v2']),
      );
    } finally {
      await app.destroy();
    }
  });
});
