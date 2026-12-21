import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import type { ReactElement } from 'react';
import { Navigate, Outlet, Route } from 'react-router';

import { EMPTY_ARRAY } from '#lib/constants';

import {
  childRouteParentPath,
  relativeRoutePath,
  routeKey,
} from './route-navigation.js';
import { ClientRoute } from './client-route.js';

/**
 * Groups pass children through; pages deliberately own their Outlet placement. A group without a path of its own is
 * a pathless layout route, so it never matches its parent's address alone. A route declaring `defaultChild` replaces
 * its own address with that page's, so Back skips it.
 */
export function renderRouteTree(
  routes: readonly AppClientRegisteredRoute[],
  parentPath = '',
): ReactElement[] {
  return routes.map((route) => (
    <Route
      key={routeKey(route)}
      path={relativeRoutePath(route, parentPath)}
      element={
        route.componentLoader ? (
          <ClientRoute key={routeKey(route)} route={route} />
        ) : (
          <Outlet />
        )
      }
    >
      {route.defaultChild ? (
        <Route
          index
          element={<Navigate replace to={route.defaultChild.path} />}
        />
      ) : null}
      {renderRouteTree(
        route.children ?? EMPTY_ARRAY,
        childRouteParentPath(route, parentPath),
      )}
    </Route>
  ));
}
