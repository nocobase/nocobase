/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockClient } from '@nocobase/client-v2';
import LegacyPublicForms from '@nocobase/plugin-public-forms/client-v2';
import PublicFormsV2 from '@nocobase/plugin-public-forms-v2/client-v2';
import { describe, expect, it } from 'vitest';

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
