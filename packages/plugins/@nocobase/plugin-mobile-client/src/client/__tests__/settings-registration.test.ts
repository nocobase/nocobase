/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { expect, it, vi } from 'vitest';
import PluginMobileClient from '..';

vi.mock('../MobileClientProvider', () => ({ MobileClientProvider: () => null }));
vi.mock('../router/Application', () => ({ default: () => null }));
vi.mock('../core/schema', () => ({ mBlockInitializers: {}, mBlockInitializers_deprecated: {} }));

it('keeps the legacy mobile routes without registering the retired settings or permissions', async () => {
  const app = {
    router: { add: vi.fn() },
    pluginSettingsManager: { add: vi.fn() },
    schemaInitializerManager: { add: vi.fn() },
    use: vi.fn(),
  };
  const plugin = new PluginMobileClient({}, app as never);
  await plugin.load();

  expect(app.pluginSettingsManager.add).not.toHaveBeenCalled();
  expect(app.router.add).toHaveBeenCalledWith('mobile', expect.objectContaining({ path: '/mobile' }));
  expect(app.router.add).toHaveBeenCalledWith('mobile.page', expect.objectContaining({ path: '/mobile/:name' }));
});
