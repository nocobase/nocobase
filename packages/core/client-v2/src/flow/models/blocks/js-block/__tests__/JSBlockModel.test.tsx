/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { App, ConfigProvider } from 'antd';
import { act, render, waitFor } from '@nocobase/test/client';
import { describe, expect, it, vi } from 'vitest';
import { FlowEngine, FlowEngineProvider } from '@nocobase/flow-engine';
import { JSBlockModel } from '../JSBlock';

function createJSBlock(uid: string, showBlockCard?: boolean, decoratorProps?: Record<string, unknown>) {
  const engine = new FlowEngine();
  engine.registerModels({ JSBlockModel });
  const model = engine.createModel<JSBlockModel>({
    use: 'JSBlockModel',
    uid,
    stepParams:
      typeof showBlockCard === 'boolean'
        ? {
            jsSettings: {
              showBlockCard: {
                showBlockCard,
              },
            },
          }
        : undefined,
  });
  model.setDecoratorProps({
    className: 'custom-js-block-shell',
    style: {
      minHeight: 120,
    },
    ...(decoratorProps || {}),
  });
  return { engine, model };
}

function renderBlock(engine: FlowEngine, model: JSBlockModel) {
  return render(
    <FlowEngineProvider engine={engine}>
      <ConfigProvider>
        <App>{model.render()}</App>
      </ConfigProvider>
    </FlowEngineProvider>,
  );
}

describe('JSBlockModel', () => {
  it.each([true, false])('binds only saved JS runs with explicit version = %s', async (versioned) => {
    const { engine, model } = createJSBlock('js-block-sql', false);
    const request = vi.fn(async (options: { url: string; data?: Record<string, unknown> }) => ({
      data: { data: options.url === 'flowSql:getBind' ? { needsBinding: true } : [] },
    }));
    engine.context.defineProperty('api', { value: { request } });
    engine.context.defineProperty('role', { value: 'root' });
    const code = `
      await ctx.sql.runById('old-report');
      ctx.initResource('SQLResource');
      ctx.resource.setFilterByTk('old-paged');
      await ctx.resource.refresh();
    `;
    model.setStepParams('jsSettings', 'runJs', versioned ? { code, version: 'v2' } : { code });
    renderBlock(engine, model);
    const calls = () => request.mock.calls.map(([options]) => options.url);
    const expected = ['flowSql:getBind', 'flowSql:runById', 'flowSql:getBind', 'flowSql:runById'];
    await model.applyFlow('jsSettings');
    await waitFor(() => expect(calls()).toEqual(expected), { timeout: 3000 });
    expect(request.mock.calls[1][0].data).toMatchObject({
      uid: 'old-report',
      sqlContext: { modelUid: model.uid, recovery: true },
    });
    expect(request.mock.calls[3][0].data).toMatchObject({
      uid: 'old-paged',
      sqlContext: { modelUid: model.uid, recovery: true },
    });
    request.mockClear();
    await engine.flowSettings.enable();
    const draft = `
      const uid='draft-report';
      await ctx.sql.save({uid,sql:'select 42 as n'});
      await ctx.sql.runById(uid);
      ctx.useResource('SQLResource');
      ctx.resource.setFilterByTk(uid);
      await ctx.resource.refresh();
    `;
    await model.applyFlow('jsSettings', { preview: { code: draft } });
    await waitFor(
      () =>
        expect(calls()).toEqual([
          'flowSql:save',
          'flowSql:getBind',
          'flowSql:runById',
          'flowSql:getBind',
          'flowSql:runById',
        ]),
      { timeout: 3000 },
    );
    expect(request.mock.calls[0][0].data).toEqual({ uid: 'draft-report', sql: 'select 42 as n' });
    for (const i of [2, 4]) expect(request.mock.calls[i][0].data).not.toHaveProperty('sqlContext.recovery');
    request.mockClear();
    await engine.flowSettings.disable();
    await model.applyFlow('jsSettings');
    await waitFor(() => expect(calls()).toEqual(expected), { timeout: 3000 });
    expect(request.mock.calls[3][0].data).toMatchObject({
      uid: 'old-paged',
      sqlContext: { modelUid: model.uid, recovery: true },
    });
  });

  it('renders with the outer block card by default', () => {
    const { engine, model } = createJSBlock('js-block-with-card');
    const { container } = renderBlock(engine, model);
    const host = container.querySelector('#model-js-block-with-card');

    expect(host).toBeTruthy();
    expect(host?.classList.contains('ant-card')).toBe(true);
    expect(host?.classList.contains('code-block')).toBe(true);
    expect(host?.classList.contains('custom-js-block-shell')).toBe(true);
  });

  it('renders a plain host without the outer card when showBlockCard is false', () => {
    const { engine, model } = createJSBlock('js-block-without-card', false, {
      showCard: true,
    });
    const { container } = renderBlock(engine, model);
    const host = container.querySelector('#model-js-block-without-card') as HTMLElement | null;

    expect(container.querySelector('.ant-card')).toBeNull();
    expect(host).toBeInstanceOf(HTMLDivElement);
    expect(host?.classList.contains('code-block')).toBe(true);
    expect(host?.classList.contains('custom-js-block-shell')).toBe(true);
    expect(host?.style.minHeight).toBe('120px');
    expect(model.context.ref.current).toBe(host?.firstElementChild);
  });

  it('keeps an empty cardless block reachable only while the UI editor is active', async () => {
    const { engine, model } = createJSBlock('js-block-empty-without-card', false, { style: undefined });
    await engine.flowSettings.disable();
    const { container } = renderBlock(engine, model);
    const host = container.querySelector('#model-js-block-empty-without-card') as HTMLElement;
    const content = model.context.ref.current;

    expect(host.style.minHeight).toBe('0');
    await act(async () => {
      await engine.flowSettings.enable();
    });
    await waitFor(() => expect(host.style.minHeight).toBe('40px'));
    expect(model.context.ref.current).toBe(content);
    expect(container.querySelector('.ant-card')).toBeNull();

    await act(async () => {
      await engine.flowSettings.disable();
    });
    await waitFor(() => expect(host.style.minHeight).toBe('0'));
    expect(model.context.ref.current).toBe(content);
  });

  it('keeps cardless specified-height content scrollable inside the plain host', () => {
    const { engine, model } = createJSBlock('js-block-without-card-height', false, {
      heightMode: 'specifyValue',
      height: 80,
      style: undefined,
    });
    const { container } = renderBlock(engine, model);
    const host = container.querySelector('#model-js-block-without-card-height') as HTMLElement | null;
    const overflowContent = document.createElement('div');
    overflowContent.style.height = '200px';
    model.context.ref.current?.appendChild(overflowContent);

    expect(host?.style.height).toBe('80px');
    expect(host?.style.minHeight).toBe('0');
    expect(host?.style.overflow).toBe('auto');
    expect(model.context.ref.current?.firstElementChild).toBe(overflowContent);
  });

  it('calculates cardless full-height on the plain host', () => {
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 500,
    });
    const rectSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      if ((this as HTMLElement).id === 'model-js-block-without-card-full-height') {
        return {
          x: 0,
          y: 150,
          top: 150,
          left: 0,
          bottom: 150,
          right: 0,
          width: 0,
          height: 0,
          toJSON: () => ({}),
        } as DOMRect;
      }
      return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        bottom: 0,
        right: 0,
        width: 0,
        height: 0,
        toJSON: () => ({}),
      } as DOMRect;
    });

    try {
      const { engine, model } = createJSBlock('js-block-without-card-full-height', false, {
        heightMode: 'fullHeight',
        style: undefined,
      });
      const { container } = renderBlock(engine, model);
      const host = container.querySelector('#model-js-block-without-card-full-height') as HTMLElement | null;

      expect(parseInt(host?.style.height || '0', 10)).toBeGreaterThan(0);
      expect(host?.style.overflow).toBe('auto');
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: originalInnerHeight,
      });
    }
  });
});
