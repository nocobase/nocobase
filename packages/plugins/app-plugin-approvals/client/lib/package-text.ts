/**
 * The texts of an approval package (architecture.md 3.6): a name that is a locale key (`node.mgr`) reads from
 * `locales/<language>.json` of the files shown, then `locales/en-US.json`, else as written, as the server resolves it.
 */
import { flattenMessages } from '../../shared/definition/locale.js';

const LOCALE_KEY = /^[A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)+$/;

export const isLocaleKey = (value: string | undefined): value is string =>
  value !== undefined && LOCALE_KEY.test(value);

export const localeFile = (language: string): string =>
  `locales/${language}.json`;

/** A missing locale may be created. Preserve an existing unreadable file for repair. */
export function readLocaleObject(
  text: string | undefined,
): Record<string, unknown> | undefined {
  if (text === undefined) return {};
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

/** The languages a package has texts in, from its `locales/*.json`. */
export const packageLanguages = (
  files: Readonly<Record<string, string>>,
): string[] =>
  Object.keys(files)
    .flatMap((path) => /^locales\/([^/]+)\.json$/.exec(path)?.[1] ?? [])
    .sort();

export function localeMessages(
  text: string | undefined,
): Record<string, string> {
  return flattenMessages(readLocaleObject(text) ?? {});
}

export type PackageText = (value: string | undefined) => string;

/**
 * Reads a key the code built itself, such as `option.<field>.<value>`, from `locales/<language>.json` then
 * `locales/en-US.json`. Unlike `packageText`, any key is looked up, so a value in another script still finds its label.
 */
export type PackageMessage = (key: string) => string | undefined;

export function packageMessage(
  files: Readonly<Record<string, string>>,
  language: string,
): PackageMessage {
  const tables = [...new Set([language, 'en-US'])].map((candidate) =>
    localeMessages(files[localeFile(candidate)]),
  );
  return (key) => {
    for (const table of tables) {
      const text = table[key];
      if (typeof text === 'string') return text;
    }
    return undefined;
  };
}

export function packageText(
  files: Readonly<Record<string, string>>,
  language: string,
): PackageText {
  const message = packageMessage(files, language);
  return (value) => {
    if (!value) return '';
    if (!isLocaleKey(value)) return value;
    return message(value) ?? value;
  };
}
