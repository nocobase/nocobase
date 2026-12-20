import { useRouteSidebarActive } from '@nocobase/app-client';
import { lazy, Suspense, type ReactElement } from 'react';
import { Navigate, Outlet, useMatch } from 'react-router';

import { LIBRARY_ROUTE_ID } from './data.js';

// Loaded only where the page draws the folder tree itself, so the page never waits for the sidebar's code while the
// shell shows it, and a sidebar that fails to load leaves the page working.
const LibrarySidebar = lazy(() => import('./library-sidebar.js'));

function noop(): void {}

/**
 * The document library's root page: it opens the first folder, and draws the folder tree beside its pages only where
 * the shell does not show it in the library's own sidebar (`useRouteSidebarActive()`), such as when the application
 * turns that sidebar off in `sidebarMenus`.
 */
export default function LibraryLayout(): ReactElement {
  const atRoot = useMatch({ path: '/routes-library', end: true });
  const sidebarHandledByShell = useRouteSidebarActive() === LIBRARY_ROUTE_ID;
  if (atRoot) return <Navigate to='/routes-library/folders/website' replace />;
  if (sidebarHandledByShell) return <Outlet />;
  return (
    <div className='mx-auto flex w-full max-w-5xl gap-6 px-6'>
      <aside className='w-56 shrink-0 border-r pt-6'>
        <Suspense fallback={null}>
          <LibrarySidebar
            routeId={LIBRARY_ROUTE_ID}
            collapsed={false}
            closeMobile={noop}
          />
        </Suspense>
      </aside>
      <div className='min-w-0 flex-1'>
        <Outlet />
      </div>
    </div>
  );
}
