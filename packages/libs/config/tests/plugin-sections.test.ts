import { describe, expect, it } from 'vitest';

import {
  normalizePluginConfigSections,
  resolvePluginConfigSections,
  type NormalizePluginConfigSectionsOptions,
} from '../src/plugin-sections.js';

const options: NormalizePluginConfigSectionsOptions = {
  side: 'Server',
  packageName: '@example/a',
  factoryDescription: 'an AppConfigFactory',
  normalizePackageName: (name) => name.trim(),
  reservedSections: new Set(['database']),
};
const factory = (): object => ({});

describe('normalizePluginConfigSections()', () => {
  it('rewrites factories and overrides to one frozen shape', () => {
    const sections = normalizePluginConfigSections(
      { plain: factory, taken: { factory, replaces: ' @example/b ' } },
      options,
    );
    expect(sections).toEqual({
      plain: { factory },
      taken: { factory, replaces: '@example/b' },
    });
    expect(Object.isFrozen(sections)).toBe(true);
    expect(Object.isFrozen(sections?.['plain'])).toBe(true);
    expect(normalizePluginConfigSections(undefined, options)).toBeUndefined();
  });

  it.each([
    [
      {},
      'Server plugin "@example/a" config must declare at least one section.',
    ],
    [
      { 'not-camel': factory },
      'Server plugin "@example/a" config section "not-camel" must be a camelCase identifier.',
    ],
    [
      { database: factory },
      'Server plugin "@example/a" cannot declare reserved bootstrap configuration section "database".',
    ],
    [
      { example: null as never },
      'Server plugin "@example/a" config section "example" must be an AppConfigFactory or { factory, replaces }.',
    ],
    [
      { example: { factory, replaces: '@example/a' } },
      'Server plugin "@example/a" config section "example" cannot replace itself.',
    ],
  ])('refuses %j', (config, message) => {
    expect(() => normalizePluginConfigSections(config, options)).toThrow(
      message,
    );
  });
});

describe('resolvePluginConfigSections()', () => {
  /** Plugins declaring the section `example`; each value names what that plugin replaces. */
  const plugins = (declarations: Readonly<Record<string, string | null>>) =>
    Object.entries(declarations).map(([packageName, replaces]) => ({
      packageName,
      config: {
        example: {
          factory: packageName,
          ...(replaces === null ? {} : { replaces }),
        },
      },
    }));

  it.each([
    ['the only declaration', { a: null }, 'a'],
    ['a replacement of an absent plugin', { a: 'missing' }, 'a'],
    ['the end of a chain, in any order', { b: 'a', c: 'b', a: null }, 'c'],
  ])('selects %s', (_case, declarations, winner) => {
    expect(
      resolvePluginConfigSections(
        [{ packageName: 'none' }, ...plugins(declarations)],
        'Client',
      ),
    ).toEqual(new Map([['example', winner]]));
  });

  it.each([
    [
      { a: null, b: null },
      "is declared by multiple plugins: a, b. Use { factory, replaces } to replace another plugin's section.",
    ],
    [{ a: null, b: 'a', c: 'a' }, 'has multiple plugins replacing "a": b, c.'],
    [{ a: 'b', b: 'c', c: 'b' }, 'has multiple plugins replacing "b": a, c.'],
    [
      { d: null, a: 'b', b: 'c', c: 'a' },
      'has circular replaces declarations: a -> b -> c -> a.',
    ],
  ])('refuses %j', (declarations, message) => {
    expect(() =>
      resolvePluginConfigSections(plugins(declarations), 'Client'),
    ).toThrow(`Client plugin configuration section "example" ${message}`);
  });
});
