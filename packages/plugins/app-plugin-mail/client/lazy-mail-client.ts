import type { ApiClient } from '@nocobase/app-client';

import { loadMailClient } from './load-mail-client.js';
import type { MailClient } from './mail-client.js';
import { requestMailUnreadCount } from './mail-unread-request.js';

type MailCall = (...args: readonly unknown[]) => Promise<unknown>;

/**
 * The application's `MailClient`, bound on every page of it. Only the unread count, which the navigation badge reads
 * everywhere, is at hand; the first call of any other method downloads the class. Every method of `MailClient`
 * answers with a promise, so callers see no difference.
 */
export function createLazyMailClient(api: ApiClient): MailClient {
  let loaded: MailClient | undefined;
  const load = async (): Promise<MailClient> => {
    const { MailClient } = await loadMailClient();
    return (loaded ??= new MailClient(api));
  };
  const calls = new Map<string, MailCall>([
    ['getUnreadCount', () => requestMailUnreadCount(api)],
  ]);
  return new Proxy({} as MailClient, {
    get(target, name, receiver): unknown {
      // `then` would make the client itself look like a promise to `await`.
      if (typeof name !== 'string' || name === 'then' || name in target)
        return Reflect.get(target, name, receiver);
      let call = calls.get(name);
      if (!call) {
        call = async (...args) => {
          const client = await load();
          return (client as unknown as Record<string, MailCall>)[name](...args);
        };
        calls.set(name, call);
      }
      return call;
    },
  });
}
