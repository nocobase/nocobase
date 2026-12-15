/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BlockTemplatePage } from '../components/BlockTemplatePage';
import { BlockTemplateMobilePage } from '../components/BlockTemplateMobilePage';
import { ConfigureLink } from '../components/ConfigureLink';

const state = vi.hoisted(() => ({ allowConfigUI: false, request: vi.fn() }));
vi.mock('@nocobase/client', () => ({
  useUIConfigurationPermissions: () => ({ allowConfigUI: state.allowConfigUI }),
  useFilterByTk: () => 'example',
  useCollectionRecordData: () => ({ type: 'Desktop' }),
  useRequest: state.request,
}));
vi.mock('@nocobase/plugin-mobile/client', () => ({ MobilePage: () => null }));
vi.mock('../locale', () => ({ useT: () => (key: string) => key }));

describe('inherited template configuration', () => {
  beforeEach(() => {
    state.allowConfigUI = false;
    state.request.mockReset();
    state.request.mockReturnValue({ loading: true });
  });
  afterEach(cleanup);

  it('hides the configure link and prevents direct desktop and mobile loads without interface permission', () => {
    render(
      <MemoryRouter>
        <ConfigureLink />
        <BlockTemplatePage />
        <BlockTemplateMobilePage />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getAllByText('403')).toHaveLength(2);
    expect(state.request).not.toHaveBeenCalled();
  });

  it('shows the configure link and loads the editors with interface permission', () => {
    state.allowConfigUI = true;
    render(
      <MemoryRouter>
        <ConfigureLink />
        <BlockTemplatePage />
        <BlockTemplateMobilePage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link').getAttribute('href')).toBe('/admin/settings/ui-templates/inherited-v1/example');
    expect(screen.queryByText('403')).toBeNull();
    expect(state.request).toHaveBeenCalledTimes(2);
  });
});
