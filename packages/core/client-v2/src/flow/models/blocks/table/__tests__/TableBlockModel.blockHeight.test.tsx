/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useRef } from 'react';
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { FlowEngine, FlowEngineProvider } from '@nocobase/flow-engine';
import { TableBlockModel } from '../../../..';
import { useBlockHeight } from '../utils';

const createRect = (height: number) => ({
  x: 0,
  y: 0,
  width: 100,
  height,
  top: 0,
  left: 0,
  right: 100,
  bottom: height,
  toJSON: () => {},
});

const setRect = (node: HTMLElement | null, height: number) => {
  if (!node) return;
  node.getBoundingClientRect = () => createRect(height);
};

const HeightProbe = ({
  heightMode,
  areaHeight,
  headerHeight,
  paginationHeight,
  depsKey,
}: {
  heightMode?: string;
  areaHeight: number;
  headerHeight: number;
  paginationHeight: number;
  depsKey: number;
}) => {
  const tableAreaRef = useRef<HTMLDivElement>(null);
  const scrollY = useBlockHeight({
    heightMode,
    tableAreaRef,
    deps: [depsKey],
  });

  return (
    <div>
      <div
        ref={(node) => {
          tableAreaRef.current = node;
          setRect(node, areaHeight);
        }}
      >
        <div
          className="ant-table-header"
          ref={(node) => {
            setRect(node, headerHeight);
          }}
        />
        <div
          className="ant-table-pagination"
          ref={(node) => {
            setRect(node, paginationHeight);
          }}
        />
      </div>
      <span data-testid="scroll">{scrollY === undefined ? 'undefined' : String(scrollY)}</span>
    </div>
  );
};

describe('TableBlockModel block height', () => {
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      } as any;
    }
  });

  afterAll(() => {
    globalThis.ResizeObserver = originalResizeObserver;
  });

  it.each(['fullHeight', 'specifyValue'])('preserves row nodes across the first %s measurement', async (heightMode) => {
    const engine = new FlowEngine();
    engine.registerModels({ TableBlockModel });
    engine.dataSourceManager.getDataSource('main').addCollection({ name: 'posts', filterTargetKey: 'id' });
    const model = engine.createModel<TableBlockModel>({
      use: 'TableBlockModel',
      stepParams: { resourceSettings: { init: { dataSourceKey: 'main', collectionName: 'posts' } } },
    });
    model.context.defineProperty('location', { value: { search: '' } });
    model.context.defineProperty('themeToken', { value: {} });
    model.setDecoratorProps({ heightMode });
    model.resource.setData([{ id: 1 }]);
    model.onMount();

    let firstRow: Element | null = null;
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      if (!this.querySelector('.ant-table')) return createRect(0);
      firstRow ??= this.querySelector('tr.ant-table-row');
      return createRect(300);
    });
    try {
      const { container } = render(<FlowEngineProvider engine={engine}>{model.renderComponent()}</FlowEngineProvider>);
      await waitFor(() =>
        expect(container.querySelector<HTMLElement>('.ant-table-body')?.style.maxHeight).toBe('300px'),
      );
      expect(firstRow).not.toBeNull();
      expect(container.querySelector('.ant-table-body tr.ant-table-row')).toBe(firstRow);
    } finally {
      rect.mockRestore();
      model.onUnmount();
    }
  });

  it('calculates scrollY when heightMode is fixed', async () => {
    render(
      <HeightProbe heightMode="specifyValue" areaHeight={300} headerHeight={40} paginationHeight={30} depsKey={1} />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('scroll').textContent).toBe('230');
    });
  });

  it('clears scrollY when heightMode is not fixed', async () => {
    const { rerender } = render(
      <HeightProbe heightMode="specifyValue" areaHeight={300} headerHeight={40} paginationHeight={30} depsKey={1} />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('scroll').textContent).toBe('230');
    });

    rerender(<HeightProbe heightMode="default" areaHeight={300} headerHeight={40} paginationHeight={30} depsKey={2} />);

    await waitFor(() => {
      expect(screen.getByTestId('scroll').textContent).toBe('undefined');
    });
  });
});
