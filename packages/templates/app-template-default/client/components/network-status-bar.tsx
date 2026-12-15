import {
  realtimeClientToken,
  useRealtimeConnectionState,
  useService,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronDown, RefreshCw, WifiOff } from 'lucide-react';
import {
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import { cn } from 'cn';

import { NetworkStatusRegion } from './network-status-region.js';

/** A quick reconnect or a brief network blip is not worth interrupting anyone. */
export const NETWORK_STATUS_DELAY_MS = 3000;

function subscribeOnline(listener: () => void): () => void {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export interface NetworkStatusBarProps {
  readonly className?: string;
}

/**
 * A non-blocking notice for a lasting network problem, a warning strip in the layout's flow below the header, so it
 * pushes the page down instead of covering the navigation or the page. Pages keep working over HTTP; only their
 * automatic updates pause until the connection recovers, which then refreshes permissions and data by itself.
 */
export function NetworkStatusBar({
  className,
}: NetworkStatusBarProps): ReactElement | null {
  return useContext(NetworkStatusRegion) ? (
    <NetworkStatusNotice className={className} />
  ) : null;
}

function NetworkStatusNotice({
  className,
}: NetworkStatusBarProps): ReactElement | null {
  const { t } = useTranslation();
  const realtime = useService(realtimeClientToken);
  const state = useRealtimeConnectionState();
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const problem = !online
    ? 'offline'
    : state === 'connecting' || state === 'reconnecting'
      ? 'unstable'
      : undefined;
  const failing = problem !== undefined;
  // One episode per continuous problem, so switching between offline, connecting and reconnecting keeps its delay
  // and a new problem waits again from the start.
  const episode = useMemo(() => (failing ? {} : undefined), [failing]);
  const [confirmed, setConfirmed] = useState<object>();
  useEffect(() => {
    if (!episode) return;
    const timer = setTimeout(
      () => setConfirmed(episode),
      NETWORK_STATUS_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [episode]);
  if (!problem || !episode || confirmed !== episode) return null;
  return (
    <NetworkStatusStrip
      className={className}
      icon={
        problem === 'offline' ? (
          <WifiOff aria-hidden className='size-4 shrink-0' />
        ) : (
          <RefreshCw
            aria-hidden
            className='size-4 shrink-0 motion-safe:animate-spin'
          />
        )
      }
      message={t(
        problem === 'offline' ? 'network.offline' : 'network.unstable',
      )}
      action={
        problem === 'unstable' ? (
          <Button
            size='sm'
            variant='outline'
            className='shrink-0'
            onClick={() => realtime.reconnect()}
          >
            {t('network.retry')}
          </Button>
        ) : null
      }
    />
  );
}

/** Whether the element's text is cut by its single-line truncation, measured again on every resize. */
function useTruncated(element: HTMLElement | null, watch: unknown): boolean {
  const [truncated, setTruncated] = useState(false);
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    const measure = (): void =>
      setTruncated(element.scrollWidth > element.clientWidth + 1);
    // The observer reports once when it starts, then on every resize.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, watch]);
  return truncated;
}

interface NetworkStatusStripProps {
  readonly className?: string;
  readonly icon: ReactNode;
  readonly message: string;
  readonly action: ReactNode;
}

/**
 * The strip itself. Below the `md` breakpoint the message keeps to one line, ending in an ellipsis, and a toggle
 * beside it unfolds the full text in place and folds it again; a tap on the message does the same. From `md` up the
 * message has the room to show in full, wrapping if it must, so nothing is cut and no toggle shows. The strip remounts
 * with each problem episode, so a new notice always starts folded.
 */
function NetworkStatusStrip({
  className,
  icon,
  message,
  action,
}: NetworkStatusStripProps): ReactElement {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState<HTMLSpanElement | null>(null);
  const truncated = useTruncated(text, message);
  const foldable = truncated || expanded;
  const toggle = (): void => setExpanded((current) => !current);
  return (
    <div
      role='status'
      className={cn(
        'flex shrink-0 items-center gap-2 border-b border-(--status-warning)/25 bg-(--status-warning-background) px-3 py-1.5 text-sm text-(--status-warning) md:gap-3 md:px-4 md:py-2',
        className,
      )}
    >
      {icon}
      {/* ui-component-exception: on a phone the folded message itself unfolds on a tap, as the toggle beside it does for keyboard and screen reader users */}
      <span
        ref={setText}
        className={cn(
          'min-w-0 flex-1',
          !expanded && 'max-md:truncate',
          foldable && 'max-md:cursor-pointer',
        )}
        onClick={foldable ? toggle : undefined}
      >
        {message}
      </span>
      {foldable ? (
        <Button
          size='icon-sm'
          variant='ghost'
          className='shrink-0 text-inherit hover:bg-(--status-warning)/10 hover:text-inherit md:hidden'
          aria-expanded={expanded}
          aria-label={t(expanded ? 'network.showLess' : 'network.showMore')}
          onClick={toggle}
        >
          <ChevronDown
            aria-hidden
            className={cn(
              'size-4 transition-transform',
              expanded && 'rotate-180',
            )}
          />
        </Button>
      ) : null}
      {action}
    </div>
  );
}
