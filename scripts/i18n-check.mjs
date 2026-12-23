import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

import { keptEnglish } from './i18n-kept-english.mjs';
import { Expression, readLocaleTables } from './i18n-locale-tables.mjs';

const scriptPath = fileURLToPath(import.meta.url);
const defaultRepoRoot = path.resolve(path.dirname(scriptPath), '..');
const SOURCE_LOCALE = 'en-US';

export const SUPPORTED_LOCALES = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'es-ES',
  'pt-BR',
  'fr-FR',
  'de-DE',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
];

/** Example plugins demonstrate features and are not translated into Korean and Russian. */
export const EXAMPLE_LOCALES = SUPPORTED_LOCALES.filter(
  (locale) => locale !== 'ko-KR' && locale !== 'ru-RU',
);

const help = `Check locale resources, lazy loader manifests and plugin names.

Usage: pnpm i18n:check [options]

Options:
  --source <locale>   Locale to compare against (default: ${SOURCE_LOCALE})
  --strict            Exit non-zero when a problem is found
  -h, --help          Show this help

Plugins, libraries, the client framework and the plugin scaffold must provide
all twelve supported languages, and so must the name and description a plugin
declares in its package.json. Example plugins provide ten, without Korean and
Russian, and application templates keep their own language lists. Imported and
spread resources are evaluated, including interpolation, markup and plurals.
Objects keyed by locale inside other source files follow the same rules.

Where twelve languages are required, English copied into another language is a
problem too. Text that stays in English on purpose is listed with its reason in
scripts/i18n-kept-english.mjs.`;

export function parseI18nCheckArgs(args) {
  const options = { help: false, source: SOURCE_LOCALE, strict: false };
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument === '--strict') options.strict = true;
    else if (argument === '--source') {
      const value = args[++index];
      if (!value || value.startsWith('-'))
        throw new Error('--source requires a value.');
      options.source = value;
    } else throw new Error(`Unknown option: ${argument}`);
  }
  return options;
}

export function flattenValues(source, prefix = '', result = {}) {
  for (const [key, value] of Object.entries(source)) {
    const name = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object') flattenValues(value, name, result);
    else result[name] = value;
  }
  return result;
}

export function flattenKeys(source, prefix = '') {
  return Object.keys(flattenValues(source, prefix));
}

const localeFile = /^[a-z]{2}-[A-Z]{2}\.ts$/u;

/**
 * Every directory with locale files, whatever it is called, and every other source file. The source language does not
 * have to be there: a directory without it is reported rather than passed over.
 */
async function collectSources(
  directory,
  found = { directories: [], files: [] },
) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  );
  const names = entries
    .filter((entry) => entry.isFile())
    .map(({ name }) => name);
  const isCatalogue =
    names.some((name) => localeFile.test(name)) ||
    (path.basename(directory) === 'locales' && names.includes('index.ts'));
  if (isCatalogue) found.directories.push(directory);
  for (const name of names)
    if (
      /\.(?:[cm]?[jt]s|[jt]sx)$/u.test(name) &&
      !/\.(?:test|spec|d)\./u.test(name) &&
      // Locale files and their manifest are checked as a directory.
      !(isCatalogue && (localeFile.test(name) || name === 'index.ts'))
    )
      found.files.push(path.join(directory, name));
  for (const entry of entries) {
    if (
      !entry.isDirectory() ||
      entry.name.startsWith('.') ||
      ['node_modules', 'dist', 'tests', 'skills'].includes(entry.name)
    )
      continue;
    await collectSources(path.join(directory, entry.name), found);
  }
  return found;
}

async function exists(file) {
  return access(file).then(
    () => true,
    () => false,
  );
}

async function resource(file) {
  return (await tsImport(pathToFileURL(file).href, import.meta.url)).default;
}

const pluralPattern = /_(zero|one|two|few|many|other)$/u;
const placeholders = (value) =>
  [...value.matchAll(/\{\{(.*?)\}\}/gu)].map((match) => match[1]).sort();
// Word order differs between languages, so tags and code may move within the sentence. What has to match is which ones
// there are, attributes included, and that tags still open and close properly. Text between tags is ignored.
const tags = (value) => value.match(/<\/?[A-Za-z][^>]*>/gu) ?? [];
const code = (value) => value.match(/`[^`]*`/gu) ?? [];
const markup = (value) => [...tags(value), ...code(value)].sort();
const isWellNested = (value) => {
  const open = [];
  for (const tag of tags(value)) {
    const name = /[A-Za-z][^\s/>]*/u.exec(tag)[0];
    if (tag.startsWith('</')) {
      if (open.pop() !== name) return false;
    } else if (!tag.endsWith('/>')) open.push(name);
  }
  return open.length === 0;
};
const multilineMarkers = (value) =>
  value.includes('\n')
    ? value
        .split('\n')
        .map((line) => /^(\s*(?:#{1,6} |[-*+] |\d+\. ))/u.exec(line)?.[1] ?? '')
    : [];
const syntaxTokens = (value) =>
  (
    value.match(
      /#[\p{L}\p{N}_-]+|@stage\d+|\[(?:high|medium|low|urgent)\]/gu,
    ) ?? []
  ).map((token) => (token.startsWith('#') ? '#label' : token));

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);

/** Whether the "one" form is also used for numbers such as 21, so that it has to show the number. */
const oneCoversMore = (locale) =>
  new Intl.PluralRules(locale).select(21) === 'one';

/**
 * Whether a translation carries the variables of the source. English may leave the number out of its singular ("Every
 * day"), so a plural form may take its variables from the English `_other` instead, and must when it covers more
 * numbers than one. Elsewhere a language may name the same variable once more or once less than English does.
 */
function sameInterpolation(key, value, sourceValue, otherValue, locale) {
  const actual = placeholders(value);
  if (otherValue !== undefined) {
    if (same(actual, placeholders(otherValue))) return true;
    if (key.endsWith('_one') && oneCoversMore(locale)) return false;
    return same(actual, placeholders(sourceValue));
  }
  return same([...new Set(actual)], [...new Set(placeholders(sourceValue))]);
}

export function compareResources(source, translated, locale) {
  const expected = flattenValues(source);
  const actual = flattenValues(translated);
  const missing = Object.keys(expected).filter((key) => !(key in actual));
  const extra = [];
  const invalid = [];
  const pluralBases = new Set(
    Object.keys(expected)
      .filter((key) => key.endsWith('_other'))
      .map((key) => key.slice(0, -6)),
  );
  for (const [key, value] of Object.entries(actual)) {
    const base = key.replace(pluralPattern, '');
    const sourceValue =
      expected[key] ??
      (pluralPattern.test(key) && pluralBases.has(base)
        ? expected[`${base}_other`]
        : undefined);
    if (sourceValue === undefined) {
      extra.push(key);
      continue;
    }
    if (
      typeof value !== 'string' ||
      (!value.trim() && String(sourceValue).trim())
    ) {
      invalid.push(`${key}: expected a non-empty string`);
      continue;
    }
    if (
      !sameInterpolation(
        key,
        value,
        String(sourceValue),
        pluralPattern.test(key) && pluralBases.has(base)
          ? String(expected[`${base}_other`])
          : undefined,
        locale,
      )
    )
      invalid.push(`${key}: interpolation differs`);
    if (
      !same(markup(String(sourceValue)), markup(value)) ||
      (isWellNested(String(sourceValue)) && !isWellNested(value))
    )
      invalid.push(`${key}: markup differs`);
    // Soft wrapping belongs to the renderer. A new explicit line can hide text joined from another message.
    if (!String(sourceValue).includes('\n') && value.includes('\n'))
      invalid.push(`${key}: unexpected line break`);
    if (
      multilineMarkers(String(sourceValue)).some(Boolean) &&
      !same(multilineMarkers(String(sourceValue)), multilineMarkers(value))
    )
      invalid.push(`${key}: multiline formatting differs`);
    if (
      /\[(?:high|medium|low|urgent)\]|@stage\d+/u.test(String(sourceValue)) &&
      !same(syntaxTokens(String(sourceValue)), syntaxTokens(value))
    )
      invalid.push(`${key}: syntax tokens differ`);
  }
  for (const base of pluralBases) {
    // French and Brazilian Portuguese classify zero as "one". A singular without the number, such as "searched once",
    // needs an explicit zero form so zero cannot be rendered as one occurrence.
    if (
      new Intl.PluralRules(locale).select(0) === 'one' &&
      !String(actual[`${base}_one`] ?? '').includes('{{count}}') &&
      String(expected[`${base}_other`]).includes('{{count}}') &&
      !(`${base}_zero` in actual)
    )
      missing.push(`${base}_zero`);
    for (const category of new Intl.PluralRules(locale).resolvedOptions()
      .pluralCategories) {
      const key = `${base}_${category}`;
      if (!(key in actual) && !missing.includes(key)) missing.push(key);
    }
  }
  return { missing, extra, invalid };
}

/** What is left of a message to compare: its words, without variables, code, tags, numbers and punctuation. */
const words = (value) =>
  value
    .replace(/\{\{.*?\}\}|`[^`]*`|<\/?[A-Za-z][^>]*>/gu, ' ')
    .match(/\p{L}[\p{L}\p{M}\p{N}]*/gu) ?? [];
const comparable = (value) => words(value).join(' ').toLowerCase();

/** The script each of these languages is written in. The others share the Latin alphabet with English. */
const SCRIPTS = {
  'zh-CN': /\p{Script=Han}/u,
  'zh-TW': /\p{Script=Han}/u,
  'ja-JP': /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  'ko-KR': /\p{Script=Hangul}/u,
  'ru-RU': /\p{Script=Cyrillic}/u,
};

// Three English words in a row are a phrase nobody translated. Names, paths and identifiers do not count: only
// lowercase words separated by spaces and commas make up a phrase.
const PHRASE =
  /(?<![\p{L}\p{N}_./@-])\p{Ll}+(?:,? \p{Ll}+){2,}(?![\p{L}\p{N}_/@-]|\.\p{L})/gu;

/**
 * The English phrases left inside a longer translation, three words at a time ("typecheck, test and"), with where each
 * one starts and ends in it.
 */
function copiedPhrases(sourceValue, value) {
  // Blanked to the same length, so that positions stay those of the message.
  const prose = (text) =>
    text.replace(/\{\{.*?\}\}|`[^`]*`/gu, (code) => '|'.repeat(code.length));
  const source = ` ${comparable(prose(sourceValue))} `;
  return [...prose(value).matchAll(PHRASE)]
    .flatMap(({ 0: phrase, index }) => {
      const parts = [...phrase.matchAll(/[^ ,]+/gu)];
      return parts.slice(0, -2).map((first, at) => {
        const last = parts[at + 2];
        const end = last.index + last[0].length;
        return {
          text: phrase.slice(first.index, end),
          start: index + first.index,
          end: index + end,
        };
      });
    })
    .filter(({ text }) => source.includes(` ${comparable(text)} `));
}

/** Looks up the exception list and remembers which entries were needed, so that the others can be removed. */
export function createExceptions(groups = keptEnglish) {
  const entries = groups.flatMap(({ reason, locales, keys, texts }) => {
    if (!reason?.trim())
      throw new Error('Every group of kept English needs a reason.');
    return texts.map((text) => ({
      text,
      locales,
      keys,
      comparable: comparable(text),
      used: false,
    }));
  });
  const allowed = (key, locale, matches) => {
    const matching = entries.filter(
      (entry) =>
        (!entry.locales || entry.locales.includes(locale)) &&
        (!entry.keys || entry.keys.includes(key)) &&
        matches(entry),
    );
    for (const entry of matching) entry.used = true;
    return matching.length > 0;
  };
  return {
    /** A whole message has to equal an entry. */
    allows(text, locale, key) {
      const value = comparable(text);
      return allowed(key, locale, (entry) => entry.comparable === value);
    },
    /** A phrase inside a message has to stand within a complete entry there: a few words of one are not enough. */
    allowsPhrase({ start, end }, message, locale, key) {
      return allowed(key, locale, ({ text }) => {
        for (
          let at = message.indexOf(text);
          at !== -1;
          at = message.indexOf(text, at + 1)
        )
          if (at <= start && end <= at + text.length) return true;
        return false;
      });
    },
    unused: () =>
      entries
        .filter((entry) => !entry.used)
        .map(
          ({ text, locales }) =>
            text + (locales ? ` (${locales.join(', ')})` : ''),
        ),
  };
}

/** Reports the messages that are still English, wholly or in part. */
export function findCopiedEnglish(source, translated, locale, exceptions) {
  if (locale.startsWith('en-')) return [];
  const expected = flattenValues(source);
  const copied = [];
  for (const [key, value] of Object.entries(flattenValues(translated))) {
    const sourceValue =
      expected[key] ?? expected[key.replace(pluralPattern, '_other')];
    if (typeof value !== 'string' || typeof sourceValue !== 'string') continue;
    const text = comparable(value);
    // A single letter, such as the "v" of a version number, is not a word to translate.
    if (text.length < 2) continue;
    const isEnglish =
      text === comparable(sourceValue) ||
      (SCRIPTS[locale] && !SCRIPTS[locale].test(value));
    if (isEnglish) {
      if (!exceptions.allows(value, locale, key))
        copied.push(`${key}: English text ${JSON.stringify(value)}`);
      continue;
    }
    const phrase = copiedPhrases(sourceValue, value).find(
      (item) => !exceptions.allowsPhrase(item, value, locale, key),
    );
    if (phrase)
      copied.push(`${key}: English words ${JSON.stringify(phrase.text)}`);
  }
  return copied;
}

/** The languages a locale directory has to provide besides the ones it already has. */
function requiredLocales(relative) {
  if (/^packages\/(plugins|libs|app|tools)\//u.test(relative))
    return SUPPORTED_LOCALES;
  if (relative.startsWith('packages/examples/')) return EXAMPLE_LOCALES;
  return [];
}

/** Checks the name and description the Plugins page shows, which `package.json` holds in one string per language. */
async function checkPluginNames(repoRoot, source, exceptions) {
  const root = path.join(repoRoot, 'packages/plugins');
  const reports = [];
  for (const entry of await readdir(root, { withFileTypes: true }).catch(
    () => [],
  )) {
    const manifest = path.join(root, entry.name, 'package.json');
    if (!entry.isDirectory() || !(await exists(manifest))) continue;
    const { nocobase } = JSON.parse(await readFile(manifest, 'utf8'));
    for (const locale of SUPPORTED_LOCALES) {
      const report = emptyReport(path.relative(repoRoot, manifest), locale);
      for (const field of ['title', 'description']) {
        const key = `nocobase.${field}`;
        const value = nocobase?.[field]?.[locale];
        if (typeof value !== 'string' || !value.trim()) {
          report.missing.push(key);
          continue;
        }
        const english = nocobase[field][source];
        report.invalid.push(
          ...findCopiedEnglish(
            { [key]: english },
            { [key]: value },
            locale,
            exceptions,
          ),
        );
      }
      if (hasProblems(report)) reports.push(report);
    }
  }
  return reports;
}

const emptyReport = (directory, locale) => ({
  directory,
  locale,
  missing: [],
  extra: [],
  invalid: [],
});
const hasProblems = ({ missing, extra, invalid }) =>
  missing.length + extra.length + invalid.length > 0;

/** The same resource with the variables of each expression in place of its text, for `compareResources`. */
const withVariables = (resource) =>
  Object.fromEntries(
    Object.entries(resource).map(([key, value]) => [
      key,
      value instanceof Expression
        ? ['expression', ...value.variables].map((name) => `{{${name}}}`).join()
        : typeof value === 'object'
          ? withVariables(value)
          : value,
    ]),
  );

/** Splits a resource into its plain messages and its expressions. */
function splitExpressions(resource, prefix = '') {
  const result = { messages: {}, expressions: {} };
  for (const [key, value] of Object.entries(resource)) {
    const name = prefix + key;
    if (value instanceof Expression) result.expressions[name] = value.texts;
    else if (typeof value === 'object') {
      const nested = splitExpressions(value, `${name}.`);
      Object.assign(result.messages, nested.messages);
      Object.assign(result.expressions, nested.expressions);
    } else result.messages[name] = value;
  }
  return result;
}

/** `findCopiedEnglish` for a locale table. Any English text of an expression counts, as languages order them freely. */
function findCopiedInTable(source, translated, locale, exceptions) {
  const english = splitExpressions(source);
  const copy = splitExpressions(translated);
  return [
    ...findCopiedEnglish(english.messages, copy.messages, locale, exceptions),
    ...Object.entries(copy.expressions).flatMap(([key, texts]) => {
      const sources = english.expressions[key] ?? [];
      return texts.flatMap((text) =>
        findCopiedEnglish(
          {
            [key]:
              sources.find((item) => comparable(item) === comparable(text)) ??
              sources.join(' | '),
          },
          { [key]: text },
          locale,
          exceptions,
        ),
      );
    }),
  ];
}

/** Checks the objects keyed by locale that a source file holds. */
function checkLocaleTables(file, relative, source, exceptions) {
  const required = requiredLocales(relative);
  const tables = readLocaleTables(file, SUPPORTED_LOCALES);
  const reports = [];
  for (const { line, resources } of tables) {
    const name = `${relative}:${line}`;
    const sourceResource = resources[source];
    for (const locale of new Set([
      source,
      ...required,
      ...Object.keys(resources),
    ])) {
      const report = emptyReport(name, locale);
      if (!resources[locale])
        report.invalid.push(
          locale === source
            ? 'source language is missing'
            : 'locale is missing',
        );
      else if (sourceResource) {
        Object.assign(
          report,
          compareResources(
            withVariables(sourceResource),
            withVariables(resources[locale]),
            locale,
          ),
        );
        if (required === SUPPORTED_LOCALES)
          report.invalid.push(
            ...findCopiedInTable(
              sourceResource,
              resources[locale],
              locale,
              exceptions,
            ),
          );
      }
      if (hasProblems(report)) reports.push(report);
    }
  }
  return { tables: tables.length, reports };
}

export async function i18nCheck({
  repoRoot = defaultRepoRoot,
  source = SOURCE_LOCALE,
  strict = false,
  kept = keptEnglish,
} = {}) {
  const exceptions = createExceptions(kept);
  const reports = await checkPluginNames(repoRoot, source, exceptions);
  const { directories, files: sourceFiles } = await collectSources(
    path.join(repoRoot, 'packages'),
  );
  let tables = 0;
  for (const file of sourceFiles) {
    const result = checkLocaleTables(
      file,
      path.relative(repoRoot, file).split(path.sep).join('/'),
      source,
      exceptions,
    );
    tables += result.tables;
    reports.push(...result.reports);
  }
  let checked = 0;
  for (const directory of directories) {
    const files = await readdir(directory);
    checked++;
    const relative = path
      .relative(repoRoot, directory)
      .split(path.sep)
      .join('/');
    const required = requiredLocales(relative);
    const languages = [
      ...new Set([
        source,
        ...required,
        ...files
          .filter((file) => localeFile.test(file))
          .map((file) => file.slice(0, -3)),
      ]),
    ];
    const sourceResource = files.includes(`${source}.ts`)
      ? await resource(path.join(directory, `${source}.ts`))
      : undefined;
    const manifestPath = path.join(directory, 'index.ts');
    // Shared catalogues need no manifest; the client/server catalogues that compose them do.
    const needsManifest = /\/(client|server)\/locales$/u.test(relative);
    const hasManifest = await exists(manifestPath);
    const manifest = hasManifest ? await resource(manifestPath) : undefined;
    for (const locale of languages) {
      const report = emptyReport(relative, locale);
      if (!files.includes(`${locale}.ts`)) {
        report.missing = flattenKeys(sourceResource ?? {});
        report.invalid.push(
          locale === source
            ? 'source locale file is missing'
            : 'locale file is missing',
        );
      } else if (sourceResource) {
        const translation = await resource(
          path.join(directory, `${locale}.ts`),
        );
        Object.assign(
          report,
          compareResources(sourceResource, translation, locale),
        );
        if (required === SUPPORTED_LOCALES)
          report.invalid.push(
            ...findCopiedEnglish(
              sourceResource,
              translation,
              locale,
              exceptions,
            ),
          );
        if (hasManifest) {
          if (typeof manifest[locale] !== 'function')
            report.invalid.push('lazy loader is missing');
          else {
            const module = await manifest[locale]();
            if (!same(module.default ?? module, translation))
              report.invalid.push('loader returns a different resource');
          }
        }
      }
      if (needsManifest && !hasManifest)
        report.invalid.push('locale manifest is missing');
      if (hasProblems(report)) reports.push(report);
    }
  }
  return { reports, strict, checked, tables, unused: exceptions.unused() };
}

async function main() {
  try {
    const options = parseI18nCheckArgs(process.argv.slice(2));
    if (options.help) {
      console.log(help);
      return;
    }
    const { reports, checked, tables, unused } = await i18nCheck(options);
    for (const report of reports) {
      console.log(`\n${report.directory} — ${report.locale}`);
      for (const key of report.missing) console.log(`  missing: ${key}`);
      for (const key of report.extra) console.log(`  unknown: ${key}`);
      for (const problem of report.invalid)
        console.log(`  invalid: ${problem}`);
    }
    if (unused.length) {
      console.log('\nscripts/i18n-kept-english.mjs');
      for (const text of unused) console.log(`  no longer needed: ${text}`);
    }
    console.log(
      `\nChecked ${checked} locale directories and ${tables} locale tables: ${reports.length} incomplete locale(s).`,
    );
    if (options.strict && (reports.length || unused.length))
      process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

if (process.argv[1] === scriptPath) await main();
