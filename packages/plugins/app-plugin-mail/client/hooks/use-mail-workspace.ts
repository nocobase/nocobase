import { createContext, useContext, useEffect, type Context } from 'react';

import { MAIL_PAGE_PATH } from '../../shared/paths.js';
import type { MailNavigationState } from './use-mail-navigation.js';

/** The id of the Mail page's route, whose route sidebar draws the Mail navigation. */
export const MAIL_ROUTE_ID = '@nocobase/app-plugin-mail:mail';

export interface MailWorkspaceContextValue {
  /**
   * The shared navigation, loaded and kept up to date while a Mail page draws it for a person who may use Mail;
   * `undefined` otherwise.
   */
  readonly navigation: MailNavigationState | undefined;
  /** Called by what draws the navigation; the returned function stops using it. */
  readonly subscribe: () => () => void;
}

export const MailWorkspaceContext: Context<
  MailWorkspaceContextValue | undefined
> = createContext<MailWorkspaceContextValue | undefined>(undefined);

/** The plugin's shared Mail navigation, or `undefined` outside `MailWorkspaceProvider`. */
export function useMailWorkspaceContext():
  MailWorkspaceContextValue | undefined {
  return useContext(MailWorkspaceContext);
}

/** Keeps the shared navigation loaded while the calling component draws it. */
export function useMailWorkspaceSubscription(
  workspace: MailWorkspaceContextValue | undefined,
): void {
  const subscribe = workspace?.subscribe;
  useEffect(() => subscribe?.(), [subscribe]);
}

/**
 * The shared navigation for what draws it, such as the route sidebar: `undefined` outside the Mail pages, for people
 * who may not use Mail, and without the provider.
 */
export function useMailWorkspaceState(): MailNavigationState | undefined {
  const workspace = useMailWorkspaceContext();
  useMailWorkspaceSubscription(workspace);
  return workspace?.navigation;
}

/** Whether a router path is one of the Mail pages, `/mail` or below it. */
export function isMailPath(pathname: string): boolean {
  return (
    pathname === MAIL_PAGE_PATH || pathname.startsWith(`${MAIL_PAGE_PATH}/`)
  );
}
