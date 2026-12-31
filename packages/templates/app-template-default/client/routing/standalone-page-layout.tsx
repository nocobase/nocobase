import type { ReactElement } from 'react';
import { Outlet } from 'react-router';

import { NetworkStatusBar } from '#components/network-status-bar';

export function StandalonePageLayout(): ReactElement {
  return (
    <div className='relative min-h-svh'>
      {/* A signed-in standalone page has no header: the network notice heads the page and stays in view while it
        scrolls. Guest pages are outside the signed-in region and show none. */}
      <NetworkStatusBar className='sticky top-0 z-40' />
      <Outlet />
    </div>
  );
}
