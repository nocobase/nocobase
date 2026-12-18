/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ ctx: null as Record<string, unknown> | null }));

vi.mock('@nocobase/flow-engine', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    useFlowContext: () => holder.ctx,
    useFlowEngine: () => ({
      context: {
        t: (key: string) => key,
      },
    }),
  };
});

vi.mock('../../hooks/useWorkflowRuntimePaths', () => ({
  useWorkflowRuntimePaths: () => ({
    getWorkflowExecutionPath: (id: string | number) => `/workflow/executions/${id}`,
  }),
}));

import { ExecutionsDropdown } from '../ExecutionsDropdown';

describe('ExecutionsDropdown', () => {
  it('fetches neighboring executions with paginate disabled and minimal fields', async () => {
    const list = vi
      .fn()
      .mockResolvedValueOnce({ data: { data: [{ id: 9, status: 1, createdAt: '2026-06-16T07:00:00.000Z' }] } })
      .mockResolvedValueOnce({ data: { data: [{ id: 11, status: 1, createdAt: '2026-06-16T07:10:00.000Z' }] } });

    holder.ctx = {
      api: {
        resource: (name: string) => (name === 'executions' ? { list } : undefined),
      },
      router: { navigate: vi.fn() },
    };

    render(
      <ExecutionsDropdown execution={{ id: 10, key: 'wf-key', status: 1, createdAt: '2026-06-16T07:05:00.000Z' }} />,
    );

    fireEvent.click(screen.getByText('#10'));

    await waitFor(() => {
      expect(list).toHaveBeenCalledTimes(2);
    });

    expect(list).toHaveBeenNthCalledWith(1, {
      filter: { key: 'wf-key', id: { $lt: 10 } },
      sort: '-id',
      pageSize: 10,
      paginate: false,
      fields: ['id', 'status', 'createdAt'],
    });
    expect(list).toHaveBeenNthCalledWith(2, {
      filter: { key: 'wf-key', id: { $gt: 10 } },
      sort: 'id',
      pageSize: 10,
      paginate: false,
      fields: ['id', 'status', 'createdAt'],
    });
  });
});
