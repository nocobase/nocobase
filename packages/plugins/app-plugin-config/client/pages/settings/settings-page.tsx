/** The frame of the settings page: the heading, what the last load came to, and the bar that saves. */
import { AlertTriangle, Info } from 'lucide-react';
import {
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';

import type { Translate } from '../../lib/format.js';
import { useLeaveGuard } from './use-leave-guard.js';
import type { SettingsEditor } from './use-settings-editor.js';

function Notice({
  tone = 'default',
  action,
  children,
}: {
  readonly tone?: 'default' | 'destructive';
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  const Icon = tone === 'destructive' ? AlertTriangle : Info;
  return (
    <Alert
      variant={tone === 'destructive' ? 'destructive' : 'default'}
      role={tone === 'destructive' ? 'alert' : 'status'}
    >
      <Icon aria-hidden />
      <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
        <span className='min-w-0'>{children}</span>
        {action}
      </AlertDescription>
    </Alert>
  );
}

/** The room kept between a control being edited and the save bar floating over the page. */
const BAR_GAP = 16;

/**
 * Scrolls a control the floating save bar covers up to just above the bar, so what is being typed stays in view. The
 * bar is sticky, which scrolling into view does not account for, so the control's bottom scroll margin stands in for it.
 */
function revealAbove(bar: HTMLElement | null, target: Element | null): void {
  if (!bar || !(target instanceof HTMLElement) || bar.contains(target)) return;
  const barTop = bar.getBoundingClientRect().top;
  if (target.getBoundingClientRect().bottom <= barTop - BAR_GAP) return;
  const previous = target.style.scrollMarginBottom;
  target.style.scrollMarginBottom = `${window.innerHeight - barTop + BAR_GAP}px`;
  target.scrollIntoView?.({ block: 'nearest' });
  target.style.scrollMarginBottom = previous;
}

export function SettingsPage({
  title,
  description,
  editor,
  t,
  children,
}: {
  readonly title: string;
  /** A short line under the title on what the page sets. */
  readonly description?: string;
  readonly editor: SettingsEditor;
  readonly t: Translate;
  /** Renders the page's content, placing the save bar, shown while there are changes, where it lines up with the form. */
  readonly children: (saveBar: ReactNode) => ReactNode;
}): ReactElement {
  const leaveDialog = useLeaveGuard(editor.changes > 0, t);
  const { view } = editor;
  const retry = (
    <Button type='button' size='sm' variant='outline' onClick={editor.reload}>
      {t('page.retry')}
    </Button>
  );
  const bar = useRef<HTMLDivElement>(null);
  const barShown = editor.changes > 0;
  // The bar appears with the first change, over the control that made it when that control is near the foot of the page.
  useLayoutEffect(() => {
    if (barShown) revealAbove(bar.current, document.activeElement);
  }, [barShown]);
  // The bar that saves can be far below the top of the form, where the failure shows.
  const failureRef = useRef<HTMLDivElement>(null);
  const { failure } = editor;
  useLayoutEffect(() => {
    if (failure) failureRef.current?.scrollIntoView?.({ block: 'center' });
  }, [failure]);
  const saveBar = barShown && (
    <div
      ref={bar}
      data-save-bar
      className='sticky bottom-3 z-10 flex items-center justify-end gap-2 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg'
    >
      <Button
        type='button'
        variant='outline'
        disabled={editor.saving}
        onClick={editor.discard}
      >
        {t('draft.discard')}
      </Button>
      <Button
        type='button'
        // An image still uploading would otherwise be left out of what is saved.
        disabled={editor.saving || editor.uploading > 0}
        onClick={() => void editor.save()}
      >
        {editor.saving ? t('save.saving') : t('settings.save')}
      </Button>
    </div>
  );
  return (
    <section
      className='w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8'
      onFocus={(event) => {
        // React carries focus events up through portals; an open list's options are not the page's controls.
        if (event.currentTarget.contains(event.target))
          revealAbove(bar.current, event.target);
      }}
    >
      <header className='flex flex-col gap-1 sm:gap-2'>
        <h1 className='font-heading text-2xl font-semibold tracking-[-0.035em] break-words max-md:py-0.5 max-md:text-xl'>
          {title}
        </h1>
        {description ? (
          <p className='line-clamp-2 min-w-0 max-w-2xl text-sm leading-6 text-muted-foreground sm:line-clamp-none'>
            {description}
          </p>
        ) : null}
      </header>
      {editor.loadFailed && (
        <Notice tone='destructive' action={retry}>
          {t('settings.loadFailed')}
        </Notice>
      )}
      {!view && !editor.loadFailed && (
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Spinner />
          {t('common.loading')}
        </div>
      )}
      {view && (
        <>
          {view.canManage && !view.storeEnabled && (
            <Notice>{t('page.noStore.description')}</Notice>
          )}
          {editor.pendingRestart && (
            <Notice>{t('settings.pendingRestart')}</Notice>
          )}
          {failure && barShown && (
            <div ref={failureRef}>
              <Notice tone='destructive'>{failure.message}</Notice>
            </div>
          )}
          {children(saveBar)}
        </>
      )}
      {leaveDialog}
    </section>
  );
}
