/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import * as XLSX from 'xlsx';
import { ImportMessage, ImportValidationError } from '../errors';

// SheetJS supplies the physical row index even when blank rows are skipped.
type HeaderRow = Record<string, unknown> & { __rowNum__: number };

type HeaderCells = HeaderRow | readonly unknown[];

export class HeaderMismatchDiagnostics {
  private readonly expected: Set<string>;
  private bestScore = 0;
  private candidate?: { row: number; cells: HeaderCells };

  constructor(private readonly expectedHeaders: string[]) {
    this.expected = new Set(expectedHeaders);
  }

  inspectRow(cells: HeaderCells, row: number) {
    const matches = new Set<string>();
    const values = Array.isArray(cells) ? cells : Object.values(cells);
    for (const value of values) {
      if (typeof value === 'string') {
        const title = this.expected.has(value) ? value : value.trim();
        if (this.expected.has(title)) matches.add(title);
      }
    }
    if (matches.size > this.bestScore) {
      this.bestScore = matches.size;
      this.candidate = { row, cells };
    } else if (matches.size === this.bestScore) {
      this.candidate = undefined;
    }
  }

  worksheetError(worksheet: XLSX.WorkSheet) {
    for (const row of XLSX.utils.sheet_to_json<HeaderRow>(worksheet, { header: 'A' })) {
      this.inspectRow(row, row.__rowNum__ + 1);
    }
    return this.toError();
  }

  toError() {
    const headers = this.expectedHeaders.join(', ');
    // A tie or a row matching fewer than half the distinct titles is too weak to locate the header.
    if (
      !this.candidate ||
      this.bestScore < this.expected.size / 2 ||
      this.expectedHeaders.some((header) => typeof header !== 'string' || !header)
    ) {
      return new ImportValidationError('Headers not found. Expected headers: {{headers}}', { headers });
    }
    const { cells, row } = this.candidate;
    const actual = new Set(Object.values(cells));
    const missing = [...this.expected].filter((header) => !actual.has(header));
    const details: ImportMessage[] = [];
    const paddedCells = new Map<string, { column: string; text: string } | null>();
    for (const [column, text] of Object.entries(cells)) {
      if (typeof text !== 'string' || this.expected.has(text)) continue;
      const title = text.trim();
      if (this.expected.has(title)) {
        paddedCells.set(title, paddedCells.has(title) ? null : { column, text });
      }
    }

    // A template may itself contain titles that differ only by whitespace.
    for (const title of this.expected) {
      if (title !== title.trim()) paddedCells.delete(title.trim());
    }
    for (const header of missing) {
      const cell = paddedCells.get(header);
      if (!cell) continue;
      const { column, text } = cell;
      details.push({
        message: 'Remove extra whitespace from {{cell}} ({{header}}). Leading: {{leading}}, trailing: {{trailing}}.',
        params: {
          cell: (Array.isArray(cells) ? XLSX.utils.encode_col(Number(column)) : column) + row,
          header,
          leading: text.length - text.trimStart().length,
          trailing: text.length - text.trimEnd().length,
        },
      });
    }
    details.push({ message: 'Expected headers: {{headers}}', params: { headers } });
    return new ImportValidationError(
      'Unmatched headers in likely header row {{row}}: {{missing}}',
      { row, missing: missing.join(', ') },
      details,
    );
  }
}
