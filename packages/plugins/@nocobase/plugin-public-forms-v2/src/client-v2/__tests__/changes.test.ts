/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { describe, expect, it } from 'vitest';
import type { FormDefinition, FormField } from '../../common/types';
import { describeChanges } from '../changes';

const t = (key: string) => key;
const field = (name: string, extra: Partial<FormField> = {}): FormField => ({
  name,
  kind: 'text',
  label: name,
  required: false,
  conditional: false,
  rules: null,
  ...extra,
});
const definition = (fields: FormField[], extra: Partial<FormDefinition> = {}): FormDefinition => ({
  title: 'Form',
  description: '',
  fields,
  workflows: [],
  ...extra,
});
const changes = (published: FormDefinition | null, draft: FormDefinition | null, dirty = true) =>
  describeChanges({ published, draft, dirty }, t).map(({ type, text }) => `${type}: ${text}`);

describe('describeChanges', () => {
  it('lists added, changed and removed fields', () => {
    const before = definition([field('a'), field('b'), field('c')]);
    const after = definition([field('a', { required: true, label: 'A' }), field('c'), field('d')]);
    expect(changes(before, after)).toEqual(['changed: A (Label, Required)', 'added: d', 'removed: b']);
  });

  it('notices the order, the texts and the workflows', () => {
    const before = definition([field('a'), field('b')]);
    const after = definition([field('b'), field('a')], { title: 'Other', workflows: ['w'] });
    expect(changes(before, after)).toEqual([
      'changed: Order of fields',
      'changed: Title and description',
      'changed: Workflows',
    ]);
  });

  it('ignores the order of keys', () => {
    const file = { target: 'attachments', multiple: true, maxCount: 1, maxSizeMB: 1, types: ['png'] };
    const reversed = Object.fromEntries(Object.entries(file).reverse()) as typeof file;
    expect(changes(definition([field('a', { file })]), definition([field('a', { file: reversed })]), false)).toEqual(
      [],
    );
  });

  it('looks into sub-tables', () => {
    const lines = (maxRows: number, fields: FormField[]) =>
      field('lines', { kind: 'nested', nested: { target: 'lines', multiple: true, maxRows, fields } });
    const before = definition([lines(20, [field('a'), field('b')])]);
    const after = definition([lines(5, [field('a', { required: true }), field('c')])]);
    expect(changes(before, after)).toEqual([
      'changed: lines (Number of rows)',
      'changed: lines / a (Required)',
      'added: lines / c',
      'removed: lines / b',
    ]);
    const relation = field('lines', { kind: 'relation' });
    expect(changes(definition([relation]), definition([lines(20, [field('a')])]))).toContain(
      'changed: lines (Component)',
    );
  });

  it('says so when only the appearance differs', () => {
    const same = definition([field('a')]);
    expect(changes(same, same)).toEqual(['changed: Layout, texts, default values or linkage rules']);
    expect(changes(same, same, false)).toEqual([]);
  });

  it('has nothing to compare before the first publication', () => {
    expect(changes(null, definition([field('a')]))).toEqual([]);
  });
});
