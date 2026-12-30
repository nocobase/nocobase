/** Arranges the departments of a sync by the names above them, with what shows where they are. */
import type { RunItem, RunItemListMeta } from '../../shared/runs.js';
import type { TreeItem } from './picker-tree.js';

export interface DepartmentLine extends TreeItem {
  /** What the sync does to it; without one the line only shows where others are. */
  readonly item?: RunItem;
  /** An existing department that was in the way and gets another name. */
  readonly renamed?: { readonly from: string; readonly memberCount: number };
  /** The department the settings ask for, which does not exist yet. */
  readonly container?: boolean;
}

const hasNote = (item: RunItem, code: string) =>
  item.notes.some((note) => note.code === code);

/** Left out because the department above it is. */
export const followsParent = (item: RunItem): boolean =>
  hasNote(item, 'PARENT_SKIPPED');

const isLeftOut = (item: RunItem | undefined): boolean =>
  !!item &&
  (item.result === 'ignore' || item.result === 'error' || followsParent(item));

/** Whether there is something to say about the line, other than where it is. */
export const hasNews = ({
  item,
  renamed,
  container,
}: DepartmentLine): boolean =>
  !!renamed ||
  !!container ||
  (!!item && (!!item.result || followsParent(item)));

export function departmentLines(
  items: readonly RunItem[],
  root: RunItemListMeta['root'],
  locale: string,
): readonly DepartmentLine[] {
  interface Draft extends DepartmentLine {
    readonly above: readonly string[];
    /** A renamed department comes right after the one that takes its name. */
    readonly sort: string;
    readonly order: number;
  }
  const lines: Draft[] = [];
  const byPath = new Map<string, Draft[]>();
  const add = (line: Draft) => {
    lines.push(line);
    const key = JSON.stringify([...line.above, line.name]);
    const same = byPath.get(key);
    if (same) same.push(line);
    else byPath.set(key, [line]);
  };
  if (root?.created) {
    const name = root.path.at(-1) ?? '';
    const above = root.path.slice(0, -1);
    add({
      id: 'container',
      name,
      parentId: null,
      container: true,
      above,
      sort: name,
      order: 0,
    });
  }
  for (const item of items) {
    // Neither side has it any more.
    if (!item.name) continue;
    const line = { parentId: null, above: item.path, sort: item.name };
    add({
      ...line,
      id: `item:${item.externalId}`,
      name: item.name,
      item,
      order: 0,
    });
    for (const { code, params } of item.notes)
      if (code === 'DEPARTMENT_RENAMED' && params)
        add({
          ...line,
          id: `renamed:${item.externalId}`,
          name: params.newName,
          renamed: {
            from: params.oldName,
            memberCount: Number(params.memberCount),
          },
          order: 1,
        });
  }

  /** The line that stands for the departments above; two can have the same name when one of them is left out. */
  const above = (path: readonly string[], leftOut: boolean): string | null => {
    if (path.length === 0) return null;
    const found = byPath.get(JSON.stringify(path));
    const line =
      found?.find(({ item }) => isLeftOut(item) === leftOut) ?? found?.[0];
    if (line) return line.id;
    const name = path[path.length - 1];
    const id = `place:${JSON.stringify(path)}`;
    add({
      id,
      name,
      parentId: null,
      above: path.slice(0, -1),
      sort: name,
      order: 0,
    });
    return id;
  };
  const parents = new Map<string, string | null>();
  // Grows while the departments above are added.
  for (const line of lines)
    parents.set(
      line.id,
      above(line.above, !!line.item && followsParent(line.item)),
    );
  const { compare } = new Intl.Collator(locale, { numeric: true });
  return lines
    .sort(
      (left, right) =>
        compare(left.sort, right.sort) || left.order - right.order,
    )
    .map(({ above: _above, sort: _sort, order: _order, ...line }) => ({
      ...line,
      parentId: parents.get(line.id) ?? null,
    }));
}

/** Only lines with something to say, and those above them. */
export function onlyNews(
  lines: readonly DepartmentLine[],
): readonly DepartmentLine[] {
  const byId = new Map(lines.map((line) => [line.id, line]));
  const keep = new Set<string>();
  for (const line of lines) {
    if (!hasNews(line)) continue;
    let current: DepartmentLine | undefined = line;
    while (current && !keep.has(current.id)) {
      keep.add(current.id);
      current = byId.get(current.parentId ?? '');
    }
  }
  return lines.filter(({ id }) => keep.has(id));
}
