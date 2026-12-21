/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Application, ApplicationContext } from '../../application';
import { InternalAdminSettingsLayout } from '../PluginSetting';

describe('Classic settings redirects', () => {
  function renderSettings(path: string, snippets: string[]) {
    const app = new Application({});
    const manager = app.pluginSettingsManager;
    manager.add('auth', { title: 'Authentication', aclSnippet: 'pm.auth' });
    manager.add('auth.authenticators', {
      title: 'Authenticators',
      aclSnippet: 'pm.auth.authenticators',
      Component: () => null,
    });
    manager.add('system-settings', {
      title: 'System settings',
      aclSnippet: 'pm.system-settings.system-settings',
      Component: () => null,
    });
    manager.setAclSnippets(snippets);

    render(
      <ApplicationContext.Provider value={app}>
        <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/admin" element={<div>Admin home</div>} />
            <Route path="/admin/settings/*" element={<InternalAdminSettingsLayout />} />
            <Route path="/admin/settings/auth/authenticators" element={<div>Authenticator page</div>} />
            <Route path="/admin/settings/system-settings" element={<div>System settings page</div>} />
          </Routes>
        </MemoryRouter>
      </ApplicationContext.Provider>,
    );
  }

  it.each(['/admin/settings', '/admin/settings/', '/admin/settings/old-page'])(
    'opens the first accessible tab from %s when another menu follows the group',
    (path) => {
      renderSettings(path, ['pm.*', '!pm.auth']);
      expect(screen.getByText('Authenticator page')).toBeInTheDocument();
    },
  );

  it('keeps the redirect through a single group', () => {
    renderSettings('/admin/settings', ['pm.*', '!pm.system-settings.system-settings']);
    expect(screen.getByText('Authenticator page')).toBeInTheDocument();
  });

  it('skips a group with no authorized tabs', () => {
    renderSettings('/admin/settings', ['pm.*', '!pm.auth.authenticators']);
    expect(screen.getByText('System settings page')).toBeInTheDocument();
  });

  it('returns to the admin home when plugin configuration is disabled', () => {
    renderSettings('/admin/settings', ['!pm.*']);
    expect(screen.getByText('Admin home')).toBeInTheDocument();
  });
});
