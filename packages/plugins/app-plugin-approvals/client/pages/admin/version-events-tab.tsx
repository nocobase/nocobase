/** The events tab of the community version page: every moment of the flow with the events the version defines, read-only. */
import type { ReactElement } from 'react';

import { HookEvents, type HookEventsProps } from '../../designer/index.js';

export function VersionEventsTab(props: HookEventsProps): ReactElement {
  if (!props.items.length) return <HookEvents {...props} />;
  return (
    <div className='overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'>
      <HookEvents {...props} />
    </div>
  );
}
