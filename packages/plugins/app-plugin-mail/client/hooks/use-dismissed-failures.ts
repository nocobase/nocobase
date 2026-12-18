import { resolveAppBase } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useState } from 'react';

/** The failures the Mail settings banner reports, each dismissed on its own. */
export type MailFailureKind = 'syncRuns' | 'submissions';

/** Per kind, the time of the latest failure the banner showed when it was dismissed. */
export type MailDismissedFailures = Readonly<
  Partial<Record<MailFailureKind, string>>
>;

const PREFIX = 'nocobase:mail:failures-dismissed:';

function read(key: string): MailDismissedFailures {
  try {
    const value: unknown = JSON.parse(
      globalThis.localStorage?.getItem(key) ?? '{}',
    );
    return typeof value === 'object' && value !== null ? value : {};
  } catch {
    return {};
  }
}

function write(key: string, value: MailDismissedFailures): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Storage refused (private mode): the banner only comes back on the next visit.
  }
}

/**
 * Which failures of the Mail settings banner the person dismissed: each kind stays hidden until it fails again after
 * the failure it showed. Kept in this browser per application and person, so nothing here needs another plugin's store.
 */
export function useDismissedFailures(): readonly [
  MailDismissedFailures,
  (latest: MailDismissedFailures) => void,
] {
  const { session } = useAuthentication();
  const key = `${PREFIX}${resolveAppBase()}:${session?.user.id ?? ''}`;
  const [kept, setKept] = useState(() => ({ key, value: read(key) }));
  const current = kept.key === key ? kept : { key, value: read(key) };
  if (current !== kept) setKept(current);
  return [
    current.value,
    (latest) => {
      const value = { ...current.value, ...latest };
      write(key, value);
      setKept({ key, value });
    },
  ];
}
