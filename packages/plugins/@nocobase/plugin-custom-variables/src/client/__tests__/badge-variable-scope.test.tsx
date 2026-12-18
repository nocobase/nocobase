/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createForm } from '@formily/core';
import { FormProvider } from '@formily/react';
import {
  Action,
  Application,
  getRenderContent,
  LinkageFilter,
  SchemaComponent,
  useLocalVariables,
  useParseDataScopeFilter,
  useVariableOptions,
  useVariables,
  VariableScope,
} from '@nocobase/client';
import { FlowEngineProvider } from '@nocobase/flow-engine';
import { act, render, renderHook, screen, userEvent, waitFor, within } from '@nocobase/test/client';
import MockAdapter from 'axios-mock-adapter';
import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearCustomVariableRequestCache } from '../customVariableRequestCache';
import { BadgeVariableTextArea } from '../EditBadge';
import PluginCustomVariablesClient from '../index';

describe('badge variable scope', () => {
  const expression = '{{$customVariables.total}}';
  let app: Application;
  let api: MockAdapter;

  beforeEach(async () => {
    clearCustomVariableRequestCache();
    app = new Application({ plugins: [PluginCustomVariablesClient], router: { type: 'memory' }, ws: false });
    api = new MockAdapter(app.apiClient.axios);
    api.onGet('customVariables:list').reply(200, { data: [{ name: 'total', label: 'Order count' }] });
    api.onGet('customVariables:get?filter[name]=total').reply(200, {
      data: { label: 'Order count', options: { collection: 'orders', params: { filter: {} } } },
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

  it.each(['menuItem', 'iframeBlock'])('omits aggregates from ordinary pickers in the %s scope', (type) => {
    app.registerVariable({ name: '$shared', useOption: () => ({ option: { value: '$shared' } }), useCtx: () => ({}) });
    const { result } = renderHook(() => useVariableOptions({ collectionField: undefined, form: undefined }), {
      wrapper: wrapperFor(type),
    });
    const names = result.current.map((item) => item.value);
    expect(names).toContain('$shared');
    expect(names).not.toContain('$customVariables');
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

  it.each([0, 7])('preserves saved action linkage rules for a count of %i', async (count) => {
    api.onPost('customVariables:parse?name=total').reply(200, { data: count });
    const action = (op: string) => ({
      type: 'void',
      title: op,
      'x-component': 'Action',
      'x-linkage-rules': [
        {
          conditionType: 'advanced',
          condition: { $and: [{ leftVar: expression, op, rightVar: true }] },
          actions: [{ operator: 'disabled' }],
        },
      ],
    });
    const schema = { type: 'object', properties: { empty: action('$empty'), notEmpty: action('$notEmpty') } };
    render(<SchemaComponent components={{ Action }} schema={schema} />, { wrapper: wrapperFor('menuItem') });
    await waitFor(() => expect(screen.getByText('$notEmpty').closest('button')).toBeDisabled());
    expect(screen.getByText('$empty').closest('button')).toBeEnabled();
  });

  it('shows the saved aggregate label and preserves the condition on submit', async () => {
    const condition = { $and: [{ leftVar: expression, op: '$notEmpty', rightVar: true }] };
    const form = createForm({ initialValues: { condition } });
    const schema = { type: 'object', properties: { condition: { type: 'object', 'x-component': 'LinkageFilter' } } };
    render(
      <FormProvider form={form}>
        <SchemaComponent components={{ LinkageFilter, Input: () => null }} schema={schema} />
      </FormProvider>,
      { wrapper: wrapperFor('menuItem') },
    );
    const field = await screen.findByTestId('left-filter-field');
    await waitFor(() => expect(field).toHaveTextContent('Custom Variables / Order count'));
    await act(() => userEvent.click(within(field).getByLabelText('variable-button')));
    expect(screen.getByText('Custom Variables').closest('li')).toHaveClass('ant-cascader-menu-item-disabled');
    expect(api.history.get.some((request) => request.url === 'customVariables:list')).toBe(false);
    await expect(form.submit()).resolves.toEqual({ condition });
  });

  it('keeps saved iframe content and data filters working without listing aggregates', async () => {
    const { result } = renderHook(
      () => ({ variables: useVariables(), locals: useLocalVariables(), dataScope: useParseDataScopeFilter() }),
      { wrapper: wrapperFor('iframeBlock') },
    );
    const { variables, locals, dataScope } = result.current;
    expect(dataScope.findVariable('$customVariables')).toBeDefined();
    await expect(getRenderContent(undefined, '<p>' + expression + '</p>', variables, locals, (s) => s)).resolves.toBe(
      '<p>7</p>',
    );
    await expect(dataScope.parseFilter({ total: { $eq: expression } })).resolves.toEqual({ total: { $eq: 7 } });
    expect(api.history.get.some((request) => request.url === 'customVariables:list')).toBe(false);
  });

  it('resolves saved badge expressions using the aggregate API', async () => {
    const { result } = renderHook(() => ({ locals: useLocalVariables(), variables: useVariables() }), {
      wrapper: wrapperFor('pageTab'),
    });
    await expect(result.current.variables.parseVariable(expression, result.current.locals)).resolves.toMatchObject({
      value: 7,
    });
  });
});
