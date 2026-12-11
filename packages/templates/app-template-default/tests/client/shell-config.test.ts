import { createAppClientConfig } from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LOGO,
  readShellConfig,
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
        favicon: undefined,
        watermark: true,
      },
      systemSettings: { entry: 'sidebar', enabled: true },
      sidebarFooter: 'default',
    });
  });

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
        favicon: '//evil.example/x.ico',
      },
      systemSettings: { entry: 'top', enabled: 'no' },
      layout: { sidebarFooter: { subtitle: 'No title' } },
    });
    expect(config.brand).toMatchObject({
      title: 'NocoBase',
      logo: DEFAULT_LOGO,
      customLogo: false,
      favicon: undefined,
    });
    expect(config.systemSettings).toEqual({ entry: 'sidebar', enabled: true });
    expect(config.sidebarFooter).toBe('default');
  });

  it('reads the entry, the switch and the footer', () => {
    const config = read({
      systemSettings: { entry: 'header', enabled: false },
      layout: {
        sidebarFooter: { title: ' Acme ', subtitle: 'v3', href: 'mailto:x' },
      },
    });
    expect(config.systemSettings).toEqual({ entry: 'header', enabled: false });
    // Only an http(s) link is kept.
    expect(config.sidebarFooter).toEqual({ title: 'Acme', subtitle: 'v3' });
    expect(read({ layout: { sidebarFooter: false } }).sidebarFooter).toBe(
      false,
    );
    expect(read({ layout: { sidebarFooter: 'compact' } }).sidebarFooter).toBe(
      'compact',
    );
  });
});
