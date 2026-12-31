/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { KEY_FIELD, TITLE_FIELD } from '../../common/constants';

/** A record of a tree collection as visitors get it. A chosen one has its parents, the one in a list its children. */
export type TreeRecord = {
  [KEY_FIELD]?: unknown;
  [TITLE_FIELD]?: string;
  children?: TreeRecord[];
  parent?: TreeRecord | null;
};

const MAX_RESULTS = 50;
const isSame = (a: TreeRecord, b: TreeRecord) => String(a[KEY_FIELD]) === String(b[KEY_FIELD]);
const keyOf = (value: TreeRecord | null | undefined) => value?.[KEY_FIELD];

/** From the top of the tree to the chosen record. Without a choice there is nothing. */
export function chainOf(value: TreeRecord | null | undefined): TreeRecord[] {
  return keyOf(value) === undefined || !value ? [] : [...chainOf(value.parent), value];
}

/** The value of a field for a path of options. */
export const toChain = (path: TreeRecord[]) =>
  path.reduce<TreeRecord | null>(
    (parent, record) => ({ [KEY_FIELD]: record[KEY_FIELD], [TITLE_FIELD]: record[TITLE_FIELD], parent }),
    null,
  );

/** Follows a path through the options, as far as it is there. */
export function findPath(options: TreeRecord[], [first, ...rest]: TreeRecord[]): TreeRecord[] {
  const found = first && options.find((option) => isSame(option, first));
  return found ? [found, ...findPath(found.children ?? [], rest)] : [];
}

/** The paths to all records whose title contains the text. */
export function searchTree(options: TreeRecord[], text: string): TreeRecord[][] {
  const wanted = text.trim().toLowerCase();
  const walk = (records: TreeRecord[], above: TreeRecord[]): TreeRecord[][] =>
    records.flatMap((record) => {
      const path = [...above, record];
      const isMatch = String(record[TITLE_FIELD]).toLowerCase().includes(wanted);
      return [...(isMatch ? [path] : []), ...walk(record.children ?? [], path)];
    });
  return walk(options, []).slice(0, MAX_RESULTS);
}

/** Empties the rows that repeat an earlier one. The same list comes back when there are none. */
export function withoutRepeated(value: (TreeRecord | null)[]) {
  const seen = new Set<unknown>();
  let isRepeated = false;
  const rows = value.map((item) => {
    const key = keyOf(item);
    if (key !== undefined && seen.has(key)) {
      isRepeated = true;
      return null;
    }
    seen.add(key);
    return item;
  });
  return isRepeated ? rows : value;
}
