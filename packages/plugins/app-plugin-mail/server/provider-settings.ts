import type { MailProviderConfigEntry } from './config.js';

/** The types the settings page adds and edits, in the order it offers them; `mailConfig` declares their fields. */
export const BUILT_IN_PROVIDER_TYPES: ReadonlySet<string> = new Set([
  'imap-smtp',
  'gmail',
  'microsoft',
]);

/** What people see a configured Provider as: its title, or its entry's name when it has none. */
export function providerDisplayName(
  name: string,
  entry: Pick<MailProviderConfigEntry, 'title'>,
): string {
  return (typeof entry.title === 'string' && entry.title.trim()) || name;
}
