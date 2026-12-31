declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    foundation: {
      partner?: {
        code?: string;
      };
    };
  }
}

/**
 * Where System settings › Edition and support leads. The referral code of the partner who provides the application,
 * `foundation.partner.code` (`NOCOBASE_PARTNER_CODE`), goes along to Customer Portal, so an installation keeps its
 * partner without the partner changing the template or the image. Nothing else about the installation is sent.
 */
const PORTAL_URL = 'https://customer.nocobase.com';
const WEBSITE_URL = 'https://www.nocobase.com';
export const FORUM_URL = 'https://forum.nocobase.com';

const PARTNER_CODE = /^NB[A-Z0-9]{6}$/u;

/** The languages the website has besides English, which it serves without a prefix. */
const WEBSITE_LOCALES: ReadonlySet<string> = new Set([
  'de-DE',
  'es-ES',
  'fr-FR',
  'id-ID',
  'ja-JP',
  'ko-KR',
  'pt-BR',
  'ru-RU',
  'vi-VN',
  'zh-CN',
  'zh-TW',
]);

/** A usable referral code, or undefined for one that is missing or mistyped, which the link then leaves out. */
export function readPartnerCode(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const code = value.trim().toUpperCase();
  return PARTNER_CODE.test(code) ? code : undefined;
}

/**
 * Signing up in Customer Portal, where commercial licenses are bought. With a partner's code it is the partner's own
 * referral link: signing up goes on to creating the organization with the code filled in.
 */
export function portalUrl(partnerCode: string | undefined): string {
  const url = new URL('/register', PORTAL_URL);
  if (partnerCode) {
    url.searchParams.set('ref', partnerCode);
    url.searchParams.set('redirect', `/organization/new?ref=${partnerCode}`);
  }
  return url.href;
}

/** A page of the website in the viewer's language. */
export function websiteUrl(
  page: 'contact' | 'pricing',
  locale: string,
): string {
  const prefix = WEBSITE_LOCALES.has(locale) ? `/${locale}` : '';
  return new URL(`${prefix}/${page}/`, WEBSITE_URL).href;
}
