import { useEffect, useRef, useState, type RefObject } from 'react';

import { pointOut } from '../lib/point-out.js';
import type { DepartmentHighlight } from '../lib/workspace.js';

/**
 * The person whose row to point out: the one the host named or the one the URL selects, whichever changed last. A host
 * may keep passing the same `highlight`, so only a new object takes over from the person selected since. The same
 * object is returned while the target stays, so the host naming a person and the URL selecting them count once.
 */
export function useLocatedPerson(
  highlight: DepartmentHighlight | undefined,
  person: string | null,
): DepartmentHighlight | undefined {
  const [last, setLast] = useState<{
    readonly highlight?: DepartmentHighlight;
    readonly person: string | null;
    readonly target?: DepartmentHighlight;
  }>({ person: null });
  if (highlight === last.highlight && person === last.person)
    return last.target;
  let { target } = last;
  if (person !== last.person) {
    if (person && target?.id !== person)
      target = { kind: 'person', id: person };
    // Leaving a person drops them, but not someone else the host has just named.
    else if (!person && target?.id === last.person) target = undefined;
  }
  if (highlight !== last.highlight && highlight?.kind === 'person')
    target = highlight;
  setLast({ highlight, person, target });
  return target;
}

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
    const row = list.current?.querySelector<HTMLElement>(
      `[data-row-id="${CSS.escape(highlight.id)}"]`,
    );
    if (!row) return;
    done.current = highlight;
    pointOut(row);
  }, [highlight, data]);
  return list;
}
