/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { FlowEngine, FlowModel } from '@nocobase/flow-engine';
import { describe, expect, it, vi } from 'vitest';
import type { PublicField } from '../../common/types';
import { ApiError } from '../api';
import { createOptionsApi } from '../runtime/optionsApi';
import { Uploads } from '../runtime/uploads';
import { invalidFields, keepValues, toSubmission } from '../runtime/values';

const field = (name: string, kind: PublicField['kind'], extra: Partial<PublicField> = {}): PublicField => ({
  name,
  kind,
  label: name,
  ...extra,
});

describe('toSubmission', () => {
  it('reduces records and files to their keys', () => {
    const fields = [
      field('one', 'relation'),
      field('many', 'relation', { multiple: true }),
      field('files', 'file'),
      field('photo', 'file'),
    ];
    const values = {
      one: { key: '1', title: 'A' },
      many: [{ key: '1', title: 'A' }, { key: '2' }],
      files: [{ id: 'x', filename: 'x.png' }],
      photo: { id: 'y', filename: 'y.png' },
    };
    expect(toSubmission(fields, values)).toEqual({ one: '1', many: ['1', '2'], files: ['x'], photo: ['y'] });
  });

  it('wraps a single record when the field holds several', () => {
    expect(toSubmission([field('many', 'relation', { multiple: true })], { many: { key: '1' } })).toEqual({
      many: ['1'],
    });
  });

  it('sends the record that was chosen in a cascader, once and without its parents', () => {
    const fields = [field('one', 'relation'), field('many', 'relation', { multiple: true })];
    const parent = { key: '1', title: 'A', parent: null };
    const value = { key: '2', title: 'B', parent };
    expect(toSubmission(fields, { one: value, many: [value, [], parent, value] })).toEqual({
      one: '2',
      many: ['2', '1'],
    });
    expect(toSubmission(fields, { one: null, many: [[]] })).toEqual({});
  });

  it('formats dates and leaves out empty values and unknown fields', () => {
    const fields = [field('a', 'datetime'), field('b', 'datetimeNoTz'), field('c', 'text'), field('d', 'boolean')];
    const values = { a: new Date('2026-01-02T03:04:05Z'), b: '2026-01-02', c: '', d: false, other: 'x' };
    expect(toSubmission(fields, values)).toEqual({
      a: '2026-01-02T03:04:05.000Z',
      b: '2026-01-02 00:00:00',
      d: false,
    });
  });
});

const lines = (kind: PublicField['kind'] = 'text') =>
  field('lines', 'nested', {
    nested: { multiple: true, fields: [field('name', kind), field('product', 'relation', { multiple: false })] },
  });
const customer = field('customer', 'nested', { nested: { multiple: false, fields: [field('name', 'text')] } });

describe('sub-forms and sub-tables', () => {
  it('send the published fields of every row and nothing that the table notes down', () => {
    const values = {
      customer: { name: 'Ann', id: 1 },
      lines: [
        { __is_new__: true, __index__: 'a', name: 'one', product: { key: '1', title: 'A' } },
        { __is_new__: true, __index__: 'b', name: undefined, product: null },
      ],
    };
    expect(toSubmission([customer, lines()], values)).toEqual({
      customer: { name: 'Ann' },
      lines: [{ name: 'one', product: '1' }, {}],
    });
  });

  it('find the field of an error', () => {
    const errors = {
      'lines.1.name': 'REQUIRED',
      'customer.name': 'TOO_LONG',
      lines: 'TOO_MANY',
      other: 'INVALID',
    } as const;
    expect(invalidFields([customer, lines()], errors).map(({ name, field }) => [name, field.name])).toEqual([
      [['lines', 1, 'name'], 'name'],
      [['customer', 'name'], 'name'],
      [['lines'], 'lines'],
    ]);
  });

  it('are kept for a new version only when their fields are the same', () => {
    const values = { lines: [{ name: 'x' }] };
    expect(keepValues([lines()], [lines()], values)).toEqual(values);
    expect(keepValues([lines()], [lines('number')], values)).toEqual({});
    expect(keepValues([lines()], [field('lines', 'relation')], values)).toEqual({});
  });
});

describe('keepValues', () => {
  it('drops fields that are gone or have another kind', () => {
    const before = [field('a', 'text'), field('b', 'text'), field('c', 'text')];
    const after = [field('a', 'text'), field('b', 'number'), field('d', 'text')];
    expect(keepValues(before, after, { a: '1', b: '2', c: '3' })).toEqual({ a: '1' });
  });
});

describe('createOptionsApi', () => {
  const load = vi.fn(async () => [{ value: '1', label: 'A' }]);
  const api = createOptionsApi(load);

  it('answers the request of the select component', async () => {
    const filter = JSON.stringify({ $and: [{ 'title.$includes': 'pump' }] });
    const response = await api.request({ url: 'product__options:list', params: { filter, page: 2 } });
    expect(load).toHaveBeenCalledWith('product', 'pump', 2);
    expect(response.data).toEqual({ data: [{ key: '1', title: 'A' }], meta: { page: 2 } });
  });

  it('knows the relation fields of a sub-table', async () => {
    await api.request({ url: 'lines/product__options:list' });
    expect(load).toHaveBeenLastCalledWith('lines.product', '', 1);
  });

  it('asks for everything without a search', async () => {
    await api.request({ url: 'product__options:list' });
    expect(load).toHaveBeenLastCalledWith('product', '', 1);
  });

  it.each(['products:list', 'form:create', 'product__options:get', 'product__options:list/../users:list', ''])(
    'refuses %s',
    async (url) => {
      load.mockClear();
      await expect(api.request({ url })).rejects.toThrow('not available');
      expect(load).not.toHaveBeenCalled();
      expect(() => api.resource('users')).toThrow('not available');
    },
  );
});

describe('Uploads', () => {
  const setup = (
    maxCount: number,
    upload = async (_field: string, file: File) => ({ id: file.name, name: file.name, size: 1 }),
  ) => {
    const report = vi.fn();
    const uploads = new Uploads(upload, report);
    const engine = new FlowEngine();
    engine.registerModels({ FlowModel });
    const model = engine.createModel({ use: 'FlowModel' });
    const onChange = vi.fn((value: unknown) => model.setProps({ value }));
    model.setProps({ onChange });
    uploads.attach(model, field('files', 'file', { file: { maxCount, maxSizeMB: 1, types: ['png'] } }));
    const send = async (name: string) => {
      const callbacks = { onSuccess: vi.fn(), onError: vi.fn() };
      const file = new File(['x'], name);
      await model.dispatchEvent('customRequest', { fileData: { file, ...callbacks } });
      return callbacks;
    };
    return { uploads, report, onChange, send };
  };

  it('hands the token to the component', async () => {
    const { uploads, report, onChange, send } = setup(2);
    const { onSuccess } = await send('a.png');
    expect(onSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a.png', filename: 'a.png', title: 'a', extname: '.png' }),
    );
    expect(uploads.isBusy).toBe(false);
    expect(report).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the files that were uploaded when another one fails', async () => {
    const { report, onChange, send } = setup(3, async (_field, file) => {
      if (file.name === 'bad.png') {
        throw new ApiError('FILE_TYPE_NOT_ALLOWED');
      }
      return { id: file.name, name: file.name, size: 1 };
    });
    const [, bad] = await Promise.all([send('a.png'), send('bad.png')]);
    expect(bad.onError).toHaveBeenCalled();
    expect(report).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'a.png' })]);
  });

  it('does not send more files than allowed', async () => {
    const upload = vi.fn(async (_field: string, file: File) => ({ id: file.name, name: file.name, size: 1 }));
    const { report, send } = setup(1, upload);
    await Promise.all([send('a.png'), send('b.png')]);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(report.mock.calls[0][0]).toMatchObject({ code: 'TOO_MANY_FILES' });
  });
});
