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

export function headerMismatchError(expectedHeaders: string[], missing: string[] = []) {
  const headers = expectedHeaders.join(', ');
  if (missing.length) {
    return new ImportValidationError(
      'Unmatched column names: {{missing}}. Please download the Excel template again.\nExpected headers: {{headers}}',
      { missing: missing.join(', '), headers },
    );
  }
  return new ImportValidationError(
    'The column headers do not match the template. Please download the Excel template again.\nExpected headers: {{headers}}',
    { headers },
  );
}

type HeaderRow = Record<string, unknown> & { __rowNum__: number };
type HeaderCells = HeaderRow | readonly unknown[];

export class HeaderMismatchDiagnostics {
  private readonly expected: Set<string>;
  private readonly exactMatches = new Set<string>();
  private bestScore = 0;
  private candidate?: { cells: HeaderCells; row: number };

  constructor(private readonly expectedHeaders: string[]) {
    this.expected = new Set(expectedHeaders);
  }

  inspectRow(cells: HeaderCells, row: number) {
    const matches = new Set<string>();
    for (const value of Array.isArray(cells) ? cells : Object.values(cells)) {
      if (typeof value !== 'string') continue;
      if (this.expected.has(value)) {
        this.exactMatches.add(value);
        matches.add(value);
      } else if (this.expected.has(value.trim())) {
        matches.add(value.trim());
      }
    }
    if (matches.size > this.bestScore) {
      this.bestScore = matches.size;
      this.candidate = { cells, row };
    } else if (matches.size === this.bestScore) {
      this.candidate = undefined;
    }
  }

  worksheetError(sheet: XLSX.WorkSheet) {
    for (const row of XLSX.utils.sheet_to_json<HeaderRow>(sheet, { header: 'A' })) {
      this.inspectRow(row, row.__rowNum__ + 1);
    }
    return this.toError();
  }

  toError() {
    if (!this.candidate || this.bestScore < this.expected.size / 2) {
      // Without a reliable header row, only name titles absent from every inspected row.
      return headerMismatchError(
        this.expectedHeaders,
        [...this.expected].filter((title) => !this.exactMatches.has(title)),
      );
    }
    const { cells, row } = this.candidate;
    const exact = new Set(Object.values(cells));
    const missing = [...this.expected].filter((title) => !exact.has(title));
    const addresses = new Map<string, string | null>();
    for (const [column, value] of Object.entries(cells)) {
      if (typeof value !== 'string' || this.expected.has(value)) continue;
      const title = value.trim();
      if (!this.expected.has(title)) continue;
      const address = (Array.isArray(cells) ? XLSX.utils.encode_col(Number(column)) : column) + row;
      addresses.set(title, addresses.has(title) ? null : address);
    }
    // An address is only meaningful if both the template title and the uploaded cell are unambiguous.
    for (const title of this.expected) {
      if (typeof title === 'string' && title !== title.trim()) addresses.delete(title.trim());
    }
    return headerMismatchError(
      this.expectedHeaders,
      missing.map((title) => {
        const address = addresses.get(title);
        return address ? `${title} (${address})` : title;
      }),
    );
  }
}
