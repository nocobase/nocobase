import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type Context,
  type PropsWithChildren,
  type ReactElement,
} from 'react';

const NO_NAMES: ReadonlySet<string> = new Set();

const HiddenUserMenuItemsContext: Context<ReadonlySet<string>> =
  createContext(NO_NAMES);

/**
 * Leaves account menu items out by name for the current viewer, built-in ones such as `signOut` included, wherever the
 * application's `userMenu` places them. A plugin renders it in a layout extension's `provider`, and passes no names
 * while there is nothing to hide. Nested providers add up. Only the menu changes: what an item does keeps its own checks.
 */
export function HideUserMenuItems({
  names,
  children,
}: PropsWithChildren<{ readonly names: readonly string[] }>): ReactElement {
  const outer = useHiddenUserMenuItems();
  const value = useMemo(
    () => (names.length ? new Set([...outer, ...names]) : outer),
    [names, outer],
  );
  return createElement(
    HiddenUserMenuItemsContext.Provider,
    { value },
    children,
  );
}

/** The account menu items hidden for the current viewer; the account menu leaves them out before composing itself. */
export function useHiddenUserMenuItems(): ReadonlySet<string> {
  return useContext(HiddenUserMenuItemsContext);
}
