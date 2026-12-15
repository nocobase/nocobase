import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { Fragment, type PropsWithChildren, type ReactElement } from 'react';

import { NetworkStatusBar } from '#components/network-status-bar';

/**
 * The signed-in region's identity boundary. Pages mount at once over HTTP: the realtime connection reconnects as the
 * current identity in the background and, once its topics acknowledge, invalidates permissions and refreshes data.
 * A lasting network problem shows a non-blocking notice instead of holding the pages back.
 */
export function SessionPreparation({
  children,
}: PropsWithChildren): ReactElement {
  const { session } = useAuthentication();
  // List memory and ancestor queries belong to one signed-in identity only.
  return (
    <>
      <Fragment key={session?.user.id}>{children}</Fragment>
      <NetworkStatusBar />
    </>
  );
}
