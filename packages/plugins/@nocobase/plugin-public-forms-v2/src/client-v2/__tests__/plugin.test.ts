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
import en from '../../locale/en-US.json';
import zh from '../../locale/zh-CN.json';
import PluginPublicFormsV2Client from '../plugin';

const createClient = () =>
  createMockClient({
    plugins: [
      [PluginPublicFormsV2Client, { name: 'public-forms-v2', packageName: '@nocobase/plugin-public-forms-v2' }],
    ],
  });

describe('Public forms settings', () => {
  it('keeps the current routes and permissions without creating a legacy entry', async () => {
    const app = createClient();
    await app.load();
    expect(zh['Public forms']).toBe('公开表单');
    expect(en['Public forms']).toBe('Public forms');
    expect(app.pluginSettingsManager.get('public-forms-v2', false)).toMatchObject({
      title: 'Public forms',
      path: '/admin/settings/public-forms-v2',
      aclSnippet: 'pm.public-forms-v2',
    });
    expect(app.router.get('public-forms-v2')?.path).toBe('/public-forms-v2/:name');
    expect(app.router.get('public-forms-v2-previous-link')?.path).toBe('/secure-forms/:name');
    expect(app.pluginSettingsManager.has('public-forms')).toBe(false);
  });

  it('leaves the title and permissions of an existing plugin untouched', async () => {
    const app = createClient();
    const settings = app.pluginSettingsManager;
    const legacy = { key: 'public-forms', title: 'Public forms', aclSnippet: 'pm.public-forms' };
    settings.addMenuItem(legacy);
    await app.load();
    expect(settings.get('public-forms', false)).toMatchObject(legacy);
    expect(settings.get('public-forms-v2', false)?.aclSnippet).toBe('pm.public-forms-v2');
  });
});
