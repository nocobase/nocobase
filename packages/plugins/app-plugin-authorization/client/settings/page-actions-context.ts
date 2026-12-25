import {
  createContext,
  useContext,
  useEffect,
  type Context,
  type ReactNode,
} from 'react';

export const AuthorizationPageActionsContext: Context<
  ((actions: ReactNode) => void) | undefined
> = createContext<((actions: ReactNode) => void) | undefined>(undefined);

/**
 * Registers actions (such as Refresh) into the enclosing `AuthorizationPage` header. Returns whether there is such a
 * header; without one the caller shows the actions itself.
 */
export function useAuthorizationPageActions(actions: ReactNode): boolean {
  const setActions = useContext(AuthorizationPageActionsContext);
  useEffect(() => {
    setActions?.(actions);
    return () => setActions?.(undefined);
  }, [setActions, actions]);
  return setActions !== undefined;
}
