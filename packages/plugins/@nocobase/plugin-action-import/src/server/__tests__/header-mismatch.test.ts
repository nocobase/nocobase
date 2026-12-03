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

describe('Excel import header diagnostics', () => {
  let app: MockServer;
  const columns = ['Name', 'Email', 'City', 'Postcode'].map((title) => ({
    defaultTitle: title,
    dataIndex: [title.toLowerCase()],
  }));

  beforeAll(async () => {
    app = await createMockServer({ plugins: ['error-handler', 'action-import'] });
    app.db.collection({
      name: 'addresses',
      fields: columns.map(({ dataIndex }) => ({ name: dataIndex[0], type: 'string' })),
    });
    await app.db.sync();
  });

  afterAll(async () => {
    await app.destroy();
  });

  function upload(rows: string[][], locale = 'en-US', importColumns = columns) {
    const sheet = XLSX.utils.aoa_to_sheet([]);
    XLSX.utils.sheet_add_aoa(sheet, rows, { origin: 'C3' });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Addresses');
    return app
      .agent()
      .post('/addresses:importXlsx')
      .set('X-Locale', locale)
      .field('columns', JSON.stringify(importColumns))
      .attach('file', XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }), 'addresses.xlsx');
  }

  it('lists unmatched titles and asks the user to download the Excel template again', async () => {
    const res = await upload([['Instructions'], [], ['Email', 'Name ', '  City\u00a0', 'Unknown']]);
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      'Unmatched column names: Name, City, Postcode. Please download the Excel template again.\nExpected headers: Name, Email, City, Postcode',
    );
  });

  it('reports each unmatched expected title once', async () => {
    const res = await upload([['Email', ' Name', 'Name ', 'City', 'Zip']], 'zh-CN');
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      '列名与模板不匹配：Name, Postcode。请重新下载 Excel 模板文件。\n预期列名：Name, Email, City, Postcode',
    );
  });

  it('recommends downloading a new template for a single unmatched column in Chinese', async () => {
    const res = await upload([['Name ']], 'zh-CN', columns.slice(0, 1));
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe('列名与模板不匹配：Name。请重新下载 Excel 模板文件。\n预期列名：Name');
  });

  it.each([
    {
      rows: [
        ['Email', 'City'],
        ['Name', 'Postcode'],
      ],
    },
    { rows: [['Email'], ['Unrelated text']] },
    { rows: [] },
  ])('keeps the expected list when the header row is ambiguous or unrecognizable: $rows', async ({ rows }) => {
    const res = await upload(rows);
    expect(res.status).toBe(400);
    expect(res.body.errors[0].message).toBe(
      'The column headers do not match the template. Please download the Excel template again.\nExpected headers: Name, Email, City, Postcode',
    );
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
