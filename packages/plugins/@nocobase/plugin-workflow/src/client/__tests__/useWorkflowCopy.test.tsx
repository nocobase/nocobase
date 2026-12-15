/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { act, fireEvent, renderHook, screen, waitFor, within } from '@testing-library/react';
import { App } from 'antd';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useWorkflowCopy } from '../../shared/useWorkflowCopy';

describe('useWorkflowCopy', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('finishes a fast copy without opening a dialog', async () => {
    const { result } = renderHook(() => useWorkflowCopy('Copying workflow…', async () => {}), { wrapper: App });
    await act(() => result.current.runCopy());
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each(['success', 'failure'])('blocks interaction after one second and closes on %s', async (outcome) => {
    let finish: () => void;
    const copy = vi.fn(
      () =>
        new Promise<void>((resolve, reject) => {
          finish = outcome === 'success' ? resolve : () => reject(new Error('copy failed'));
        }),
    );
    const { result } = renderHook(() => useWorkflowCopy('Copying version…', copy), { wrapper: App });
    let request: Promise<void>;
    await act(async () => {
      request = result.current.runCopy();
      expect(result.current.runCopy()).toBe(request);
    });
    expect(copy).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    vi.useRealTimers();
    const dialog = screen.getByRole('dialog');
    await waitFor(() => expect(dialog).toBeVisible());
    expect(within(dialog).getByRole('status')).toHaveTextContent('Copying version…');
    expect(document.body.querySelector('.ant-modal-mask')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button')).toBeNull();
    const backdrop = dialog.parentElement;
    if (!backdrop) {
      throw new Error('Missing dialog backdrop');
    }
    fireEvent.click(backdrop);
    fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
    expect(screen.getByRole('dialog')).toBeVisible();

    await act(async () => {
      finish();
      if (outcome === 'success') {
        await request;
      } else {
        await expect(request).rejects.toThrow('copy failed');
      }
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(result.current.copying).toBe(false);
  });
});
