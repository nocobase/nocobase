import { useTranslation } from '@nocobase/i18n/client';
import { XIcon } from 'lucide-react';
import {
  useCallback,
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
  const finish = (value: boolean) => {
    resolveRef.current?.(value);
    resolveRef.current = null;
    setOptions(null);
  };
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
  return { confirm, element };
}

/** The "Discard unsaved changes?" question a drawer asks before closing with changes. */
export function useDiscardGuard(dirty: boolean): {
  readonly beforeClose: () => Promise<boolean>;
  readonly element: ReactElement;
} {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { confirm, element } = useConfirm();
  const beforeClose = useCallback(
    async () =>
      !dirty ||
      (await confirm({
        title: t('common.discardConfirm'),
        description: t('common.discardHint'),
        confirmLabel: t('common.discard'),
        destructive: true,
        size: 'default',
      })),
    [confirm, dirty, t],
  );
  return { beforeClose, element };
}
