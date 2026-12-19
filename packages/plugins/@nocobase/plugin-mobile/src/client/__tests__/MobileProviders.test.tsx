/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { mockApp } from '@nocobase/client/demo-utils';
import { act, render, screen, userEvent, waitFor, waitForApp } from '@nocobase/test/client';
import { MobileAllRoutesProvider } from '../MenuPermissions';
import { useMobileRoutes } from '../mobile-providers';
import MobileTitleProviderApp from '../demos/MobileTitleProvider-basic';
import MobileRoutesProviderApp from '../demos/MobileRoutesProvider-basic';

describe('MobileProviders', () => {
  test('loads the role assignment tree independently of route management and navigation', async () => {
    function RouteTitle() {
      const { routeList } = useMobileRoutes();
      return <div>{routeList[0]?.title}</div>;
    }
    const app = mockApp({
      router: { type: 'memory', initialEntries: ['/roles'] },
      apis: {
        'mobileRoutes:listRolePermissionTargets': { data: [{ id: 11, title: 'Assignment target' }] },
      },
    });
    app.router.add('roles', {
      path: '/roles',
      Component: () => (
        <MobileAllRoutesProvider active>
          <RouteTitle />
        </MobileAllRoutesProvider>
      ),
    });
    const App = app.getRootComponent();
    render(<App />);
    await waitForApp();
    expect(await screen.findByText('Assignment target')).toBeInTheDocument();
  });

  test('MobileTitleProvider', async () => {
    render(<MobileTitleProviderApp />);
    await waitFor(() => {
      expect(screen.queryByText('Set Title')).toBeInTheDocument();
    });
    await act(async () => {
      await userEvent.click(screen.queryByText('Set Title'));
    });
    await waitFor(() => {
      expect(screen.queryByText('Hello World')).toBeInTheDocument();
    });
  });

  test('MobileRoutesProvider', async () => {
    render(<MobileRoutesProviderApp />);
    await waitForApp();

    await waitFor(() => {
      expect(screen.queryByText('Test1')).toBeInTheDocument();
      expect(screen.queryByText('2')).toBeInTheDocument();
    });
  });
});
