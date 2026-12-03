/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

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

export class HeaderMismatchDiagnostics {
  private readonly expected: Set<string>;
  private bestScore = 0;
  private candidate?: readonly unknown[];

  constructor(private readonly expectedHeaders: string[]) {
    this.expected = new Set(expectedHeaders);
  }

  inspectRow(values: readonly unknown[]) {
    const matches = new Set<string>();
    for (const value of values) {
      if (typeof value !== 'string') continue;
      const title = this.expected.has(value) ? value : value.trim();
      if (this.expected.has(title)) matches.add(title);
    }
    if (matches.size > this.bestScore) {
      this.bestScore = matches.size;
      this.candidate = values;
    } else if (matches.size === this.bestScore) {
      this.candidate = undefined;
    }
  }

  toError(rows: readonly (readonly unknown[])[] = []) {
    for (const row of rows) this.inspectRow(row);
    // Report individual titles only for a unique row matching at least half the expected headers.
    if (!this.candidate || this.bestScore < this.expected.size / 2) {
      return headerMismatchError(this.expectedHeaders);
    }
    const actual = new Set(this.candidate);
    return headerMismatchError(
      this.expectedHeaders,
      [...this.expected].filter((title) => !actual.has(title)),
    );
  }
}
