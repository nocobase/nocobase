import {
  createContext,
  createElement,
  lazy,
  Suspense,
  useContext,
  type Context,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
const Inbox = lazy(() => import('../pages/center/tasks-content.js'));
const InboxContext: Context<ReactElement | null> =
  createContext<ReactElement | null>(null);
// One element for every render: a new one each time would change the context value and re-render every outlet.
const inbox: ReactElement = createElement(
  Suspense,
  { fallback: null },
  createElement(Inbox),
);
export function InboxHost({ children }: PropsWithChildren): ReactElement {
  return createElement(InboxContext.Provider, { value: inbox }, children);
}
export function ApprovalInboxOutlet(): ReactElement | null {
  return useContext(InboxContext);
}
