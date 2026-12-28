/** What the three key lists share around their table: the phone card and the pager. */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import { Button } from '#components/ui/button';
import { API_KEYS_NAMESPACE } from '../namespace.js';

/** One key as a phone card: its name, each column as label and value, then its actions. */
export function KeyCard({
  title,
  fields,
  actions,
}: {
  readonly title: ReactNode;
  readonly fields: readonly {
    readonly label: string;
    readonly value: ReactNode;
  }[];
  /** The row's actions, normally the `card.actions` the table hands `renderCard`. */
  readonly actions?: ReactNode;
}): ReactElement {
  return (
    <article className='flex min-w-0 flex-col gap-3 rounded-lg border p-4 text-sm'>
      <div className='min-w-0'>{title}</div>
      <dl className='grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1'>
        {fields.map(({ label, value }) => (
          <div key={label} className='contents'>
            <dt className='text-muted-foreground'>{label}</dt>
            <dd className='flex min-w-0 flex-wrap items-center gap-2 break-words'>
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {actions}
    </article>
  );
}

/** Previous and Next under a list the server pages; nothing while there is one page. */
export function KeyListPager({
  page,
  pages,
  onChange,
}: {
  readonly page: number;
  readonly pages: number;
  readonly onChange: (page: number) => void;
}): ReactElement | null {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  if (pages <= 1) return null;
  return (
    <div className='flex items-center justify-end gap-2 text-sm'>
      <Button
        type='button'
        size='sm'
        variant='outline'
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        {t('members.previous')}
      </Button>
      <span className='text-muted-foreground'>
        {page} / {pages}
      </span>
      <Button
        type='button'
        size='sm'
        variant='outline'
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        {t('members.next')}
      </Button>
    </div>
  );
}
