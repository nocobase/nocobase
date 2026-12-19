import { useNavigationGuard, useToaster } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';

import type { NotificationSettingsChange } from '../../shared/settings.js';
import { useNotificationText } from '../text.js';
import { DiscardDialog } from './discard-dialog.js';

/**
 * Asks before closing a form with unsaved changes: `confirm(action)` runs the action at once while nothing is unsaved,
 * and otherwise after the person chose to discard. Render `dialog` once.
 */
export function useDiscardConfirm(dirty: boolean): {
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
      <DiscardDialog
        onAnswer={(discard) => {
          if (discard) pending?.run();
          setPending(undefined);
        }}
        open={pending !== undefined}
      />
    ),
  };
}

/**
 * Asks before leaving unsaved changes behind through navigation: another tab of the page (kept in its address), a link,
 * the browser's back button, and reloading or closing the tab, which the browser asks about itself. Render the result
 * once.
 */
export function useLeaveGuard(dirty: boolean): ReactElement {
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
    <DiscardDialog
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

/** Says that a change is saved and, while it is not in use yet, what keeps it from that. */
export function useSavedToast(): (
  title: string,
  change: NotificationSettingsChange,
) => void {
  const { t } = useNotificationText();
  const toaster = useToaster();
  return (title, { takesEffect, shadowed }) => {
    if (takesEffect === 'now') {
      toaster.show({ type: 'success', title });
      return;
    }
    const names = shadowed.flatMap(({ variable }) =>
      variable && /^[A-Z][A-Z0-9_]*$/u.test(variable) ? [variable] : [],
    );
    toaster.show({
      type: 'warning',
      title,
      description:
        takesEffect !== 'shadowed'
          ? t('settings.change.restart')
          : names.length
            ? t('settings.change.shadowed', {
                name: [...new Set(names)].join(', '),
              })
            : t('settings.change.overridden'),
    });
  };
}
