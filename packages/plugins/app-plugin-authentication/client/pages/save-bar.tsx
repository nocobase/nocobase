import { cn } from 'cn';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '../components/ui/button.js';
import { Spinner } from '../components/ui/spinner.js';
import { useAuthenticationTranslation } from './i18n.js';

interface SaveBarProps {
  /** Whether there is something to save, which shows the buttons to save and discard it. */
  readonly dirty: boolean;
  readonly saving: boolean;
  /** Saving waits, such as for the settings that are being read again. */
  readonly waiting?: boolean;
  readonly onDiscard: () => void;
  /** Why the last save was refused, above the buttons. */
  readonly failure?: ReactNode;
  /** What else can be done with the form, on the left. */
  readonly actions?: ReactNode;
  /** The buttons in place of saving and discarding, for a form that adds something. */
  readonly children?: ReactNode;
}

/**
 * The bar every form of the Authentication page is saved from, as the last child of its form. While nothing changed it
 * only holds the form's other actions, and is left out without any. The form is a positioned element that is no grid: a
 * sticky child of a grid stays in its own row.
 */
export function SaveBar(props: SaveBarProps): ReactElement | null {
  return props.dirty || props.actions || props.children ? (
    <Bar {...props} />
  ) : null;
}

/** Part of the form at its place at the end, and raised over it only while it sticks to the bottom of the screen. */
function Bar({
  dirty,
  saving,
  waiting = false,
  onDiscard,
  failure,
  actions,
  children,
}: SaveBarProps): ReactElement {
  const { t } = useAuthenticationTranslation();
  const endRef = useRef<HTMLSpanElement>(null);
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    if (!endRef.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      setFloating(!entry.isIntersecting);
    });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      {/* The end of the form, below which the bar sticks by its own distance from the bottom of the screen. */}
      <span
        ref={endRef}
        aria-hidden
        className='pointer-events-none absolute right-0 bottom-0 m-0 size-px translate-y-3'
      />
      <div
        className={cn(
          'sticky bottom-3 z-10 grid gap-2 rounded-lg border px-4 py-2.5 text-sm',
          floating
            ? 'border-border bg-card text-card-foreground shadow-sm'
            : 'border-transparent',
        )}
        data-floating={floating || undefined}
        data-slot='authentication-settings-save-bar'
      >
        {failure ? (
          <div className='grid gap-1 text-destructive' role='alert'>
            {failure}
          </div>
        ) : null}
        <div className='flex min-w-0 flex-wrap items-center gap-2'>
          {actions}
          {children ? (
            <div className='ms-auto flex flex-wrap items-center gap-2'>
              {children}
            </div>
          ) : dirty ? (
            <>
              <span
                className='inline-flex items-center gap-1.5 text-muted-foreground'
                role='status'
              >
                <span
                  aria-hidden
                  className='size-1.5 rounded-full bg-(--status-warning)'
                />
                {t('settings.form.unsaved')}
              </span>
              <div className='ms-auto flex items-center gap-2'>
                <Button disabled={saving} onClick={onDiscard} variant='ghost'>
                  {t('settings.form.discard')}
                </Button>
                <Button disabled={saving || waiting} type='submit'>
                  {saving ? <Spinner /> : null}
                  {t('settings.form.save')}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
