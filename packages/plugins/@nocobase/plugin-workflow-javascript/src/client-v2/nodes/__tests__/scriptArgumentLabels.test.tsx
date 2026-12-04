/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowContext, FlowContextProvider, type MetaTreeNode } from '@nocobase/flow-engine';
import { render, screen, waitFor } from '@testing-library/react';
import { Form } from 'antd';
import React, { useMemo } from 'react';
import { expect, it, vi } from 'vitest';

import { ScriptFieldset } from '../components/script';

vi.mock('../../locale', () => ({ useT: () => (key: string) => key }));
vi.mock('../../components/CodeEditor', () => ({ default: () => null }));

function createLoopItemTree(): MetaTreeNode[] {
  const fields = [
    { name: 'business_area', title: 'Business area', child: 'region', childTitle: 'Region' },
    { name: 'createdBy', title: 'Created by', child: 'id', childTitle: 'ID' },
  ];
  return [
    {
      name: 'item',
      title: 'Loop item',
      type: 'object',
      paths: ['item'],
      children: async () =>
        fields.map(({ name, title, child, childTitle }) => ({
          name,
          title,
          type: 'object',
          paths: ['item', name],
          children: async () => [{ name: child, title: childTitle, type: 'string', paths: ['item', name, child] }],
        })),
    },
  ];
}

vi.mock('@nocobase/plugin-workflow/client-v2', () => ({
  useWorkflowVariableOptions: () => useMemo(createLoopItemTree, []),
}));

it('shows full labels for saved script arguments referencing different branches of one loop item', async () => {
  const args = [
    { name: 'province', value: '{{item.business_area}}' },
    { name: 'regionDomain', value: '{{item.business_area.region}}' },
    { name: 'createdBy', value: '{{item.createdBy.id}}' },
  ];
  const context = new FlowContext();
  context.t = (key: string) => key;
  const onValuesChange = vi.fn();

  render(
    <FlowContextProvider context={context}>
      <Form initialValues={{ config: { arguments: args } }} onValuesChange={onValuesChange}>
        <ScriptFieldset />
      </Form>
    </FlowContextProvider>,
  );

  await waitFor(() => {
    const [province, regionDomain, createdBy] = screen.getAllByRole('button', { name: 'variable-tag' });
    expect(province).toHaveTextContent(/^Loop item \/ Business area$/);
    expect(regionDomain).toHaveTextContent('Loop item / Business area / Region');
    expect(createdBy).toHaveTextContent('Loop item / Created by / ID');
  });
  expect(onValuesChange).not.toHaveBeenCalled();
});
