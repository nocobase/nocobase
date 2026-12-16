import type { MailProviderView } from '../mail-client.js';

type NamedProvider = Pick<MailProviderView, 'name' | 'title'>;

/** A Provider's name: the one an administrator gave it, or its entry's name in the configuration. */
export function mailProviderName(provider: NamedProvider): string {
  return provider.title ?? provider.name;
}

/**
 * How a Provider is named where its type is not shown beside it: its type, then its name, such as
 * `IMAP / SMTP · Company mail`. A name that already says the type, such as `Gmail 2`, stands alone.
 */
export function mailProviderLabel(
  provider: NamedProvider & Pick<MailProviderView, 'type'>,
  typeTitle: string,
): string {
  const name = mailProviderName(provider);
  if (!provider.title && name === provider.type) return typeTitle;
  return provider.title &&
    name.toLowerCase().startsWith(typeTitle.toLowerCase())
    ? name
    : `${typeTitle} · ${name}`;
}
