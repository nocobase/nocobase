import {
  createContext,
  useContext,
  useEffect,
  type Context,
  type ReactNode,
} from 'react';

export const DepartmentFrameActionsContext: Context<
  ((actions: ReactNode) => void) | undefined
> = createContext<((actions: ReactNode) => void) | undefined>(undefined);

/** Registers header actions (such as Refresh) from a view inside `DepartmentFrame`. */
export function useDepartmentFrameActions(actions: ReactNode): void {
  const setActions = useContext(DepartmentFrameActionsContext);
  useEffect(() => {
    setActions?.(actions);
    return () => setActions?.(undefined);
  }, [setActions, actions]);
}
