/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { App } from 'antd';
import { FlowEngineProvider } from '@nocobase/flow-engine';
import { createMockClient } from '@nocobase/client-v2';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import BlockTemplatesPage from '../pages/BlockTemplatesPage';
import PopupTemplatesPage from '../pages/PopupTemplatesPage';
import type { TemplateListParams } from '../components/FlowModelTemplatesPage';

afterEach(cleanup);

describe('UI template settings pagination', () => {
  it.each([
    {
      route: 'block',
      Page: BlockTemplatesPage,
      filter: { $or: [{ type: { $ne: 'popup' } }, { type: { $empty: true } }] },
    },
    { route: 'popup', Page: PopupTemplatesPage, filter: { type: 'popup' } },
  ])('loads the second page at /admin/settings/ui-templates/$route', async ({ Page, filter }) => {
    const app = createMockClient();
    app.apiMock.onGet('app:getInfo').reply(200, { data: { version: 'test' } });
    const templates = Array.from({ length: 51 }, (_, index) => ({
      uid: String(index + 1),
      name: `Template ${index + 1}`,
    }));
    const list = vi.fn(async ({ page, pageSize }: TemplateListParams) => ({
      data: {
        data: templates.slice((page - 1) * pageSize, page * pageSize),
        meta: { page, pageSize, count: templates.length },
      },
    }));
    app.flowEngine.context.defineProperty('api', { value: { resource: () => ({ list }) } });

    render(
      <App>
        <FlowEngineProvider engine={app.flowEngine}>
          <Page />
        </FlowEngineProvider>
      </App>,
    );
    expect(await screen.findByText('Template 1')).toBeTruthy();
    fireEvent.click(screen.getByTitle('2'));

    expect(await screen.findByText('Template 51')).toBeTruthy();
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 50, filter }));
  });
});
