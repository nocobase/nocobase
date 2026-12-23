import { useNavigationGuard } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { XIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog.js';
import { Button } from './ui/button.js';

// Keep the footer's py-4 spacing above the phone's home indicator.
const PHONE_FOOTER =
  'max-md:rounded-b-none max-md:pb-[calc(--spacing(4)+env(safe-area-inset-bottom))]';

export interface ConfirmOptions {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly confirmLabel?: ReactNode;
  readonly destructive?: boolean;
  readonly bottomOnMobile?: boolean;
  /** `default` is the wider question with a left-aligned title, as Users asks before discarding a new user. */
  readonly size?: 'sm' | 'default';
}

/**
 * A question with Cancel and a confirming button: `confirm()` opens it and resolves whether the viewer agreed. Render
 * `element` once where the component renders.
 */
export function useConfirm(): {
  readonly confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Answers an open question with Cancel. */
  readonly cancel: () => void;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolveRef = useRef<((value: boolean) => void) | null>(null);
  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        resolveRef.current?.(false);
        resolveRef.current = resolve;
        setOptions(next);
      }),
    [],
  );
  const finish = useCallback((value: boolean) => {
    resolveRef.current?.(value);
    resolveRef.current = null;
    setOptions(null);
  }, []);
  const cancel = useCallback(() => finish(false), [finish]);
  const bottom = options?.bottomOnMobile;
  const element = (
    <AlertDialog
      open={options !== null}
      onOpenChange={(open) => {
        if (!open) finish(false);
      }}
    >
      <AlertDialogContent
        size={options?.size ?? 'sm'}
        className={
          bottom
            ? 'max-md:top-auto max-md:bottom-0 max-md:max-w-none max-md:translate-y-0 max-md:rounded-b-none'
            : undefined
        }
      >
        <AlertDialogHeader
          className={
            bottom
              ? 'max-md:place-items-start max-md:gap-4 max-md:text-left'
              : undefined
          }
        >
          <AlertDialogTitle
            className={bottom ? 'max-md:pr-10 max-md:wrap-anywhere' : undefined}
          >
            {options?.title}
          </AlertDialogTitle>
          {bottom ? (
            <Button
              variant='ghost'
              size='icon-sm'
              className='absolute top-3 right-3 max-sm:top-1 max-sm:right-1 max-sm:size-[44px] md:hidden'
              aria-label={t('actions.close')}
              onClick={() => finish(false)}
            >
              <XIcon />
            </Button>
          ) : null}
          {options?.description ? (
            <AlertDialogDescription>
              {options.description}
            </AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter className={bottom ? PHONE_FOOTER : undefined}>
          <Button variant='outline' onClick={() => finish(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            variant={options?.destructive ? 'destructive' : 'default'}
            onClick={() => finish(true)}
          >
            {options?.confirmLabel ?? t('common.confirm')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { confirm, cancel, element };
}

/**
 * The "Discard unsaved changes?" question of a drawer or dialog with changes, asked once whichever way it is left: its
 * own close (`beforeClose`), browser back and forward, or any other navigation. While `saving`, browser back and forward
 * stay, because a failed save still needs the input; the save's own navigation goes ahead. Render `element` once.
 */
export function useDiscardGuard(
  dirty: boolean,
  saving = false,
): {
  readonly beforeClose: () => Promise<boolean>;
  /** Lets the next navigation through without asking, such as leaving after the edited record was deleted. */
  readonly allowLeave: () => void;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { confirm, cancel, element } = useConfirm();
  // The open question, so a second attempt to leave waits for the same answer.
  const questionRef = useRef<Promise<boolean> | null>(null);
  const allowedRef = useRef(false);
  const allowLeave = useCallback(() => {
    allowedRef.current = true;
  }, []);
  const ask = useCallback((): Promise<boolean> => {
    questionRef.current ??= confirm({
      title: t('common.discardConfirm'),
      description: t('common.discardHint'),
      confirmLabel: t('common.discard'),
      destructive: true,
      size: 'default',
    }).finally(() => {
      questionRef.current = null;
    });
    return questionRef.current;
  }, [confirm, t]);
  const beforeClose = useCallback(async () => {
    if (!dirty || saving) return true;
    const discard = await ask();
    // Closing navigates next, which reaches the navigation guard below.
    if (discard) allowLeave();
    return discard;
  }, [allowLeave, ask, dirty, saving]);
  useNavigationGuard(({ action }) => {
    if (allowedRef.current) {
      allowedRef.current = false;
      return true;
    }
    if (saving) return action !== 'pop';
    return !dirty || ask();
  });
  // A panel that goes away while asking lets nothing through.
  useEffect(
    () => () => {
      if (questionRef.current) cancel();
    },
    [cancel],
  );
  return { beforeClose, allowLeave, element };
}
