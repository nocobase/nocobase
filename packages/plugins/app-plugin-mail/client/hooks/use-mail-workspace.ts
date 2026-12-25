import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Context,
} from 'react';

import type { MailTemplateVariables } from '../contracts/composer.js';
import { MAIL_PAGE_PATH } from '../../shared/paths.js';
import type { MailNavigationState } from './use-mail-navigation.js';

/** The id of the Mail page's route, whose route sidebar draws the Mail navigation. */
export const MAIL_ROUTE_ID = '@nocobase/app-plugin-mail:mail';

export interface MailWorkspaceContextValue {
  /**
   * Whether the provider owns the navigation of the open page: true on the Mail pages, whether the route sidebar
   * draws that navigation or the page draws it in its own column, so only one copy loads and follows changes.
   */
  readonly active: boolean;
  /**
   * The shared navigation, loaded and kept up to date while a Mail page is open for a person who may use Mail;
   * `undefined` otherwise.
   */
  readonly navigation: MailNavigationState | undefined;
  /**
   * Gives the shared composer the template variables of the page that opens it, such as the Mail page's
   * `templateVariables`; the returned function takes them back.
   */
  readonly provideTemplateVariables: (
    variables: MailTemplateVariables,
  ) => () => void;
}

export const MailWorkspaceContext: Context<
  MailWorkspaceContextValue | undefined
> = createContext<MailWorkspaceContextValue | undefined>(undefined);

/** The plugin's shared Mail navigation, or `undefined` outside `MailWorkspaceProvider`. */
export function useMailWorkspaceContext():
  MailWorkspaceContextValue | undefined {
  return useContext(MailWorkspaceContext);
}

/**
 * The shared navigation for what draws it, such as the route sidebar: `undefined` outside the Mail pages, for people
 * who may not use Mail, and without the provider.
 */
export function useMailWorkspaceState(): MailNavigationState | undefined {
  return useMailWorkspaceContext()?.navigation;
}

/** Hands the page's template variables to the shared composer while `workspace` is given. */
export function useMailWorkspaceTemplateVariables(
  workspace: MailWorkspaceContextValue | undefined,
  variables: MailTemplateVariables,
): void {
  const provide = workspace?.provideTemplateVariables;
  // Kept while their content stays the same, so variables written as an object literal in the page's render are
  // handed over once.
  const [stable, setStable] = useState(variables);
  if (stable !== variables && !sameContent(stable, variables))
    setStable(variables);
  useEffect(() => provide?.(stable), [provide, stable]);
}

function sameContent(left: unknown, right: unknown): boolean {
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return false;
  }
}

/** Whether a router path is one of the Mail pages, `/mailboxes` or below it. */
export function isMailPath(pathname: string): boolean {
  return (
    pathname === MAIL_PAGE_PATH || pathname.startsWith(`${MAIL_PAGE_PATH}/`)
  );
}
