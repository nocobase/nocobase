import type { ReactElement } from 'react';
import { Outlet } from 'react-router';

export function StandalonePageLayout(): ReactElement {
  return (
    // A signed-in standalone page keeps the network notice's height free at its end (`SessionPreparation`); guest
    // pages have no notice, so the unset variable reserves nothing.
    <div className='relative min-h-svh pb-(--network-status-inset)'>
      <Outlet />
    </div>
  );
}
