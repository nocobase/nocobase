import type { ReactElement } from 'react';

import { MailPagination } from './mail-pagination.js';

const PAGE_SIZES: readonly number[] = [10, 20, 50, 100];

/** The pagination of a list whose total is known. */
export function MailTablePagination(props: {
  /** From 1. */
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly disabled?: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (pageSize: number) => void;
}): ReactElement {
  return (
    <MailPagination
      {...props}
      hasNext={props.page * props.pageSize < props.total}
      pageSizes={PAGE_SIZES}
    />
  );
}
