import { describe, expect, it } from 'vitest';

import plugin from '../../server/index.js';

describe('@nocobase/app-plugin-table-views', () => {
  it('declares only its selected Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-table-views',
      serviceProviders: expect.any(Array),
      routes: expect.any(Array),
      database: {
        migrations: './database/migrations',
        seeds: './database/seeds',
      },
    });
  });
});
