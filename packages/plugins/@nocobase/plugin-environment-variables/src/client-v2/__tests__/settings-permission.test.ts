/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockClient } from '@nocobase/client-v2';
import { describe, expect, it } from 'vitest';
import Plugin from '../plugin';

describe('Variables and secrets settings', () => {
  it('uses the Variables and secrets menu permission for the default page after toggling access', async () => {
    const app = createMockClient({ publicPath: '/v/' });
    await app.pm.add(Plugin);
    await app.load();
    const settings = app.pluginSettingsManager;

    settings.setAclSnippets(['pm.*', '!pm.environment-variables']);
    expect(settings.get('environment')).toBeNull();
    expect(settings.hasAuth('environment.index')).toBe(false);

    settings.setAclSnippets(['pm.*', '!pm.environment.index']);
    expect(settings.get('environment')?.aclSnippet).toBe('pm.environment-variables');
    expect(settings.get('environment.index')?.aclSnippet).toBe('pm.environment-variables');
  });
});
