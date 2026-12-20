import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import plugin from '../../server/index.js';
import routes from '../../server/routes/index.js';

describe('@nocobase/app-plugin-approvals', () => {
  it('declares its Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-approvals',
      locales: expect.objectContaining({ 'en-US': expect.any(Function) }),
      serviceProviders: expect.any(Array),
      routes: expect.any(Array),
      database: { migrations: './database/migrations' },
    });
    expect(plugin.serviceProviders).toHaveLength(3);
  });

  it('declares routes an application can eject', async () => {
    expect(
      await validateEjectableManifest(
        path.resolve(import.meta.dirname, '../..'),
      ),
    ).toEqual([]);
  });

  it('contributes only API routes; their security is tested in center.test.ts', () => {
    expect(new Set(routes.map((route) => route.scope))).toEqual(
      new Set(['api']),
    );
  });
});
