import { createAppClientConfig } from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import {
  allowsCustomSidebarFooter,
  DEFAULT_LOGO,
  readShellConfig,
  resolveSidebarEdition,
} from '../../client/lib/shell-config.js';

// The sidebar footer's own text is a Professional and Enterprise feature; these cases read it where it is offered.
const read = (rawConfig: Record<string, unknown>, customFooterAllowed = true) =>
  readShellConfig(createAppClientConfig({ rawConfig }), customFooterAllowed);

describe('shell configuration', () => {
  it('defaults to the sidebar entry, the full footer and the NocoBase brand', () => {
    expect(read({})).toEqual({
      brand: {
        title: 'NocoBase',
        logo: DEFAULT_LOGO,
        customLogo: false,
        watermark: { kind: 'builtin' },
      },
      systemSettings: { entry: 'sidebar', enabled: true },
      sidebarFooter: 'default',
      sidebarVariant: 'sidebar',
    });
  });

  it.each(['sidebar', 'floating', 'inset'] as const)(
    'reads the sidebar variant %s',
    (variant) => {
      expect(read({ layout: { sidebarVariant: variant } })).toMatchObject({
        sidebarVariant: variant,
      });
    },
  );

  it('falls back through the logo variants', () => {
    expect(read({ app: { logo: '/assets/acme.svg' } }).brand.logo).toEqual({
      light: '/assets/acme.svg',
      dark: '/assets/acme.svg',
      mark: '/assets/acme.svg',
      markDark: '/assets/acme.svg',
    });
    expect(
      read({
        app: { logo: { light: '/l.png', dark: '/d.png', mark: '/m.png' } },
      }).brand.logo,
    ).toEqual({
      light: '/l.png',
      dark: '/d.png',
      mark: '/m.png',
      markDark: '/m.png',
    });
    expect(
      read({ app: { logo: { light: '/l.png', dark: '/d.png' } } }).brand.logo,
    ).toEqual({
      light: '/l.png',
      dark: '/d.png',
      mark: '/l.png',
      markDark: '/d.png',
    });
    expect(
      read({ app: { logo: { mark: 'https://cdn.example/m.svg' } } }).brand.logo
        .light,
    ).toBe('https://cdn.example/m.svg');
  });

  it('draws the NocoBase watermark, an image of its own, or none, whatever the logo', () => {
    const watermark = (app: Record<string, unknown>) =>
      read({ app }).brand.watermark;
    // Left out, the NocoBase geometry, a custom logo or not.
    expect(watermark({ logo: '/a.svg' })).toEqual({ kind: 'builtin' });
    expect(watermark({ watermark: '/assets/w.svg' })).toEqual({
      kind: 'image',
      url: '/assets/w.svg',
    });
    expect(
      watermark({ watermark: ' /api/config/appearance/assets/w.png ' }),
    ).toEqual({ kind: 'image', url: '/api/config/appearance/assets/w.png' });
    // Empty is none, and never falls back to the NocoBase geometry.
    expect(watermark({ watermark: '' })).toBeUndefined();
    // What earlier versions stored keeps its meaning.
    expect(watermark({ logo: '/a.svg', watermark: true })).toEqual({
      kind: 'builtin',
    });
    expect(watermark({ watermark: false })).toBeUndefined();
    expect(watermark({ watermark: 'watermark.svg' })).toBeUndefined();
  });

  it('ignores addresses a logo or icon may not have, and values of the wrong shape', () => {
    const config = read({
      app: {
        title: '  ',
        logo: 'javascript:alert(1)',
      },
      systemSettings: { entry: 'top', enabled: 'no' },
      layout: {
        sidebarFooter: { subtitle: 'No title' },
        settingsMenuStyle: 'collapsible',
        sidebarVariant: true,
      },
    });
    expect(config.brand).toMatchObject({
      title: 'NocoBase',
      logo: DEFAULT_LOGO,
      customLogo: false,
    });
    expect(config.systemSettings).toEqual({ entry: 'sidebar', enabled: true });
    expect(config.sidebarFooter).toBe('default');
    expect(config.sidebarVariant).toBe('sidebar');
  });

  it('reads the entry, the switch and the footer', () => {
    const config = read({
      systemSettings: { entry: 'header', enabled: false },
      layout: {
        sidebarFooter: { title: ' Acme ', subtitle: 'v3', href: 'mailto:x' },
      },
    });
    expect(config.systemSettings).toEqual({ entry: 'header', enabled: false });
    // Only a valid http(s) link is kept, trimmed like the title and subtitle.
    expect(config.sidebarFooter).toEqual({ title: 'Acme', subtitle: 'v3' });
    expect(
      read({
        layout: {
          sidebarFooter: {
            title: 'Acme',
            href: '  https://example.com/docs  ',
          },
        },
      }).sidebarFooter,
    ).toEqual({ title: 'Acme', href: 'https://example.com/docs' });
    expect(
      read({
        layout: {
          sidebarFooter: {
            title: 'Acme',
            href: 'https://bad url',
          },
        },
      }).sidebarFooter,
    ).toEqual({ title: 'Acme' });
    expect(
      read({
        layout: {
          sidebarFooter: {
            title: 'Acme',
            href: 'https://user:pass@example.com',
          },
        },
      }).sidebarFooter,
    ).toEqual({ title: 'Acme' });
    expect(read({ layout: { sidebarFooter: false } }).sidebarFooter).toBe(
      false,
    );
    expect(read({ layout: { sidebarFooter: 'compact' } }).sidebarFooter).toBe(
      'compact',
    );
  });

  it('keeps the NocoBase footer instead of the application’s own text outside Professional and Enterprise', () => {
    const own = { layout: { sidebarFooter: { title: 'Acme' } } };
    expect(read(own, false).sidebarFooter).toBe('default');
    expect(
      read({ layout: { sidebarFooter: 'compact' } }, false).sidebarFooter,
    ).toBe('compact');
    expect(allowsCustomSidebarFooter('ce')).toBe(false);
    expect(allowsCustomSidebarFooter(undefined)).toBe(false);
    expect(allowsCustomSidebarFooter('pro')).toBe(true);
    expect(allowsCustomSidebarFooter('ee')).toBe(true);
  });

  it('maps product editions from explicit metadata or official template packages', () => {
    expect(
      resolveSidebarEdition(undefined, '@nocobase/app-template-default'),
    ).toBe('ce');
    expect(resolveSidebarEdition(undefined, '@nocobase/app-template-pro')).toBe(
      'pro',
    );
    expect(
      resolveSidebarEdition(undefined, '@nocobase/app-template-enterprise'),
    ).toBe('ee');
    expect(
      resolveSidebarEdition(undefined, '@nocobase/app-template-multi-portal'),
    ).toBe('ee');
    expect(resolveSidebarEdition('pro', '@nocobase/app-template-default')).toBe(
      'pro',
    );
    expect(resolveSidebarEdition('enterprise', undefined)).toBe('ee');
    expect(resolveSidebarEdition('community', undefined)).toBe('ce');
    expect(
      resolveSidebarEdition(undefined, '@acme/app-template-custom'),
    ).toBeUndefined();
    expect(resolveSidebarEdition('toString', undefined)).toBeUndefined();
    expect(resolveSidebarEdition('constructor', undefined)).toBeUndefined();
    expect(resolveSidebarEdition('__proto__', undefined)).toBeUndefined();
    expect(
      resolveSidebarEdition(undefined, '@nocobase/app-template-toString'),
    ).toBeUndefined();
  });
});
