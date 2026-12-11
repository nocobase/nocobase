/**
 * Leaving a skill's page with a draft that was not saved: a link, the breadcrumb, the browser's back button or the
 * phone's back gesture asks "Discard changes?" first (the application's navigation guard), and reloading or closing
 * the tab gets the browser's own warning. The application routes with a `BrowserRouter`, so React Router's
 * `useBlocker` is not available here.
 */
import {
  NavigationGuardContext,
  useNavigationGuard,
} from '@nocobase/app-client';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';

import { DiscardDialog } from './workbench/discard-dialog.js';

export interface LeaveGuard {
  /** The question, rendered by the page. */
  readonly dialog: ReactElement | null;
  /** Lets the next navigation go without asking: call it after a save, before the save's own navigation. */
  readonly release: () => void;
}

/** Asks before leaving the page while `dirty`. */
export function useLeaveGuard(dirty: boolean): LeaveGuard {
  const releasedRef = useRef(false);
  const dirtyRef = useRef(dirty);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
    // A new edit after a save is unsaved again.
    if (dirty) releasedRef.current = false;
  }, [dirty]);
  const unsaved = useCallback(
    () => dirtyRef.current && !releasedRef.current,
    [],
  );
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      if (unsaved()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  // Outside an application's navigation boundary (a test, a preview) only the browser's warning applies.
  const guarded = useContext(NavigationGuardContext) !== null;
  const release = useCallback(() => {
    releasedRef.current = true;
  }, []);
  return {
    dialog: guarded ? <NavigationQuestion unsaved={unsaved} /> : null,
    release,
  };
}

function NavigationQuestion({
  unsaved,
}: {
  readonly unsaved: () => boolean;
}): ReactElement {
  // The pending question, so a second attempt to leave while it is open waits for the same answer.
  const promptRef: RefObject<{
    readonly promise: Promise<boolean>;
    readonly resolve: (discard: boolean) => void;
  } | null> = useRef(null);
  const [asking, setAsking] = useState(false);
  useNavigationGuard(() => {
    if (!unsaved()) return true;
    if (promptRef.current) return promptRef.current.promise;
    let resolve!: (discard: boolean) => void;
    const promise = new Promise<boolean>((done) => {
      resolve = done;
    });
    promptRef.current = { promise, resolve };
    setAsking(true);
    return promise;
  });
  // Unmounted while asking: the navigation it held does not go ahead.
  useEffect(
    () => () => {
      promptRef.current?.resolve(false);
      promptRef.current = null;
    },
    [],
  );
  const answer = (discard: boolean): void => {
    promptRef.current?.resolve(discard);
    promptRef.current = null;
    setAsking(false);
  };
  return (
    <DiscardDialog
      open={asking}
      onKeep={() => answer(false)}
      onDiscard={() => answer(true)}
    />
  );
}
