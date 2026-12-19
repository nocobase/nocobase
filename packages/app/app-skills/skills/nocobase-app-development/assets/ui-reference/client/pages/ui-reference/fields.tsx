import type { ReactElement, ReactNode } from 'react';

export interface FieldItem {
  readonly label: string;
  /** Null or undefined shows a muted "—". */
  readonly value: ReactNode;
  /** A long value, such as a description, takes the whole row. */
  readonly wide?: boolean;
}

/**
 * A record's fields as label–value pairs: two columns from `sm` up, one on a phone, and a muted "—" for an empty
 * value. The detail page and the drawer show their fields this one way.
 */
export function FieldList({
  items,
}: {
  readonly items: readonly FieldItem[];
}): ReactElement {
  return (
    <dl className='grid gap-x-6 gap-y-4 sm:grid-cols-2'>
      {items.map((item) => (
        <div
          key={item.label}
          className={
            item.wide
              ? 'flex min-w-0 flex-col items-start gap-1 sm:col-span-2'
              : 'flex min-w-0 flex-col items-start gap-1'
          }
        >
          <dt className='text-sm text-muted-foreground'>{item.label}</dt>
          <dd className='w-full min-w-0 break-words'>
            {item.value ?? <span className='text-muted-foreground'>—</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
