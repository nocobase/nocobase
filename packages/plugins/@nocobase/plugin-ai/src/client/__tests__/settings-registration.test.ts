/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { expect, it, vi } from 'vitest';
import PluginAIClient from '../index';

it('registers the active Classic AI settings without the retired data source page', () => {
  const add = vi.fn();
  const plugin = Object.assign(Object.create(PluginAIClient.prototype), {
    app: { pluginSettingsManager: { add }, pm: { get: vi.fn() } },
  }) as PluginAIClient;

  plugin.addPluginSettings();

  expect(add.mock.calls.map(([key, options]) => [key, options.aclSnippet])).toEqual([
    ['ai', 'pm.ai'],
    ['ai.employees', 'pm.ai.employees'],
    ['ai.llm-services', 'pm.ai.llm-services'],
    ['ai.mcp-settings', 'pm.ai.mcp-settings'],
    ['ai.settings', 'pm.ai.settings'],
  ]);
});
