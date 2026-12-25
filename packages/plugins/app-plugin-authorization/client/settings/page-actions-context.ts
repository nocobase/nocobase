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

/** Registers actions (such as Refresh) into the enclosing `AuthorizationPage` header. */
export function useAuthorizationPageActions(actions: ReactNode): void {
  const setActions = useContext(AuthorizationPageActionsContext);
  useEffect(() => {
    setActions?.(actions);
    return () => setActions?.(undefined);
  }, [setActions, actions]);
}
