/**
 * The floating bar of unsaved changes: how many there are, a list of them to review, undo or go to, and the way to
 * check and save them. While changes wait, leaving the page asks first.
 */
import { useNavigationGuard } from '@nocobase/app-client';
import { ArrowRight, ListChecks, Undo2 } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation } from 'react-router';

import { StatusBadge } from '#components/status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Button } from '#components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '#components/ui/popover';

import { currentValue, formatValue, type Translate } from '../../lib/format.js';
import { useConfigShell } from './shell.js';

/** What a change in the list shows as its new value; a secret only says that it changes. */
function nextText(
  draft: { readonly op: 'set' | 'unset'; readonly value?: unknown },
  secret: boolean,
  base: unknown,
  t: Translate,
): string {
  if (draft.op === 'unset')
    return secret ? t('item.empty') : formatValue(base, false, t);
  return secret ? t('save.secretChanged') : formatValue(draft.value, false, t);
}

export function DraftBar({
  stalePaths,
  canCheck,
  checking,
  onDiscard,
  onDiscardStale,
  onCheck,
  onJump,
}: {
  readonly stalePaths: readonly string[];
  readonly canCheck: boolean;
  readonly checking: boolean;
  readonly onDiscard: () => void;
  readonly onDiscardStale: () => void;
  readonly onCheck: () => void;
  readonly onJump: (path: string) => void;
}): ReactElement | null {
  const shell = useConfigShell();
  const { t, drafts, byPath } = shell;
  const [open, setOpen] = useState(false);
  const paths = Object.keys(drafts).sort();
  if (!paths.length) return null;
  return (
    <div
      data-draft-bar
      className='sticky bottom-3 z-10 flex flex-col gap-2 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg sm:flex-row sm:items-center sm:justify-between'
    >
      <div className='flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground'>
        <StatusBadge tone='info'>
          {t('draft.count', { count: paths.length })}
        </StatusBadge>
        <span>
          {stalePaths.length
            ? t('draft.stale', { paths: stalePaths.join(', ') })
            : t('draft.note')}
        </span>
      </div>
      <div className='flex shrink-0 flex-wrap justify-end gap-2 self-end sm:self-auto'>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={<Button type='button' size='sm' variant='ghost' />}
          >
            <ListChecks aria-hidden />
            {t('workspace.changesOpen')}
          </PopoverTrigger>
          <PopoverContent
            side='top'
            align='end'
            className='w-80 gap-2 p-2 sm:w-96'
          >
            <PopoverHeader className='px-2 pt-1'>
              <PopoverTitle>{t('workspace.changesTitle')}</PopoverTitle>
            </PopoverHeader>
            <ul className='max-h-80 space-y-1 overflow-y-auto'>
              {paths.map((path) => {
                const draft = drafts[path]!;
                const item = byPath.get(path);
                const secret = draft.originSecret;
                const title = shell.labels.title(path);
                return (
                  <li
                    key={path}
                    data-draft-path={path}
                    className='flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-muted'
                  >
                    <div className='min-w-0 flex-1 space-y-0.5'>
                      <p className='truncate text-sm font-medium' title={path}>
                        {title}
                      </p>
                      {title !== path && (
                        <p className='truncate font-mono text-xs text-muted-foreground'>
                          {path}
                        </p>
                      )}
                      <p className='flex flex-wrap items-center gap-1 font-mono text-xs'>
                        <span className='text-muted-foreground line-through'>
                          {item
                            ? formatValue(currentValue(item), secret, t)
                            : '—'}
                        </span>
                        <ArrowRight
                          className='size-3 text-muted-foreground'
                          aria-hidden
                        />
                        <span className='font-semibold'>
                          {nextText(draft, secret, item?.baseValue, t)}
                        </span>
                      </p>
                    </div>
                    <Button
                      type='button'
                      size='icon-xs'
                      variant='ghost'
                      aria-label={`${t('workspace.undo')}: ${path}`}
                      title={t('workspace.undo')}
                      onClick={() => shell.onDraft(path, undefined)}
                    >
                      <Undo2 aria-hidden />
                    </Button>
                    <Button
                      type='button'
                      size='icon-xs'
                      variant='ghost'
                      aria-label={`${t('workspace.jump')}: ${path}`}
                      title={t('workspace.jump')}
                      onClick={() => {
                        setOpen(false);
                        onJump(path);
                      }}
                    >
                      <ArrowRight aria-hidden />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </PopoverContent>
        </Popover>
        {stalePaths.length > 0 && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={onDiscardStale}
          >
            {t('draft.discardStale')}
          </Button>
        )}
        <Button type='button' size='sm' variant='outline' onClick={onDiscard}>
          {t('draft.discard')}
        </Button>
        <Button
          type='button'
          size='sm'
          disabled={checking || !canCheck}
          onClick={onCheck}
        >
          {checking
            ? t('draft.checking')
            : t('draft.review', { count: paths.length })}
        </Button>
      </div>
    </div>
  );
}

/**
 * Asks before leaving the page while changes are unsaved: a link, the browser's back button, or reloading and closing
 * the tab. Moving within the page, such as another section, tab or filter, changes only the query and never asks.
 */
export function useLeaveGuard(
  dirty: boolean,
  t: Translate,
): ReactElement | null {
  const location = useLocation();
  const [asking, setAsking] = useState(false);
  const stateRef = useRef({ dirty, pathname: location.pathname });
  const pendingRef = useRef<((value: boolean) => void) | undefined>(undefined);
  useLayoutEffect(() => {
    stateRef.current = { dirty, pathname: location.pathname };
  }, [dirty, location.pathname]);
  const decide = useCallback((value: boolean) => {
    pendingRef.current?.(value);
    pendingRef.current = undefined;
    setAsking(false);
  }, []);
  useEffect(() => () => pendingRef.current?.(false), []);
  useNavigationGuard(
    useCallback((attempt) => {
      const current = stateRef.current;
      if (!current.dirty) return true;
      const pathname = attempt.destination?.pathname;
      if (pathname === undefined || pathname === current.pathname) return true;
      pendingRef.current?.(false);
      setAsking(true);
      return new Promise<boolean>((resolve) => {
        pendingRef.current = resolve;
      });
    }, []),
  );
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
  return (
    <AlertDialog open={asking} onOpenChange={(next) => !next && decide(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('workspace.leaveTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('workspace.leaveDescription')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('workspace.stay')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' onClick={() => decide(true)}>
            {t('workspace.discard')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
