/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockClient } from '@nocobase/client-v2';
import { expect, it } from 'vitest';
import PluginVerificationClientV2 from '../plugin';

it('uses the verifier permission for both the settings menu and its only page', async () => {
  const app = createMockClient();
  await new PluginVerificationClientV2({}, app).load();

  const settings = app.pluginSettingsManager;
  expect(settings.getAclSnippet('verification')).toBe('pm.verification.verifiers');
  expect(settings.getAclSnippet('verification.index')).toBe('pm.verification.verifiers');

  settings.setAclSnippets(['pm.*', '!pm.verification']);
  expect(settings.get('verification')?.children?.map((page) => page.key)).toEqual(['verification.index']);
  settings.setAclSnippets(['pm.*', '!pm.verification.verifiers']);
  expect(settings.get('verification')).toBeNull();
});
