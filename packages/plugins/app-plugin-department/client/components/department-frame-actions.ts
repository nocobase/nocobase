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

/**
 * Registers header actions (such as Refresh) from a view inside `DepartmentFrame`. Answers whether there is such a
 * header: a view embedded without the frame shows what the viewer cannot do without in its own content.
 */
export function useDepartmentFrameActions(actions: ReactNode): boolean {
  const setActions = useContext(DepartmentFrameActionsContext);
  useEffect(() => {
    setActions?.(actions);
    return () => setActions?.(undefined);
  }, [setActions, actions]);
  return setActions !== undefined;
}
