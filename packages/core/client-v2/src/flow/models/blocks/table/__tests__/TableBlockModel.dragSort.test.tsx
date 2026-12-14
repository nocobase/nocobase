/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import * as flow from '@nocobase/flow-engine';
import { fireEvent, render } from '@testing-library/react';
import React, { ComponentProps, isValidElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import '@nocobase/client';
import { initDragSortParams } from '../dragSort';
import { TableBlockModel } from '../TableBlockModel';

function createTableModel() {
  const engine = new flow.FlowEngine();
  engine.registerModels({ TableBlockModel });

  const ds = engine.dataSourceManager.getDataSource('main');
  ds.addCollection({
    name: 'posts',
    filterTargetKey: 'id',
    fields: [
      { name: 'id', type: 'integer', interface: 'number' },
      { name: 'title', type: 'string', interface: 'input' },
      { name: 'sort', type: 'sort', interface: 'sort' },
    ],
  });

  return engine.createModel<TableBlockModel>({
    uid: 'posts-table',
    use: 'TableBlockModel',
    stepParams: {
      resourceSettings: {
        init: {
          dataSourceKey: 'main',
          collectionName: 'posts',
        },
      },
    },
  });
}

describe('TableBlockModel drag sorting settings', () => {
  it.each([false, true])(
    'sorts manually expanded rows and excludes collapsed descendants (defaultExpandAllRows=%s)',
    (defaultExpandAllRows) => {
      const model = createTableModel();
      model.context.defineProperty('location', { value: { search: '' } });
      model.context.defineProperty('themeToken', { value: {} });
      model.setProps({ treeTable: true, dragSort: true, dragSortBy: 'sort', defaultExpandAllRows });
      model.resource.setData([
        { id: 1, children: [{ id: 3, children: [{ id: 5 }, { id: 6 }] }, { id: 4 }] },
        { id: 2 },
      ]);
      const move = vi.spyOn(model.resource, 'runAction').mockResolvedValue({});
      vi.spyOn(model.resource, 'refresh').mockResolvedValue(undefined);
      let items: ComponentProps<typeof SortableContext>['items'];
      let drop: (event: DragEndEvent) => void;
      const provider = vi.spyOn(flow, 'DndProvider').mockImplementation(({ children, onDragEnd }) => {
        if (isValidElement<ComponentProps<typeof SortableContext>>(children) && children.type === SortableContext) {
          items = children.props.items;
          drop = onDragEnd;
        }
        return <>{children}</>;
      });

      model.onMount();
      try {
        const { getByRole, getAllByRole } = render(
          <flow.FlowEngineProvider engine={model.flowEngine}>{model.renderComponent()}</flow.FlowEngineProvider>,
        );
        if (defaultExpandAllRows) {
          expect(items).toEqual(['1', '3', '5', '6', '4', '2']);
          fireEvent.click(getAllByRole('button', { name: 'Collapse row' })[1]);
          fireEvent.click(getByRole('button', { name: 'Collapse row' }));
        }
        expect(items).toEqual(['1', '2']);
        fireEvent.click(getByRole('button', { name: 'Expand row' }));
        expect(items).toEqual(['1', '3', '4', '2']);
        fireEvent.click(getByRole('button', { name: 'Expand row' }));
        expect(items).toEqual(['1', '3', '5', '6', '4', '2']);
        const row = (id: string) => ({ id, data: { current: { sortable: { index: items.indexOf(id) } } } });
        drop({
          active: { ...row('6'), rect: { current: { initial: null, translated: null } } },
          over: { ...row('5'), rect: new DOMRect(), disabled: false },
          activatorEvent: new Event('pointerdown'),
          collisions: [],
          delta: { x: 0, y: -40 },
        });
        expect(move).toHaveBeenCalledWith('move', {
          method: 'post',
          params: { sourceId: 6, targetId: 5, sortField: 'sort' },
        });
        fireEvent.click(getAllByRole('button', { name: 'Collapse row' })[0]);
        expect(items).toEqual(['1', '2']);
      } finally {
        model.onUnmount();
        provider.mockRestore();
      }
    },
  );

  it('does not keep a deleted drag sort field in resource sort', () => {
    const model = createTableModel();

    model.setProps('dragSort', true);
    model.setProps('dragSortBy', 'sort');
    model.setProps('globalSort', ['title']);
    model.resource.setSort(['sort']);
    model.collection.fields.delete('sort');

    initDragSortParams(model);

    expect(model.getDragSortFieldName()).toBeUndefined();
    expect(model.resource.getSort()).toEqual(['title']);
  });

  it('hides the drag handle when the configured sort field was deleted', () => {
    const model = createTableModel();

    model.setProps('enableRowSelection', false);
    model.setProps('showIndex', false);
    model.setProps('dragSort', true);
    model.setProps('dragSortBy', 'sort');
    model.collection.fields.delete('sort');

    expect(model.getLeftAuxiliaryColumn()).toBeNull();
  });

  it('allows clearing the configured drag sort field and restores default sorting', () => {
    const model = createTableModel();
    const dragSortByStep = model.getFlow('tableSettings')?.steps?.dragSortBy;

    model.setProps('dragSort', true);
    model.setProps('dragSortBy', 'sort');
    model.setProps('globalSort', ['title']);
    model.resource.setSort(['sort']);

    const ctx = new flow.FlowRuntimeContext(model, 'tableSettings');
    const uiMode = typeof dragSortByStep?.uiMode === 'function' ? dragSortByStep.uiMode(ctx) : null;
    dragSortByStep?.handler(ctx, { dragSortBy: null });

    expect(uiMode).toMatchObject({
      type: 'select',
      key: 'dragSortBy',
      props: {
        allowClear: true,
      },
    });
    expect(model.props.dragSortBy).toBeNull();
    expect(model.resource.getSort()).toEqual(['title']);
  });

  it('ignores a deleted drag sort field submitted by settings', () => {
    const model = createTableModel();
    const dragSortByStep = model.getFlow('tableSettings')?.steps?.dragSortBy;

    model.setProps('dragSort', true);
    model.setProps('dragSortBy', 'sort');
    model.setProps('globalSort', ['title']);
    model.resource.setSort(['sort']);
    model.collection.fields.delete('sort');

    dragSortByStep?.handler(new flow.FlowRuntimeContext(model, 'tableSettings'), { dragSortBy: 'sort' });

    expect(model.props.dragSortBy).toBeNull();
    expect(model.resource.getSort()).toEqual(['title']);
  });

  it('restores default sorting when drag sorting is disabled', () => {
    const model = createTableModel();
    const dragSortStep = model.getFlow('tableSettings')?.steps?.dragSort;

    model.setProps('dragSort', true);
    model.setProps('dragSortBy', 'sort');
    model.setProps('globalSort', ['title']);
    model.resource.setSort(['sort']);

    dragSortStep?.handler(new flow.FlowRuntimeContext(model, 'tableSettings'), { dragSort: false });

    expect(model.props.dragSort).toBe(false);
    expect(model.resource.getSort()).toEqual(['title']);
  });
});
