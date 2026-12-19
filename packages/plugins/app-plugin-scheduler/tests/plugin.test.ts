import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import packageMetadata from '../package.json' with { type: 'json' };
import plugin from '../server/index.js';
import serverLocales from '../server/locales/index.js';

describe('@nocobase/app-plugin-scheduler', () => {
  it('declares only its selected Server capabilities', () => {
    expect(plugin).toMatchObject({
      packageName: '@nocobase/app-plugin-scheduler',
      locales: {
        'en-US': expect.any(Function),
        'zh-CN': expect.any(Function),
      },
      serviceProviders: expect.any(Array),
      routes: expect.any(Array),
      database: {
        migrations: './database/migrations',
      },
    });
    // Scheduling runs on @nocobase/jobs; the plugin contributes no queue jobs.
    expect(plugin.queue).toBeUndefined();
  });

  it('publishes App Agent guidance for declaring and dispatching schedules', () => {
    const source = readFileSync(
      new URL(
        '../skills/nocobase-app-plugin-scheduler/SKILL.md',
        import.meta.url,
      ),
      'utf8',
    );
    expect(packageMetadata.files).toContain('skills');
    expect(source).toContain('name: nocobase-app-plugin-scheduler');
    const references = Array.from(
      source.matchAll(/\]\((references\/[^)]+)\)/g),
      (match) => match[1],
    );
    expect(references.length).toBeGreaterThan(0);
    for (const reference of references) {
      const content = readFileSync(
        new URL(
          `../skills/nocobase-app-plugin-scheduler/${reference}`,
          import.meta.url,
        ),
        'utf8',
      );
      expect(content.trim().length).toBeGreaterThan(0);
    }
  });

  it('translates every server text into all twelve languages', async () => {
    const keys = (value: unknown, prefix = ''): string[] =>
      value && typeof value === 'object'
        ? Object.entries(value).flatMap(([key, child]) =>
            keys(child, `${prefix}${key}.`),
          )
        : [prefix.slice(0, -1)];
    const english = keys((await serverLocales['en-US']!()).default);
    expect(english).toContain('audit.operations.runSchedule');
    expect(Object.keys(serverLocales)).toHaveLength(12);
    for (const [language, load] of Object.entries(serverLocales)) {
      const resource = (await load()).default;
      expect({ language, keys: keys(resource).sort() }).toEqual({
        language,
        keys: [...english].sort(),
      });
    }
  });
});
