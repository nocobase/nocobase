/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import enUS from '../../locale/en-US.json';
import zhCN from '../../locale/zh-CN.json';
import { SUCCESS_TEXT, SUCCESS_TEXTS } from '../../common/constants';
import { translateTitle } from '../locale';

describe('locale', () => {
  it('has the same texts and variables in both languages', () => {
    const variables = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();
    expect(Object.keys(zhCN)).toEqual(Object.keys(enUS));
    for (const [key, text] of Object.entries(zhCN)) {
      expect([key, variables(text)]).toEqual([key, variables(key)]);
    }
  });

  it('recognizes the text that a new form starts with', () => {
    expect(SUCCESS_TEXTS).toEqual([enUS[SUCCESS_TEXT], zhCN[SUCCESS_TEXT]]);
  });

  it('translates the titles of built-in fields', () => {
    const t = (key: string, options?: Record<string, unknown>) => `${options?.ns ?? ''}[${key}]`;
    expect(translateTitle('{{t("Created at")}} / {{t("A", { "ns": "x" })}}', t)).toBe('[Created at] / x[A]');
  });
});
