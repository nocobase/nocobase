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

describe('File manager settings', () => {
  it('uses the File manager menu permission for the default page after toggling access', async () => {
    const app = createMockClient({ publicPath: '/v/' });
    await app.pm.add(Plugin);
    await app.load();
    const settings = app.pluginSettingsManager;

    settings.setAclSnippets(['pm.*', '!pm.file-manager.storages']);
    expect(settings.get('file-manager')).toBeNull();
    expect(settings.hasAuth('file-manager.index')).toBe(false);

    settings.setAclSnippets(['pm.*', '!pm.file-manager.index']);
    expect(settings.get('file-manager')?.aclSnippet).toBe('pm.file-manager.storages');
    expect(settings.get('file-manager.index')?.aclSnippet).toBe('pm.file-manager.storages');
  });
});
