/** The "Discard changes?" question `useLeaveGuard` asks through the application's navigation guard. */
import { useNavigationGuard } from '@nocobase/app-client';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react';

import { DiscardDialog } from './workbench/discard-dialog.js';

export function NavigationQuestion({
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
