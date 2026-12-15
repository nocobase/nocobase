import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  Fragment,
  useState,
  type CSSProperties,
  type PropsWithChildren,
  type ReactElement,
} from 'react';

import {
  NETWORK_STATUS_INSET,
  NetworkStatusBar,
} from '#components/network-status-bar';

/**
 * The signed-in region's identity boundary. Pages mount at once over HTTP: the realtime connection reconnects as the
 * current identity in the background and, once its topics acknowledge, invalidates permissions and refreshes data.
 * A lasting network problem shows a non-blocking notice instead of holding the pages back; its height is published as
 * `--network-status-inset`, which the layouts reserve at the bottom so the notice never covers a page's last item.
 */
export function SessionPreparation({
  children,
}: PropsWithChildren): ReactElement {
  const { session } = useAuthentication();
  const [inset, setInset] = useState(0);
  // `display: contents` adds no box, yet its custom property still reaches the layouts inside.
  const style = { [NETWORK_STATUS_INSET]: `${inset}px` } as CSSProperties;
  // List memory and ancestor queries belong to one signed-in identity only.
  return (
    <div className='contents' style={style}>
      <Fragment key={session?.user.id}>{children}</Fragment>
      <NetworkStatusBar onInsetChange={setInset} />
    </div>
  );
}
