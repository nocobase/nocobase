import { describe, expect, it } from 'vitest';

import enUS from '../client/locales/en-US.js';
import locales from '../client/locales/index.js';

const PLURAL = /_(zero|one|two|few|many|other)$/u;

/** Every leaf of a resource as `path → text`. */
function leaves(
  resource: unknown,
  prefix = '',
  into = new Map<string, string>(),
): Map<string, string> {
  for (const [key, value] of Object.entries(resource as object)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') into.set(path, value);
    else leaves(value, path, into);
  }
  return into;
}

/** The interpolations a text uses, such as `{{count}}`. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/\{\{(\w+)\}\}/gu)].map((match) => match[1]!).sort();
}

const english = leaves(enUS);
const baseOf = (path: string) => path.replace(PLURAL, '');
const englishBases = new Set([...english.keys()].map(baseOf));

describe('scheduler locales', () => {
  it.each(Object.keys(locales).filter((locale) => locale !== 'en-US'))(
    '%s has every English key, its own wording and the same interpolations',
    async (locale) => {
      const module = (await locales[locale]!()) as { default: unknown };
      const translated = leaves(module.default);
      expect(new Set([...translated.keys()].map(baseOf))).toEqual(englishBases);
      for (const [path, text] of english) {
        // A plural form the language lacks reads the `_other` form, which carries every interpolation.
        const own =
          translated.get(path) ??
          translated.get(path.replace(PLURAL, '_other'));
        expect(own, `${locale} ${path}`).toBeDefined();
        if (!PLURAL.test(path) || path.endsWith('_other'))
          expect(placeholders(own!), `${locale} ${path}`).toEqual(
            placeholders(text),
          );
      }
      // The page's own wording is translated, not copied from English.
      expect(translated.get('page.description')).not.toBe(
        english.get('page.description'),
      );
      expect(translated.get('config.safety.readOnly')).not.toBe(
        english.get('config.safety.readOnly'),
      );
    },
  );

  // i18next picks the form `Intl.PluralRules` names, including `many` for large round numbers in Spanish, French and
  // Portuguese; a missing form falls back to the source language instead of `_other`.
  it.each(Object.keys(locales))(
    '%s has every plural form its language selects',
    async (locale) => {
      const module = (await locales[locale]!()) as { default: unknown };
      const translated = leaves(module.default);
      const rules = new Intl.PluralRules(locale);
      const forms = new Set(
        [0, 1, 2, 3, 5, 11, 21, 101, 1.5, 1_000_000].map((count) =>
          rules.select(count),
        ),
      );
      for (const path of english.keys())
        if (path.endsWith('_other'))
          for (const form of forms)
            expect(
              translated.has(path.replace(/_other$/u, `_${form}`)),
              `${locale} ${path} ${form}`,
            ).toBe(true);
    },
  );
});
