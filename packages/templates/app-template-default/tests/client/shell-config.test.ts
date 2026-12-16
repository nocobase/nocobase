import { createAppClientConfig } from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LOGO,
  readShellConfig,
  resolveSidebarEdition,
} from '../../client/lib/shell-config.js';

const read = (rawConfig: Record<string, unknown>) =>
  readShellConfig(createAppClientConfig({ rawConfig }));

describe('shell configuration', () => {
  it('defaults to the sidebar entry, the full footer and the NocoBase brand', () => {
    expect(read({})).toEqual({
      brand: {
        title: 'NocoBase',
        logo: DEFAULT_LOGO,
        customLogo: false,
        watermark: true,
      },
      systemSettings: { entry: 'sidebar', enabled: true },
      sidebarFooter: 'default',
      settingsMenuStyle: 'collapsible',
      sidebarVariant: 'sidebar',
    });
  });

  it.each(['collapsible', 'grouped', 'submenu'] as const)(
    'reads the settings menu style %s',
    (style) => {
      expect(read({ layout: { settingsMenuStyle: style } })).toMatchObject({
        settingsMenuStyle: style,
      });
    },
  );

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

  it('turns the watermark off for a custom logo unless it is asked for', () => {
    expect(read({ app: { logo: '/a.svg' } }).brand.watermark).toBe(false);
    expect(
      read({ app: { logo: '/a.svg', watermark: true } }).brand.watermark,
    ).toBe(true);
    expect(read({ app: { watermark: false } }).brand.watermark).toBe(false);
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
        settingsMenuStyle: 'tree',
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
    expect(config.settingsMenuStyle).toBe('collapsible');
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
