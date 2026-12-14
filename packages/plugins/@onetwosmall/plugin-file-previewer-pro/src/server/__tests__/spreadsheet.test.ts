/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { isNormalizableSpreadsheet, normalizeWorkbook, normalizeWorksheetXml } from '../spreadsheet';

const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

const buildWorkbook = async (sheetXml: string): Promise<Buffer> => {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${SHEET_NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  );
  zip.file(
    'xl/worksheets/sheet1.xml',
    `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="${SHEET_NS}">${sheetXml}</worksheet>`,
  );
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
};

const readSheet = async (buffer: Buffer): Promise<string> => {
  const zip = await JSZip.loadAsync(buffer);
  return zip.files['xl/worksheets/sheet1.xml'].async('string');
};

describe('normalizeWorksheetXml', () => {
  it('adds row and cell references to a position-only sheet', () => {
    const xml =
      '<sheetData><row><c t="inlineStr"><is><t>A</t></is></c><c t="inlineStr"><is><t>B</t></is></c></row><row><c t="inlineStr"><is><t>C</t></is></c></row></sheetData>';
    const out = normalizeWorksheetXml(xml);
    expect(out).toContain('<row r="1">');
    expect(out).toContain('<c r="A1" t="str"><v>A</v></c>');
    expect(out).toContain('<c r="B1" t="str"><v>B</v></c>');
    expect(out).toContain('<row r="2">');
    expect(out).toContain('<c r="A2" t="str"><v>C</v></c>');
    expect(out).not.toContain('inlineStr');
  });

  it('keeps existing references and only fills the gaps', () => {
    const xml = '<sheetData><row r="5"><c r="C5" t="s"><v>0</v></c><c t="n"><v>42</v></c></row></sheetData>';
    const out = normalizeWorksheetXml(xml);
    expect(out).toContain('<c r="C5" t="s"><v>0</v></c>');
    expect(out).toContain('<c r="D5" t="n"><v>42</v></c>');
  });

  it('joins rich text runs of an inline string', () => {
    const xml = '<sheetData><row><c t="inlineStr"><is><t>Hello </t><r><t>world</t></r></is></c></row></sheetData>';
    expect(normalizeWorksheetXml(xml)).toContain('<v>Hello world</v>');
  });

  it('leaves a modern sheet untouched', () => {
    const xml = '<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData>';
    expect(normalizeWorksheetXml(xml)).toBe(xml);
  });
});

describe('normalizeWorkbook', () => {
  it('rewrites a workbook whose cells have no references', async () => {
    const input = await buildWorkbook(
      '<sheetData><row><c t="inlineStr"><is><t>单号</t></is></c><c t="inlineStr"><is><t>INQ-1</t></is></c></row></sheetData>',
    );
    const output = normalizeWorkbook(input);
    expect(output).not.toBeNull();
    const sheet = await readSheet(output as Buffer);
    expect(sheet).toContain('r="A1"');
    expect(sheet).toContain('<v>单号</v>');
    expect(sheet).not.toContain('inlineStr');
  });

  it('returns null when nothing needs changing', async () => {
    const input = await buildWorkbook('<sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row></sheetData>');
    expect(normalizeWorkbook(input)).toBeNull();
  });

  it('returns null for data that is not a workbook', () => {
    expect(normalizeWorkbook(Buffer.from('PK not really a zip'))).toBeNull();
    expect(normalizeWorkbook(Buffer.from('%PDF-1.4'))).toBeNull();
  });
});

describe('isNormalizableSpreadsheet', () => {
  it('accepts the zip based spreadsheet formats only', () => {
    expect(isNormalizableSpreadsheet('xlsx')).toBe(true);
    expect(isNormalizableSpreadsheet('.XLSM')).toBe(true);
    expect(isNormalizableSpreadsheet('docx')).toBe(false);
    expect(isNormalizableSpreadsheet('xls')).toBe(false);
    expect(isNormalizableSpreadsheet(undefined)).toBe(false);
  });
});
