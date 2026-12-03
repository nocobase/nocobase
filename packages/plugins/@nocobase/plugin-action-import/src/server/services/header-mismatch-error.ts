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

export function headerMismatchError(worksheet: XLSX.WorkSheet, expectedHeaders: string[]) {
  const headers = expectedHeaders.join(', ');
  const fallback = new ImportValidationError('Headers not found. Expected headers: {{headers}}', { headers });
  if (expectedHeaders.some((header) => typeof header !== 'string' || !header)) return fallback;

  const expected = new Set(expectedHeaders);
  let bestScore = 0;
  let candidate: HeaderRow | undefined;

  for (const row of XLSX.utils.sheet_to_json<HeaderRow>(worksheet, { header: 'A' })) {
    const matches = new Set<string>();
    for (const value of Object.values(row)) {
      if (typeof value === 'string') {
        const title = expected.has(value) ? value : value.trim();
        if (expected.has(title)) matches.add(title);
      }
    }
    if (matches.size > bestScore) {
      bestScore = matches.size;
      candidate = row;
    } else if (matches.size === bestScore) {
      candidate = undefined;
    }
  }

  // A tie or a row matching fewer than half the distinct titles is too weak to locate the header.
  if (!candidate || bestScore < expected.size / 2) {
    return fallback;
  }

  const actual = new Set(Object.values(candidate));
  const missing = [...expected].filter((header) => !actual.has(header));
  const row = candidate.__rowNum__ + 1;
  const details: ImportMessage[] = [];
  const paddedCells = new Map<string, { column: string; text: string } | null>();
  for (const [column, text] of Object.entries(candidate)) {
    if (typeof text !== 'string' || expected.has(text)) continue;
    const title = text.trim();
    if (expected.has(title)) {
      paddedCells.set(title, paddedCells.has(title) ? null : { column, text });
    }
  }

  // A template may itself contain titles that differ only by whitespace.
  for (const title of expected) {
    if (title !== title.trim()) paddedCells.delete(title.trim());
  }
  for (const header of missing) {
    const cell = paddedCells.get(header);
    if (!cell) continue;
    const { column, text } = cell;
    details.push({
      message: 'Remove extra whitespace from {{cell}} ({{header}}). Leading: {{leading}}, trailing: {{trailing}}.',
      params: {
        cell: column + row,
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
