import { useEffect, useRef, useState, type RefObject } from 'react';

const detailMaxWidth = 'var(--container-xl, 36rem)';
export const DETAIL_SHEET_STYLE: { maxWidth: string } = {
  maxWidth: detailMaxWidth,
};
export const DETAIL_COLUMNS_STYLE: { gridTemplateColumns: string } = {
  gridTemplateColumns: `minmax(0, 1fr) min(43%, ${detailMaxWidth})`,
};

export function useDesignerWorkspace(mobile: boolean): {
  workspace: RefObject<HTMLElement | null>;
  narrow: boolean;
} {
  const workspace = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const element = workspace.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const rem =
        parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setCompact(entry.contentRect.width < 60 * rem);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { workspace, narrow: mobile || compact };
}
