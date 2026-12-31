/**
 * Shows a department by id: its name, or its full path. A deleted department keeps its last name with a "Deleted"
 * note. Every `DepartmentName` rendered together shares one request (at most 200 ids each).
 */
import { useEffect, useState, type ReactElement } from 'react';

import { useDepartmentNameLoader } from '../lib/directory-context.js';
import type { DepartmentNameView } from '../lib/directory.js';
import { useDepartmentTranslation } from '../lib/i18n.js';

export interface DepartmentNameProps {
  readonly id: string;
  /** `name` (default) shows the department's own name; `path` shows every level from the top. */
  readonly mode?: 'name' | 'path';
  readonly className?: string;
}

export function DepartmentName({
  id,
  mode = 'name',
  className,
}: DepartmentNameProps): ReactElement {
  const { t } = useDepartmentTranslation();
  const loader = useDepartmentNameLoader();
  const [answer, setAnswer] = useState<{
    readonly id: string;
    readonly view: DepartmentNameView | null;
  }>();
  useEffect(() => {
    let active = true;
    loader.load(id).then(
      (found) => {
        if (active) setAnswer({ id, view: found ?? null });
      },
      () => {
        if (active) setAnswer({ id, view: null });
      },
    );
    return () => {
      active = false;
    };
  }, [id, loader]);

  const view = answer?.id === id ? answer.view : undefined;
  if (view === undefined)
    return (
      <span className={className} aria-busy='true'>
        …
      </span>
    );
  if (view === null)
    return (
      <span className={className}>
        <span className='text-muted-foreground'>{t('name.unknown')}</span>
      </span>
    );
  return (
    <span className={className}>
      {mode === 'path' ? view.path : view.name}
      {view.deleted && (
        <span className='ms-1 text-xs text-muted-foreground'>
          {t('name.deleted')}
        </span>
      )}
    </span>
  );
}
