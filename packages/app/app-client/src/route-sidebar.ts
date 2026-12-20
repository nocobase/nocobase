/**
 * Which route's independent sidebar (`route.sidebar`) the shell is showing. A page reads it with
 * `useRouteSidebarActive()` to know whether the shell draws its module's navigation, and falls back to navigation of its
 * own when the value is `undefined`: outside the sidebar, in a shell without route sidebars, or where the application
 * turned the sidebar off in `sidebarMenus`.
 */
import { createContext, useContext, type Context } from 'react';

/** The id of the route whose sidebar the shell shows; a layout supporting `route.sidebar` provides it. */
export const RouteSidebarContext: Context<string | undefined> = createContext<
  string | undefined
>(undefined);

/** The id of the route whose independent sidebar is showing, such as `@nocobase/app-plugin-approvals:approvals`. */
export function useRouteSidebarActive(): string | undefined {
  return useContext(RouteSidebarContext);
}
