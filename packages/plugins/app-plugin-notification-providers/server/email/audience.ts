import {
  userAdministrationServiceToken,
  type UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import {
  validateNotificationTarget,
  type ChannelContext,
  type NotificationContent,
} from '@nocobase/app-plugin-notification';
import { normalizeBasePath } from '@nocobase/app-server/support';
import type { ServiceContainer } from '@nocobase/service-provider';

import type { EmailMessage, EmailRecipient } from './types.js';

/** The user lookup stays below the administration list's page limit. */
const USER_BATCH_SIZE = 100;

/**
 * Each enabled person's account address. Service accounts and disabled users have none; without the authentication
 * plugin nobody has one.
 */
export async function resolveAccountAddresses(
  container: ServiceContainer,
  userIds: readonly string[],
): Promise<ReadonlyMap<string, readonly EmailRecipient[]>> {
  const found = new Map<string, readonly EmailRecipient[]>();
  if (!container.has(userAdministrationServiceToken)) return found;
  const users: UserAdministrationService = container.resolve(
    userAdministrationServiceToken,
  );
  for (let index = 0; index < userIds.length; index += USER_BATCH_SIZE) {
    const batch = userIds.slice(index, index + USER_BATCH_SIZE);
    const page = await users.list({
      userIds: batch,
      status: 'enabled',
      kind: 'person',
      pageSize: batch.length,
    });
    for (const user of page.items)
      if (user.email) found.set(user.id, [{ address: user.email }]);
  }
  return found;
}

// Only a configured HTTP(S) origin can supply the host of a route in email.
export function emailOrigin(value?: string): string | undefined {
  if (
    typeof value !== 'string' ||
    !/^https?:\/\/[^/?#@\\\s]+\/?$/iu.test(value)
  )
    return;
  const url = URL.parse(value);
  if (!url || /(^|\.)localhost\.?$/iu.test(url.hostname)) return;
  return url.origin;
}

export function resolveTargetUrl(
  target: NotificationContent['target'],
  {
    publicOrigin,
    publicBasePath,
  }: Pick<ChannelContext, 'publicOrigin' | 'publicBasePath'>,
): string | undefined {
  try {
    const valid = validateNotificationTarget(target);
    if (!valid) return;
    if (valid.type === 'url') return valid.url;
    const origin = emailOrigin(publicOrigin);
    if (!origin) return;
    const base = normalizeBasePath(publicBasePath ?? '');
    const path = base + valid.path;
    // Reject traversal before URL normalization, including encoded dots and separators.
    const pathname = decodeURIComponent(path.split(/[?#]/u, 1)[0]);
    if (pathname.includes('\\') || pathname.split('/').includes('..')) return;
    const url = new URL(path, origin);
    if (url.origin === origin && url.pathname.startsWith(base + '/'))
      return url.href;
  } catch {
    // An invalid target must not prevent delivery of the message itself.
    return;
  }
}

// A link to /approvals/420 does not already link to /approvals/42.
function containsUrl(text: string, url: string): boolean {
  return text
    .split(url)
    .some(
      (suffix, index) =>
        index > 0 && /^(?:$|[\s)>\]"'，。！？]|[.,!?;:](?:\s|$))/u.test(suffix),
    );
}

/** One email to every recipient's address, with the plain text and the HTML a kind rendered. */
export function composeEmail(
  content: NotificationContent,
  recipients: readonly EmailRecipient[],
  targetUrl?: string,
): EmailMessage {
  const [first, ...rest] = recipients.map(({ address }) => address);
  const text = content.body.trim() ? content.body : content.title;
  return {
    subject: content.title,
    to: [first, ...rest],
    text:
      targetUrl && !containsUrl(text, targetUrl)
        ? text.trimEnd() + '\n\n' + targetUrl
        : text,
    ...(content.html ? { html: content.html } : {}),
  };
}
