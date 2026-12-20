import { useRouteSidebarActive } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { NavLink, Navigate, Outlet, useMatch } from 'react-router';

import { BOX_TITLES, WORKSPACE_BOXES, WORKSPACE_ROUTE_ID } from './data.js';

/**
 * The request desk's root page: it opens the inbox, and draws its sections as compact links only where the shell does
 * not show the desk's own sidebar (`useRouteSidebarActive()`), such as a shell without route sidebars.
 */
export default function WorkspaceLayout(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-routes-example');
  const atRoot = useMatch({ path: '/routes-workspace', end: true });
  const sidebarHandledByShell = useRouteSidebarActive() === WORKSPACE_ROUTE_ID;
  if (atRoot) return <Navigate to='/routes-workspace/inbox' replace />;
  return (
    <>
      {sidebarHandledByShell ? null : (
        <nav
          aria-label={t('workspaceSections')}
          className='mx-auto flex w-full max-w-3xl gap-2 px-6 pt-6'
        >
          {WORKSPACE_BOXES.map((box) => (
            <NavLink
              key={box}
              to={`/routes-workspace/${box}`}
              className='rounded-md px-3 py-1.5 text-sm text-muted-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground'
            >
              {t(BOX_TITLES[box])}
            </NavLink>
          ))}
        </nav>
      )}
      <Outlet />
    </>
  );
}
