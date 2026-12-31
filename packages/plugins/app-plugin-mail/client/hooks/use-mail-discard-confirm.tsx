import { useNavigationGuard } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import { MailDiscardDialog } from '../components/mail-discard-dialog.js';

/**
 * Asks before an action inside a form throws away its unsaved changes, such as choosing another account or another
 * item: `confirm(action)` runs the action at once while nothing is unsaved, and otherwise after the person chose to
 * discard, or calls `onKeep` when they keep editing. Render `dialog` once.
 */
export function useMailDiscardConfirm(
  dirty: boolean,
  onKeep?: () => void,
): {
  readonly confirm: (action: () => void) => void;
  readonly dialog: ReactElement;
} {
  const [pending, setPending] = useState<{ readonly run: () => void }>();
  const confirm = useCallback(
    (action: () => void) => {
      if (dirty) setPending({ run: action });
      else action();
    },
    [dirty],
  );
  return {
    confirm,
    dialog: (
      <MailDiscardDialog
        onAnswer={(discard) => {
          if (discard) pending?.run();
          else onKeep?.();
          setPending(undefined);
        }}
        open={pending !== undefined}
      />
    ),
  };
}

/**
 * Asks before leaving unsaved changes behind through navigation: another tab of the page (kept in its address), a link,
 * the browser's back button, and reloading or closing the tab, which the browser asks about itself. Render `dialog`
 * once.
 */
export function useMailLeaveGuard(dirty: boolean): ReactElement {
  const dirtyRef = useRef(dirty);
  const resolveRef = useRef<((allowed: boolean) => void) | undefined>(
    undefined,
  );
  const [asking, setAsking] = useState(false);
  useLayoutEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  useNavigationGuard(
    useCallback((): boolean | Promise<boolean> => {
      if (!dirtyRef.current) return true;
      resolveRef.current?.(false);
      setAsking(true);
      return new Promise<boolean>((resolve) => {
        resolveRef.current = resolve;
      });
    }, []),
  );
  // A guard that goes away while asking lets nothing through.
  useEffect(() => () => resolveRef.current?.(false), []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return (
    <MailDiscardDialog
      onAnswer={(discard) => {
        // The discarded form unmounts with the navigation, which reports it clean.
        if (discard) dirtyRef.current = false;
        resolveRef.current?.(discard);
        resolveRef.current = undefined;
        setAsking(false);
      }}
      open={asking}
    />
  );
}
