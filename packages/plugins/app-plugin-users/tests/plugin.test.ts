import path from 'node:path';

import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import plugin from '../server/index.js';

describe('@nocobase/app-plugin-users', () => {
  it('declares only its selected Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-users',
      locales: {
        'en-US': expect.any(Function),
        'zh-CN': expect.any(Function),
      },
      serviceProviders: expect.any(Array),
      routes: expect.any(Array),
    });
  });

  // `nocobase plugin eject` reads `nocobase.ejectable`: every listed file exists and a copy of it compiles in an
  // application unchanged (no relative imports, a server route with no use()).
  it('declares a manifest of ejectable units the eject command accepts', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
  });
});
