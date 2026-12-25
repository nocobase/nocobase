import { useEffect, useRef, type RefObject } from 'react';

import { pointOut } from '../lib/point-out.js';
import type { DepartmentHighlight } from '../lib/workspace.js';

/**
 * Points out the row of `highlight` inside the element the returned ref is on, once for each new object: at once when
 * the list shows it, otherwise when `data` brings it.
 */
export function useRowHighlight(
  highlight: DepartmentHighlight | undefined,
  data: unknown,
): RefObject<HTMLElement | null> {
  const list = useRef<HTMLElement>(null);
  const done = useRef<DepartmentHighlight>(undefined);
  useEffect(() => {
    if (!highlight || done.current === highlight) return;
    const row = list.current?.querySelector(
      `[data-row-id="${CSS.escape(highlight.id)}"]`,
    );
    if (!row) return;
    done.current = highlight;
    pointOut(row);
  }, [highlight, data]);
  return list;
}
