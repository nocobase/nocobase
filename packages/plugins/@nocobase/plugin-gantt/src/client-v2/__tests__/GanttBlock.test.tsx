/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowEngineProvider } from '@nocobase/flow-engine';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { createPortal } from 'react-dom';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { GanttBlockModel } from '../models/GanttBlockModel';
import { GanttBlock } from '../models/components/GanttBlock';

function renderGantt() {
  vi.stubGlobal(
    'ResizeObserver',
    vi.fn(() => ({ observe: vi.fn(), disconnect: vi.fn() })),
  );
  const engine = new FlowEngine();
  engine.context.defineProperty('themeToken', { value: { controlHeight: 32 } });
  engine.registerModels({ GanttBlockModel });
  engine.dataSourceManager.getDataSource('main').addCollection({
    name: 'tasks',
    fields: [{ name: 'startAt', type: 'datetime', interface: 'datetime' }],
  });
  const model = engine.createModel<GanttBlockModel>({
    use: 'GanttBlockModel',
    stepParams: { resourceSettings: { init: { dataSourceKey: 'main', collectionName: 'tasks' } } },
  });
  const widthInput = createPortal(<input type="number" aria-label="Custom column width" />, document.body);
  model.getColumns = () => [{ key: 'title', title: <span>Title{widthInput}</span> }];
  const { container } = render(
    <FlowEngineProvider engine={engine}>
      <GanttBlock model={model} />
    </FlowEngineProvider>,
  );
  const chart = container.querySelector('.ganttHeader').parentElement;
  Object.defineProperty(chart, 'scrollWidth', { value: 1000 });
  return chart;
}

describe('GanttBlock keyboard navigation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('allows typing and arrow keys in a column settings popup without scrolling the chart', async () => {
    const chart = renderGantt();
    const input = screen.getByRole('spinbutton', { name: 'Custom column width' });
    await userEvent.type(input, '235');
    expect(input).toHaveValue(235);
    expect(fireEvent.keyDown(input, { key: 'ArrowRight' })).toBe(true);
    expect(chart.scrollLeft).toBe(0);
  });

  test('scrolls with arrow keys on the chart wrapper and lets Tab move focus', async () => {
    const chart = renderGantt();
    const wrapper = chart.closest<HTMLDivElement>('div[tabindex="0"]');
    wrapper.focus();
    expect(fireEvent.keyDown(wrapper, { key: 'ArrowRight' })).toBe(false);
    expect(chart.scrollLeft).toBeGreaterThan(0);

    await userEvent.tab();
    expect(wrapper).not.toHaveFocus();
  });
});
