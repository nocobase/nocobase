import type { ReactElement } from 'react';

import { LoadingRows } from './department-frame.js';

/**
 * What a page shows before it knows whether the organization has any of its records: a neutral placeholder as
 * high as the empty state, so neither the list's toolbar and actions nor the empty box appear only to be replaced a moment later.
 */
export function DirectoryLoading({
  label,
}: {
  readonly label: string;
}): ReactElement {
  return (
    <div
      role='status'
      aria-busy
      aria-label={label}
      data-directory-loading=''
      className='min-h-80 md:min-h-[26rem]'
    >
      <LoadingRows rows={8} />
    </div>
  );
}
