/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { cleanup, fireEvent, render } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqlCodeBlock } from '../SqlCodeBlock';

vi.mock('@nocobase/client-v2', () => ({ useGlobalTheme: () => ({ isDarkTheme: false }) }));
vi.mock('../../locale', () => ({ useT: () => (key: string) => key }));

describe('SqlCodeBlock', () => {
  afterEach(cleanup);

  it('highlights the original SQL as read-only code and renders markup as text', () => {
    const sql = "SELECT '<b>Sales</b>' AS label,\n  amount\nFROM orders WHERE id = {{ctx.record.id}};\n";
    const { container, getByLabelText, getByRole } = render(<SqlCodeBlock sql={sql} />);
    const block = getByLabelText('SQL');
    expect(block.tagName).toBe('PRE');
    expect(block.querySelector('code')?.textContent).toBe(sql);
    expect(block.querySelector('code span[style]')).not.toBeNull();
    expect(block.querySelector('b')).toBeNull();
    expect(container.querySelector('textarea, input, [contenteditable="true"]')).toBeNull();
    expect(getByRole('button', { name: 'Copy SQL' }).getAttribute('type')).toBe('button');
  });

  it('copies the current query as plain text with its original whitespace', () => {
    const sql = "  SELECT '销售额' AS label,\n\t42 AS amount;\n";
    const { getByRole, rerender } = render(<SqlCodeBlock sql="SELECT 1" />);
    rerender(<SqlCodeBlock sql={sql} />);
    const setData = vi.fn();
    const original = document.execCommand;
    document.execCommand = () => {
      const event = new Event('copy', { bubbles: true, cancelable: true });
      Object.assign(event, { clipboardData: { clearData: vi.fn(), setData } });
      document.getSelection()?.anchorNode?.dispatchEvent(event);
      return true;
    };
    try {
      fireEvent.click(getByRole('button', { name: 'Copy SQL' }));
      expect(setData).toHaveBeenCalledWith('text/plain', sql);
    } finally {
      document.execCommand = original;
    }
  });
});
