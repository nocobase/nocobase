import { findMailProviderPreset } from '../../shared/provider-presets.js';
import type { MailProviderView } from '../mail-client.js';

type NamedProvider = Pick<MailProviderView, 'type' | 'name' | 'title'>;

export type MailTranslate = (
  key: string,
  options?: Record<string, unknown>,
) => string;

/** The name people know a Provider by, if it has one: the one an administrator gave it, or its preset's. */
export function mailProviderKnownName(
  provider: NamedProvider,
  t: MailTranslate,
): string | undefined {
  if (provider.title) return provider.title;
  const preset = findMailProviderPreset(provider);
  return preset && mailProviderPresetName(preset.key, t);
}

/** A preset's name in the current language. */
export function mailProviderPresetName(key: string, t: MailTranslate): string {
  return t(`pages.settings.providerPresets.${key}`, { defaultValue: key });
}

/** A Provider's name: the one an administrator gave it, its preset's, or its entry's name in the configuration. */
export function mailProviderName(
  provider: NamedProvider,
  t: MailTranslate,
): string {
  return mailProviderKnownName(provider, t) ?? provider.name;
}

/**
 * How a Provider is named where its type is not shown beside it: its type, then its name, such as
 * `IMAP / SMTP · Company mail`. A name that already says the type, such as `Gmail 2`, stands alone.
 */
export function mailProviderLabel(
  provider: NamedProvider,
  typeTitle: string,
  t: MailTranslate,
): string {
  const name = mailProviderName(provider, t);
  if (!provider.title && name === provider.type) return typeTitle;
  return provider.title &&
    name.toLowerCase().startsWith(typeTitle.toLowerCase())
    ? name
    : `${typeTitle} · ${name}`;
}
