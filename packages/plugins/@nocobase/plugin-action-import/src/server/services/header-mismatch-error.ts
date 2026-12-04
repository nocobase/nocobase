/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import * as XLSX from 'xlsx';
import { ImportValidationError } from '../errors';

export class HeaderMismatchDiagnostics {
  constructor(
    readonly rowNumber: number,
    private readonly expectedHeaders: string[],
  ) {}

  worksheetError(sheet: XLSX.WorkSheet, raw = true) {
    const row = this.rowNumber - 1;
    const bounds = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
    const [cells] = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      range: { s: { r: row, c: bounds.s.c }, e: { r: row, c: bounds.e.c } },
      raw,
    });
    return this.rowError(cells);
  }

  rowError(cells: readonly unknown[] = []) {
    const actual = new Set(cells);
    const missing = [...new Set(this.expectedHeaders)].filter((title) => !actual.has(title));
    if (missing.length) {
      return new ImportValidationError(
        'Excel row {{row}} is missing template columns: {{missing}}. Please download the Excel template again.',
        { row: this.rowNumber, missing: missing.join(', ') },
      );
    }
    return new ImportValidationError(
      'The column headers do not match the template. Please download the Excel template again.',
    );
  }
}
