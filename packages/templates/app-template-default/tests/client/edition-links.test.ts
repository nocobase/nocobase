import { describe, expect, it } from 'vitest';

import {
  portalUrl,
  readPartnerCode,
  websiteUrl,
} from '../../client/pages/settings/edition/links.js';

describe('Edition and support links', () => {
  it('lead to Customer Portal and the website in the viewer’s language', () => {
    expect(portalUrl(undefined)).toBe('https://customer.nocobase.com/register');
    expect(websiteUrl('pricing', 'en-US')).toBe(
      'https://www.nocobase.com/pricing/',
    );
    expect(websiteUrl('contact', 'zh-CN')).toBe(
      'https://www.nocobase.com/zh-CN/contact/',
    );
    // The website does not have this language, so it opens in English.
    expect(websiteUrl('contact', 'ar-EG')).toBe(
      'https://www.nocobase.com/contact/',
    );
  });

  it('carry the partner’s referral code to Customer Portal as the partner’s own referral link', () => {
    const portal = new URL(portalUrl('NB12AB34'));
    expect(portal.origin + portal.pathname).toBe(
      'https://customer.nocobase.com/register',
    );
    expect(Object.fromEntries(portal.searchParams)).toEqual({
      ref: 'NB12AB34',
      redirect: '/organization/new?ref=NB12AB34',
    });
  });

  it.each([
    [' nb12ab34 ', 'NB12AB34'],
    ['', undefined],
    [undefined, undefined],
    ['ACME', undefined],
    ['NB12AB345', undefined],
    ['https://example.com', undefined],
    [12345678, undefined],
  ])('reads the configured code %j as %j', (value, code) => {
    expect(readPartnerCode(value)).toBe(code);
  });
});
