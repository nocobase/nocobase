import { describe, expect, it } from 'vitest';

import metadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/index.js';

describe('@nocobase/app-plugin-mail', () => {
  it('declares the Mail Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-mail',
      locales: expect.objectContaining({ 'en-US': expect.any(Function) }),
      serviceProviders: expect.any(Array),
    });
    const roots = plugin.routes.slice(0, 2);
    const operations = plugin.routes.slice(2);
    expect(roots.map((route) => route.scope)).toEqual(['root', 'root']);
    expect(operations).toHaveLength(
      Object.keys(metadata.nocobase.ejectable.server).length,
    );
    expect(operations.every((route) => route.scope === 'api')).toBe(true);
    expect(plugin.queue).toBeUndefined();
    expect(plugin.database).toEqual({
      migrations: './database/migrations',
    });
  });
});
