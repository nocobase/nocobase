/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createMockServer, MockServer } from '@nocobase/test';
import * as XLSX from 'xlsx';

describe('Excel import diagnostics', () => {
  let app: MockServer;
  const columns = ['Name', 'Email', 'City', 'Postcode'].map((title) => ({
    defaultTitle: title,
    dataIndex: [title.toLowerCase()],
  }));

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['error-handler', 'action-import'] });
    app.db.collection({
      name: 'addresses',
      fields: [
        ...columns.map(({ dataIndex }) => ({ name: dataIndex[0], type: 'string' })),
        { name: 'metadata', type: 'json', interface: 'json' },
      ],
    });
    await app.db.sync();
  });

  afterAll(async () => {
    await app.destroy();
  });

  function upload(rows: string[][], locale = 'en-US', importColumns = columns, explain = '', templateHeaderRow = '') {
    const sheet = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.sheet_add_aoa(sheet, rows, { origin: 'C1' });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Addresses');
    return app
      .agent()
      .post('/addresses:importXlsx')
      .set('X-Locale', locale)
      .field('columns', JSON.stringify(importColumns))
      .field('explain', explain)
      .field('templateHeaderRow', templateHeaderRow)
      .attach('file', XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }), 'addresses.xlsx');
  }

  it('uses the physical template row after multiline instructions, a separator and a field description', async () => {
    const importColumns = columns.map((column, i) => ({ ...column, description: i === 0 ? 'Required' : '' }));
    const res = await upload(
      [
        ['Instructions'],
        ['Second line'],
        [],
        ['Name：Required'],
        ['Email', 'Name ', 'City'],
        ['Name', 'Postcode', 'City'],
      ],
      'en-US',
      importColumns,
      'Instructions\nSecond line',
    );
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      'Excel row 5 is missing template columns: Name, Postcode. Please download the Excel template again.',
    );
  });

  it.each([
    { headers: ['城市', '邮箱 ', '姓名'], missing: '邮箱' },
    { headers: ['城市', '姓名'], missing: '邮箱' },
    { headers: ['全名', '电子邮件', '所在地'], missing: '姓名, 邮箱, 城市' },
    { headers: [], missing: '姓名, 邮箱, 城市' },
  ])('reports only the columns missing from the first row: $headers', async ({ headers, missing }) => {
    const importColumns = ['姓名', '邮箱', '城市'].map((defaultTitle, i) => ({ ...columns[i], defaultTitle }));
    const res = await upload([headers, ['姓名', '邮箱', '上海']], 'zh-CN', importColumns);
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      `Excel 第 1 行表头与模板不匹配，缺少列：${missing}。请重新下载 Excel 模板文件。`,
    );
  });

  it('uses the row supplied by clients that render translated, multiline field descriptions', async () => {
    const importColumns = [{ ...columns[0], description: '{{ translation }}' }];
    const res = await upload([['First line'], ['Second line'], ['Full name']], 'en-US', importColumns, '', '3');
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      'Excel row 3 is missing template columns: Name. Please download the Excel template again.',
    );
  });

  it('lists all expected titles when the file ends before the template header row', async () => {
    const res = await upload([['Name', 'Email']], 'en-US', columns, 'Instructions');
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      'Excel row 2 is missing template columns: Name, Email, City, Postcode. Please download the Excel template again.',
    );
  });

  it('translates field parsing errors and retains the row, field and parser message', async () => {
    const res = await upload([['Metadata'], ['{broken']], 'zh-CN', [
      { defaultTitle: 'Metadata', dataIndex: ['metadata'] },
    ]);
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toMatch(/^第 1 行的字段 metadata 解析失败：.+/);
  });

  it('still imports reordered exact headers after a partial match', async () => {
    const res = await upload([
      ['Name', 'Email'],
      ['Email', 'City', 'Postcode', 'Name'],
      ['test@example.com', 'Paris', '75001', 'Alice'],
    ]);
    expect(res.status).toBe(200);
    const record = await app.db.getRepository('addresses').findOne();
    expect(record.get('name')).toBe('Alice');
    expect(record.get('email')).toBe('test@example.com');
  });
});
