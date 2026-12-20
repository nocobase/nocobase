/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { expect, it, vi } from 'vitest';
import PluginClient from '..';

vi.mock('../DesktopRoutesManager', () => ({ DesktopRoutesManager: () => null }));
vi.mock('../MobileRoutesManager', () => ({ MobileRoutesManager: () => null }));

it.each([true, false])('shares one routes permission with mobile enabled = %s', async (enabled) => {
  const add = vi.fn();
  const app = {
    pluginSettingsManager: { add },
    addUserCenterSettingsItem: vi.fn(),
    pluginManager: { get: () => (enabled ? {} : undefined) },
  };
  await new PluginClient({}, app as never).load();
  const routes = enabled ? ['routes', 'routes.desktop', 'routes.mobile'] : ['routes', 'routes.desktop'];
  expect(add.mock.calls.map(([name, options]) => [name, options.aclSnippet])).toEqual(
    routes.map((name) => [name, 'pm.routes']),
  );
});
