/**
 * Which menu entry the current page highlights when its own route has none, such as a detail page reached from a list.
 * The layout selects the entry matching the URL by default; a page declares another route with `useNavigationSelection`,
 * and the layout reads it with `useNavigationSelectionValue`. Without a provider the hook does nothing, so a plugin page
 * declaring its selection still renders in a shell that does not read it. It works the way `usePageBreadcrumb` does.
 */
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Context,
  type PropsWithChildren,
  type ReactElement,
} from 'react';

type NavigationSelectionSetter = (
  order: number,
  routeId: string | null,
) => void;

const NavigationSelectionSetterContext: Context<NavigationSelectionSetter | null> =
  createContext<NavigationSelectionSetter | null>(null);
const NavigationSelectionValueContext: Context<string | undefined> =
  createContext<string | undefined>(undefined);

// A page renders before the pages nested in it, so the deepest page declaring a selection holds the highest number.
let nextOrder = 0;

/** Holds the selection the current page declares; a layout wraps both its menus and its pages in it. */
export function NavigationSelectionProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [declared, setDeclared] = useState<ReadonlyMap<number, string>>(
    () => new Map(),
  );
  const set = useCallback<NavigationSelectionSetter>((order, routeId) => {
    setDeclared((previous) => {
      const next = new Map(previous);
      if (routeId) next.set(order, routeId);
      else next.delete(order);
      return next;
    });
  }, []);
  const current = useMemo(() => {
    let deepest = -1;
    for (const order of declared.keys()) if (order > deepest) deepest = order;
    return declared.get(deepest);
  }, [declared]);
  return createElement(
    NavigationSelectionSetterContext.Provider,
    { value: set },
    createElement(
      NavigationSelectionValueContext.Provider,
      { value: current },
      children,
    ),
  );
}

/**
 * Declares the menu entry to highlight while this page is shown: a route `name` of the menu or a full
 * `<packageName>:<name>` route ID. Pass `undefined` to leave the selection to the URL, such as while the record that
 * names the source list loads. The declaration ends when the page unmounts; the innermost declaring page wins.
 */
export function useNavigationSelection(
  routeId: string | null | undefined,
): void {
  const set = useContext(NavigationSelectionSetterContext);
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [order] = useState(() => ++nextOrder);
  const value = routeId?.trim() || null;
  useEffect(() => {
    if (!set || value === null) return;
    set(order, value);
    return () => set(order, null);
  }, [set, order, value]);
}

/** The route the current page declared to highlight, or `undefined` when the selection follows the URL. */
export function useNavigationSelectionValue(): string | undefined {
  return useContext(NavigationSelectionValueContext);
}
