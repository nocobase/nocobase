import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

import type { DepartmentLabelData } from '../../shared/business.js';
import { useDepartmentNames } from './hooks.js';
import { useBusinessTranslation } from './i18n.js';
import type { DepartmentSourceOptions } from './types.js';

/** The full `path` from the root, `parent` for the parent and the name, or the short `name` alone. */
export type DepartmentLabelFormat = 'name' | 'parent' | 'path';

export interface DepartmentLabelProps extends DepartmentSourceOptions {
  /** A source that grants names for these records, such as a list's label source. */
  readonly source: string;
  readonly id: string | null | undefined;
  /** Defaults to `path`, which tells departments with the same name apart; pass `name` for the short name. */
  readonly format?: DepartmentLabelFormat;
  /** Between path segments. Defaults to “ / ”. */
  readonly separator?: string;
  /** Shown for an empty, missing, hidden or unreadable department alike. Defaults to “—”. */
  readonly placeholder?: ReactNode;
  readonly className?: string;
}

export function formatDepartmentLabel(
  label: DepartmentLabelData,
  format: DepartmentLabelFormat = 'path',
  separator = ' / ',
): string {
  const path = label.path.length ? label.path : [label.name];
  if (format === 'path') return path.join(separator);
  if (format === 'parent') return path.slice(-2).join(separator);
  return label.name;
}

/**
 * A department's full path on a record, or its short name with `format='name'`. Labels on one screen are requested together, deduplicated and in batches of up to
 * 500 IDs. A revoked department the source grants for history is marked as revoked.
 */
export function DepartmentLabel({
  source,
  recordId,
  enabled,
  id,
  format = 'path',
  separator = ' / ',
  placeholder = '—',
  className,
}: DepartmentLabelProps): ReactElement {
  const { t } = useBusinessTranslation();
  const names = useDepartmentNames(source, [id], { recordId, enabled });
  const label = id ? names.get(id) : null;
  if (label === undefined)
    return (
      <span
        aria-busy
        aria-label={t('business.loading')}
        className={cn(
          'inline-block h-3.5 w-16 animate-pulse rounded bg-muted align-middle',
          className,
        )}
      />
    );
  if (label === null)
    return (
      <span className={cn('text-muted-foreground', className)}>
        {placeholder}
      </span>
    );
  return (
    <span
      className={cn('inline-flex min-w-0 items-center gap-1.5', className)}
      title={formatDepartmentLabel(label, 'path', separator)}
    >
      <span
        className={cn(
          'truncate',
          label.status === 'revoked' && 'text-muted-foreground',
        )}
      >
        {formatDepartmentLabel(label, format, separator)}
      </span>
      {label.status === 'revoked' ? (
        <span className='shrink-0 rounded border px-1 text-[0.6875rem] leading-4 text-muted-foreground'>
          {t('business.revoked')}
        </span>
      ) : null}
    </span>
  );
}
