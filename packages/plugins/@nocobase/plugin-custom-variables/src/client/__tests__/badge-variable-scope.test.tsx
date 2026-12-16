/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Application, useLocalVariables, useVariableOptions, useVariables, VariableScope } from '@nocobase/client';
import { FlowEngineProvider } from '@nocobase/flow-engine';
import { act, render, renderHook, screen, userEvent } from '@nocobase/test/client';
import MockAdapter from 'axios-mock-adapter';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearCustomVariableRequestCache } from '../customVariableRequestCache';
import { BadgeVariableTextArea } from '../EditBadge';
import PluginCustomVariablesClient from '../index';

describe('badge variable scope', () => {
  let app: Application;
  let api: MockAdapter;

  beforeEach(async () => {
    clearCustomVariableRequestCache();
    app = new Application({ plugins: [PluginCustomVariablesClient], router: { type: 'memory' }, ws: false });
    api = new MockAdapter(app.apiClient.axios);
    api.onGet('customVariables:list').reply(200, { data: [{ name: 'total', label: 'Order count' }] });
    api.onGet('customVariables:get?filter[name]=total').reply(200, {
      data: { options: { collection: 'orders', params: { filter: {} } } },
    });
    api.onPost('customVariables:parse?name=total').reply(200, { data: 7 });
    await app.load();
  });

  function wrapperFor(type: string) {
    const Providers = app.getComposeProviders();
    return function Wrapper({ children }: React.PropsWithChildren) {
      const Router = React.useMemo(
        () =>
          app.router.getRouterComponent(
            <VariableScope scopeId="route-1" type={type}>
              {children}
            </VariableScope>,
          ),
        [children],
      );
      return (
        <FlowEngineProvider engine={app.flowEngine}>
          <Router BaseLayout={Providers} />
        </FlowEngineProvider>
      );
    };
  }

  it('excludes aggregate variables from normal pickers and evaluation even within a menu item', async () => {
    app.registerVariable({ name: '$shared', useOption: () => ({ option: { value: '$shared' } }), useCtx: () => ({}) });
    expect(app.getVariables().map((item) => item.name)).toEqual(['$shared']);
    expect(app.getVariables('badge').map((item) => item.name)).toContain('$shared');
    const { result } = renderHook(
      () => ({ options: useVariableOptions({}), locals: useLocalVariables(), variables: useVariables() }),
      { wrapper: wrapperFor('menuItem') },
    );
    expect(result.current.options.map((item) => item.value)).not.toContain('$customVariables');
    expect(result.current.locals.map((item) => item.name)).not.toContain('$customVariables');
    await expect(
      result.current.variables.parseVariable('{{$customVariables.total}}', result.current.locals),
    ).resolves.toEqual({ value: null });
    expect(api.history.get.some((request) => request.url.startsWith('customVariables:'))).toBe(false);
    expect(api.history.post.some((request) => request.url.startsWith('customVariables:'))).toBe(false);
  });

  it.each(['menuItem', 'groupItem', 'pageTab'])('lists scoped aggregates in the %s badge editor', async (type) => {
    await act(async () => {
      render(<BadgeVariableTextArea />, { wrapper: wrapperFor(type) });
    });
    await act(() => userEvent.click(screen.getByRole('combobox')));
    await act(() => userEvent.click(screen.getByText('Custom Variables')));
    expect(await screen.findByText('Order count')).toBeInTheDocument();
    expect(api.history.get.find((request) => request.url === 'customVariables:list')?.params).toEqual({
      filter: { declaredAt: 'route-1' },
    });
  });

  it('resolves saved badge expressions using the aggregate API', async () => {
    const { result } = renderHook(
      () => ({ locals: useLocalVariables({ variableUsage: 'badge' }), variables: useVariables() }),
      { wrapper: wrapperFor('pageTab') },
    );
    await expect(
      result.current.variables.parseVariable('{{$customVariables.total}}', result.current.locals),
    ).resolves.toMatchObject({ value: 7 });
  });
});
