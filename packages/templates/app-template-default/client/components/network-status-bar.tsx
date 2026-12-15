import {
  realtimeClientToken,
  useRealtimeConnectionState,
  useService,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCw, WifiOff } from 'lucide-react';
import {
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactElement,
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
    <div
      role='status'
      className={cn(
        'flex shrink-0 items-center gap-3 border-b border-(--status-warning)/25 bg-(--status-warning-background) px-3 py-2 text-sm text-(--status-warning) md:px-4',
        className,
      )}
    >
      {problem === 'offline' ? (
        <WifiOff aria-hidden className='size-4 shrink-0' />
      ) : (
        <RefreshCw
          aria-hidden
          className='size-4 shrink-0 motion-safe:animate-spin'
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
  );
}
