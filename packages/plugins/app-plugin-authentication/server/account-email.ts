import type { EmailMessage } from '@nocobase/mailer';

import locales from './locales/index.js';
import type { AccountEmailTexts } from './locales/en-US.js';

/** The language used when the request's own has no email text. */
const BASE_EMAIL_LOCALE = 'en-US';

/** The built-in password reset or email verification message, in one language. */
export async function accountEmail(
  kind: keyof AccountEmailTexts,
  data: { readonly user: { readonly email: string }; readonly url: string },
  appName: string,
  locale?: string,
): Promise<EmailMessage> {
  const load =
    locale && Object.hasOwn(locales, locale)
      ? locales[locale]
      : locales[BASE_EMAIL_LOCALE];
  const { default: resource } = (await load()) as {
    default: AccountEmailTexts;
  };
  const texts = resource[kind];
  const fill = (text: string): string =>
    text.replaceAll('{{app}}', () => appName);
  const intro = fill(texts.intro);
  return {
    to: data.user.email,
    subject: fill(texts.subject),
    text: `${intro}\n${data.url}\n\n${texts.ignore}`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${escapeHtml(data.url)}">${escapeHtml(texts.action)}</a></p><p>${escapeHtml(texts.ignore)}</p>`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;');
}
