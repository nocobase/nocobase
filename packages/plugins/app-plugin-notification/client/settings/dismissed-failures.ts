import { resolveAppBase } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useState } from 'react';

const PREFIX = 'nocobase:notification:failures-dismissed:';

function read(key: string): string | undefined {
  try {
    return globalThis.localStorage?.getItem(key) ?? undefined;
  } catch {
    return undefined;
  }
}

function write(key: string, value: string): void {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // Storage refused (private mode): the banner only comes back on the next visit.
  }
}

/**
 * When the person dismissed the failure banner, as the time of the latest failure it showed; the banner stays hidden
 * until a failure newer than that. Kept in this browser per application and person: the Users plugin's preferences
 * are not reachable from here, since that plugin depends on this one.
 */
export function useDismissedFailures(): readonly [
  string | undefined,
  (latest: string) => void,
] {
  const { session } = useAuthentication();
  const key = `${PREFIX}${resolveAppBase()}:${session?.user.id ?? ''}`;
  const [kept, setKept] = useState(() => ({ key, value: read(key) }));
  const current = kept.key === key ? kept : { key, value: read(key) };
  if (current !== kept) setKept(current);
  return [
    current.value,
    (latest) => {
      write(key, latest);
      setKept({ key, value: latest });
    },
  ];
}
