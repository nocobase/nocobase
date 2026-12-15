import {
  realtimeClientToken,
  useRealtimeConnectionState,
  useService,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCw, WifiOff } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
} from 'react';

import { Button } from '#components/ui/button';

/** A quick reconnect or a brief network blip is not worth interrupting anyone. */
export const NETWORK_STATUS_DELAY_MS = 3000;

/**
 * The height the notice covers at the bottom of the screen, published by `SessionPreparation` to everything inside the
 * signed-in region. The shell column and standalone pages reserve it as bottom padding, so the page's scrolling area and
 * its sticky action bars end above the notice instead of under it.
 */
export const NETWORK_STATUS_INSET = '--network-status-inset';

export interface NetworkStatusBarProps {
  /** Called with the height the notice covers, in pixels, and with 0 once it is hidden. */
  readonly onInsetChange?: (height: number) => void;
}

function subscribeOnline(listener: () => void): () => void {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

/**
 * A non-blocking notice for a lasting network problem. Pages keep working over HTTP; only their automatic updates
 * pause until the connection recovers, which then refreshes permissions and data by itself.
 */
export function NetworkStatusBar({
  onInsetChange,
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
  const visible = problem !== undefined && confirmed === episode;
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!visible || !element || !onInsetChange) return;
    const measure = () => onInsetChange(element.offsetHeight);
    measure();
    const observer =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(measure);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      onInsetChange(0);
    };
  }, [visible, onInsetChange]);
  if (!visible) return null;
  return (
    // The wrapper's padding counts in the covered height, so the reserved space keeps the notice's gap to the page.
    <div
      ref={ref}
      className='pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pt-2 pb-4'
    >
      <div
        role='status'
        className='pointer-events-auto flex max-w-xl items-center gap-3 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg'
      >
        {problem === 'offline' ? (
          <WifiOff aria-hidden className='size-4 shrink-0 text-destructive' />
        ) : (
          <RefreshCw
            aria-hidden
            className='size-4 shrink-0 text-muted-foreground motion-safe:animate-spin'
          />
        )}
        <span className='min-w-0 flex-1'>
          {t(problem === 'offline' ? 'network.offline' : 'network.unstable')}
        </span>
        {problem === 'unstable' ? (
          <Button
            size='sm'
            variant='outline'
            className='shrink-0'
            onClick={() => realtime.reconnect()}
          >
            {t('network.retry')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
