/**
 * Forgets the messages kept as "Not sent" once their person signs out. It is a React provider of the plugin, above every
 * route, so it covers a `ChatProvider` an application mounts itself as well as the plugin's own layout, and moving
 * between pages or layouts while signed in forgets nothing.
 */
import { useSessionIdentity } from '@nocobase/app-plugin-authentication/client';
import { useLayoutEffect, type PropsWithChildren, type ReactNode } from 'react';
import { useHref } from 'react-router';

import { clearUnsentMessages } from '../chat/unsent-messages.js';

/**
 * The applications, by base path, somebody was signed in to on this page. Not component state: a provider above may
 * mount this one again for each session, as authorization's does.
 */
const signedIn = new Set<string>();

export function UnsentMessagesCleanup({
  children,
}: PropsWithChildren): ReactNode {
  const base = useHref('/');
  const present = useSessionIdentity() !== null;
  useLayoutEffect(() => {
    if (present) signedIn.add(base);
    // Only the end of a session is a sign-out: having none yet may be a first read that is pending or failed. While a
    // session is read again it stays in place.
    else if (signedIn.delete(base)) clearUnsentMessages(base);
  }, [base, present]);
  return children;
}
