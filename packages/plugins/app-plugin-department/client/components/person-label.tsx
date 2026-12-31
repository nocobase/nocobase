import type { ReactElement } from 'react';

import type { PersonText } from '../lib/person-names.js';

/** A person's name with their username beside it, as the people picker lists them, so people of the same name differ. */
export function PersonLabel({
  person: { name, username },
}: {
  readonly person: PersonText;
}): ReactElement {
  return (
    <span className='inline-flex min-w-0 flex-wrap items-baseline gap-x-2 wrap-anywhere'>
      <span>{name}</span>
      {username ? (
        <span className='font-mono text-xs text-muted-foreground'>
          {username}
        </span>
      ) : null}
    </span>
  );
}
