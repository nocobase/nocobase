import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  compareResources,
  createExceptions,
  EXAMPLE_LOCALES,
  findCopiedEnglish,
  i18nCheck,
  SUPPORTED_LOCALES,
} from '../../scripts/i18n-check.mjs';

test('requires a missing language even when all existing files are complete', async () => {
  const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'locale-check-'));
  try {
    await writeFile(path.join(repoRoot, 'package.json'), '{"type":"module"}');
    const directory = path.join(
      repoRoot,
      'packages/plugins/demo/client/locales',
    );
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, 'en-US.ts'),
      'export default { label: "Language" };',
    );
    await writeFile(
      path.join(directory, 'zh-CN.ts'),
      'export default { label: "语言" };',
    );
    const { reports } = await i18nCheck({ repoRoot });
    assert.equal(
      reports.filter((report) =>
        report.invalid.includes('locale file is missing'),
      ).length,
      SUPPORTED_LOCALES.length - 2,
    );
    assert.ok(
      reports.every((report) =>
        report.invalid.includes('locale manifest is missing'),
      ),
    );
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test('evaluates composed resources and verifies what each manifest loader returns', async () => {
  const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'locale-check-'));
  try {
    await writeFile(path.join(repoRoot, 'package.json'), '{"type":"module"}');
    const directory = path.join(
      repoRoot,
      'packages/examples/demo/client/locales',
    );
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, 'shared.ts'),
      'export default { composed: "Shared value" };',
    );
    await writeFile(
      path.join(directory, 'en-US.ts'),
      'import shared from "./shared.js"; export default { ...shared, label: "Language" };',
    );
    for (const locale of EXAMPLE_LOCALES.slice(1)) {
      await writeFile(
        path.join(directory, `${locale}.ts`),
        'export default { label: "Translated" };',
      );
    }
    await writeFile(
      path.join(directory, 'index.ts'),
      `export default { ${EXAMPLE_LOCALES.map((locale) => `'${locale}': () => import('./en-US.js')`).join(',')} };`,
    );
    const { reports } = await i18nCheck({ repoRoot });
    assert.equal(reports.length, EXAMPLE_LOCALES.length - 1);
    assert.ok(reports.every((report) => report.missing.includes('composed')));
    assert.ok(
      reports.every((report) =>
        report.invalid.includes('loader returns a different resource'),
      ),
    );
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test('keeps application templates exempt from the language requirement', async () => {
  const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'locale-check-'));
  try {
    await writeFile(path.join(repoRoot, 'package.json'), '{"type":"module"}');
    const directory = path.join(
      repoRoot,
      'packages/templates/demo/client/locales',
    );
    await mkdir(directory, { recursive: true });
    await writeFile(
      path.join(directory, 'en-US.ts'),
      'export default { label: "Language" };',
    );
    await writeFile(
      path.join(directory, 'index.ts'),
      "export default { 'en-US': () => import('./en-US.js') };",
    );
    assert.deepEqual((await i18nCheck({ repoRoot })).reports, []);
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

test('checks repeated placeholders, markup, empty text and locale-specific plurals', () => {
  const source = {
    count_one: '{{count}} item',
    count_other: '{{count}} items',
    html: '<b>{{name}}</b> {{name}}',
    code: 'Use `pnpm install`',
  };
  const translated = {
    count_one: '{{count}} élément',
    count_other: '{{count}} éléments',
    html: '<i>{{name}}</i>',
    code: '',
  };
  const report = compareResources(source, translated, 'fr-FR');
  assert.deepEqual(report.missing, ['count_many']);
  assert.deepEqual(report.invalid, [
    'html: markup differs',
    'code: expected a non-empty string',
  ]);
  assert.deepEqual(
    compareResources(
      { count_other: '{{count}} items', count_one: '{{count}} item' },
      {
        count_other: '{{count}} éléments',
        count_one: '{{count}} élément',
        count_many: '{{count}} éléments',
      },
      'fr-FR',
    ),
    { missing: [], extra: [], invalid: [] },
  );
});

test('preserves structured Markdown and input syntax without introducing explicit lines', () => {
  const source = {
    sample: '# Sign-in\n- Form [high] #frontend\n  - Email @stage2',
  };
  const translated = {
    sample: '# Connexion\n- Formulaire [high] #frontend\n  - E-mail @stage2',
  };
  assert.deepEqual(compareResources(source, translated, 'fr-FR'), {
    missing: [],
    extra: [],
    invalid: [],
  });
  assert.ok(
    compareResources(
      source,
      {
        sample: '# Connexion\n- Formulaire [élevé] #frontend\n- E-mail @stage2',
      },
      'fr-FR',
    ).invalid.includes('sample: multiline formatting differs'),
  );
  assert.ok(
    compareResources(
      source,
      {
        sample:
          '# Connexion\n- Formulaire [élevé] #frontend\n  - E-mail @stage2',
      },
      'fr-FR',
    ).invalid.includes('sample: syntax tokens differ'),
  );
  assert.deepEqual(
    compareResources({ text: 'Prose' }, { text: 'Du\ntexte' }, 'fr-FR').invalid,
    ['text: unexpected line break'],
  );
});

test('rejects a second message joined to a single-line translation', () => {
  assert.deepEqual(
    compareResources(
      { empty: 'No issues yet.', refund: 'Refund requested.' },
      {
        empty: '課題はまだありません。\n[1953年] 別のメッセージ',
        refund: '返金を依頼しました。\n返金されました。',
      },
      'ja-JP',
    ).invalid,
    ['empty: unexpected line break', 'refund: unexpected line break'],
  );
  assert.deepEqual(
    compareResources(
      { help: 'First paragraph\nSecond paragraph' },
      { help: 'Premier paragraphe\nSecond paragraphe' },
      'fr-FR',
    ).invalid,
    [],
  );
});

test('requires zero overrides where a literal singular would describe zero occurrences as once', () => {
  const source = {
    search_one: 'searched once',
    search_other: 'searched {{count}} times',
  };
  assert.deepEqual(
    compareResources(
      source,
      {
        search_one: 'recherché une fois',
        search_other: 'recherché {{count}} fois',
      },
      'fr-FR',
    ).missing,
    ['search_zero', 'search_many'],
  );
  assert.deepEqual(
    compareResources(
      source,
      {
        search_one: 'recherché une fois',
        search_other: 'recherché {{count}} fois',
        search_many: 'recherché {{count}} fois',
        search_zero: 'recherché {{count}} fois',
      },
      'fr-FR',
    ).missing,
    [],
  );
});

test('takes the variables of a plural form from the English plural when the singular leaves the number out', () => {
  const source = { days_one: 'Every day', days_other: 'Every {{count}} days' };
  const russian = (one) =>
    compareResources(
      source,
      {
        days_one: one,
        days_few: 'Раз в {{count}} дня',
        days_many: 'Раз в {{count}} дней',
        days_other: 'Раз в {{count}} дня',
      },
      'ru-RU',
    );
  assert.deepEqual(russian('Раз в {{count}} день').invalid, []);
  // Russian uses this form for 21 and 31 as well, which would read as "every day".
  assert.deepEqual(russian('Каждый день').invalid, [
    'days_one: interpolation differs',
  ]);
  assert.deepEqual(
    compareResources(
      source,
      { days_one: 'Jeden Tag', days_other: 'Alle {{count}} Tage' },
      'de-DE',
    ).invalid,
    [],
  );
  assert.deepEqual(
    compareResources(
      source,
      {
        days_one: 'Tous les {{count}} jour',
        days_many: 'Tous les {{count}} jours',
        days_other: 'Tous les {{total}} jours',
      },
      'fr-FR',
    ),
    { missing: [], extra: [], invalid: ['days_other: interpolation differs'] },
  );
});

test('lets variables, code and tags follow the word order of the language', () => {
  const invalid = (source, translated) =>
    compareResources({ text: source }, { text: translated }, 'ja-JP').invalid;
  assert.deepEqual(
    invalid(
      '{{own}} is away, so {{name}} answers until {{own}} is back.',
      '{{own}} が戻るまで {{name}} が回答します。',
    ),
    [],
  );
  assert.deepEqual(
    invalid('Add `drive` to `config.yml`.', '`config.yml` に `drive` を追加。'),
    [],
  );
  assert.deepEqual(
    invalid('<b>Save</b> the <i>file</i>', '<i>ファイル</i>を<b>保存</b>'),
    [],
  );
  assert.deepEqual(
    invalid('<b>Save</b> the <i>file</i>', '<i>ファイルを<b>保存</i></b>'),
    ['text: markup differs'],
  );
  assert.deepEqual(invalid('Hello {{name}}', 'こんにちは'), [
    'text: interpolation differs',
  ]);
});

test('reports English copied into another language, wholly or in part', () => {
  const exceptions = createExceptions([
    {
      reason: 'Product names.',
      texts: ['Claude Code', 'lint, typecheck, test'],
    },
    { reason: 'The same word in French.', locales: ['fr-FR'], texts: ['Page'] },
  ]);
  const copied = (source, value, locale) =>
    findCopiedEnglish({ text: source }, { text: value }, locale, exceptions);

  const english = 'Delete this role?';
  assert.deepEqual(copied(english, english, 'fr-FR'), [
    'text: English text "Delete this role?"',
  ]);
  assert.equal(copied(english, 'delete this role', 'fr-FR').length, 1);
  assert.equal(copied('Save', 'Save now', 'ko-KR').length, 1);
  assert.deepEqual(copied(english, 'Supprimer ce rôle ?', 'fr-FR'), []);
  assert.deepEqual(copied(english, '역할을 삭제할까요?', 'ko-KR'), []);

  const command = 'Run lint, typecheck, test and build.';
  assert.deepEqual(
    copied(command, 'Запустите lint, typecheck, test and build.', 'ru-RU'),
    ['text: English words "typecheck, test and"'],
  );
  assert.deepEqual(
    copied(command, 'Запустите lint, typecheck, test и build.', 'ru-RU'),
    [],
  );

  // Exceptions ignore variables, case and punctuation, and hold only for their languages.
  assert.deepEqual(copied('Claude Code', 'Claude Code', 'ja-JP'), []);
  assert.deepEqual(copied('Page {{page}}', 'Page {{page}}', 'fr-FR'), []);
  assert.equal(copied('Page {{page}}', 'Page {{page}}', 'de-DE').length, 1);
  // Nothing in these can be translated.
  assert.deepEqual(
    copied('v{{n}} · {{name}}', 'v{{n}} · {{name}}', 'ja-JP'),
    [],
  );
  assert.deepEqual(copied('`pnpm dev`', '`pnpm dev`', 'ja-JP'), []);
});

test('allows a quoted title only complete, and only in the messages that quote it', () => {
  const exceptions = createExceptions([
    {
      reason: 'The title of a section, quoted.',
      keys: ['guide.add'],
      texts: ['Provide a type from the application'],
    },
  ]);
  const copied = (key, source, value) =>
    findCopiedEnglish({ [key]: source }, { [key]: value }, 'ja-JP', exceptions);
  const source = 'As “Provide a type from the application” says, register it.';
  const quoted =
    '「Provide a type from the application」の説明に従って登録します。';

  assert.deepEqual(copied('guide.add', source, quoted), []);
  // Another message, a shortened title, and the same words beside the complete title are not the quotation.
  assert.equal(copied('guide.other', source, quoted).length, 1);
  assert.deepEqual(
    copied('guide.add', source, '「from the application」に従って登録します。'),
    ['guide.add: English words "from the application"'],
  );
  assert.equal(
    copied('guide.add', source, `${quoted}from the application を参照。`)
      .length,
    1,
  );
  assert.deepEqual(
    copied(
      'commands.restore',
      'Restore the dependency from the application.',
      'from the application 依存関係を復元します。',
    ),
    ['commands.restore: English words "from the application"'],
  );
});

test('keeps the exception list explained and free of entries nothing uses', () => {
  assert.throws(
    () => createExceptions([{ reason: ' ', texts: ['Gmail'] }]),
    /needs a reason/u,
  );
  const exceptions = createExceptions([
    { reason: 'Product names.', texts: ['Gmail', 'Outlook'] },
  ]);
  assert.ok(exceptions.allows('Gmail', 'ja-JP'));
  assert.deepEqual(exceptions.unused(), ['Outlook']);
});

test('checks the name and description a plugin declares in its manifest', async () => {
  const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'locale-check-'));
  try {
    const directory = path.join(repoRoot, 'packages/plugins/demo');
    await mkdir(directory, { recursive: true });
    const title = Object.fromEntries(
      SUPPORTED_LOCALES.map((locale) => [locale, `Übersetzt ${locale}`]),
    );
    await writeFile(
      path.join(directory, 'package.json'),
      JSON.stringify({
        nocobase: {
          title: { ...title, 'en-US': 'Tasks', 'fr-FR': 'Tasks' },
          description: { ...title, 'pt-BR': undefined },
        },
      }),
    );
    const { reports } = await i18nCheck({ repoRoot });
    const byLocale = Object.fromEntries(
      reports.map((report) => [report.locale, report]),
    );
    assert.deepEqual(byLocale['pt-BR'].missing, ['nocobase.description']);
    assert.deepEqual(byLocale['fr-FR'].invalid, [
      'nocobase.title: English text "Tasks"',
    ]);
    assert.equal(byLocale['de-DE'], undefined);
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
});

/** Checks a repository made of the given files, by path. */
async function checkFiles(files, options) {
  const repoRoot = await mkdtemp(path.join(os.tmpdir(), 'locale-check-'));
  try {
    for (const [name, content] of Object.entries({
      'package.json': '{"type":"module"}',
      ...files,
    })) {
      await mkdir(path.dirname(path.join(repoRoot, name)), { recursive: true });
      await writeFile(path.join(repoRoot, name), content);
    }
    const { reports } = await i18nCheck({ repoRoot, ...options });
    return reports.flatMap(({ directory, locale, missing, extra, invalid }) =>
      [...missing.map((key) => `missing ${key}`), ...extra, ...invalid].map(
        (problem) => `${directory} ${locale}: ${problem}`,
      ),
    );
  } finally {
    await rm(repoRoot, { recursive: true, force: true });
  }
}

// One translated text per language, in its own script.
const TRANSLATED = {
  'zh-CN': '组织',
  'zh-TW': '組織',
  'ja-JP': '組織',
  'es-ES': 'Organización',
  'pt-BR': 'Organização',
  'fr-FR': 'Entreprise',
  'de-DE': 'Unternehmen',
  'vi-VN': 'Tổ chức',
  'id-ID': 'Organisasi',
  'ko-KR': '조직',
  'ru-RU': 'Организация',
};

test('reports a locale directory whose source language is missing', async () => {
  const translations = (directory) =>
    Object.fromEntries(
      Object.entries(TRANSLATED).map(([locale, title]) => [
        `${directory}/${locale}.ts`,
        `export default { title: ${JSON.stringify(title)} };`,
      ]),
    );
  const manifest = `export default { ${SUPPORTED_LOCALES.map((locale) => `'${locale}': () => import('./${locale}.js')`).join(', ')} };`;
  for (const directory of [
    'packages/plugins/demo/server/locales',
    'packages/tools/create-plugin/template/server/locales',
  ]) {
    const files = {
      ...translations(directory),
      [`${directory}/index.ts`]: manifest,
    };
    assert.deepEqual(await checkFiles(files), [
      `${directory} en-US: source locale file is missing`,
    ]);
    // Even without any language left, the manifest shows that there should be some.
    assert.equal(
      (await checkFiles({ [`${directory}/index.ts`]: manifest })).length,
      SUPPORTED_LOCALES.length,
    );
  }
});

test('checks objects keyed by locale inside a source file like locale files', async () => {
  const file = 'packages/plugins/demo/server/labels.ts';
  const table = (entries, declare = 'const labels =') =>
    `${declare} { ${Object.entries(entries)
      .map(([locale, value]) => `'${locale}': ${value}`)
      .join(', ')} };`;
  const titles = Object.fromEntries(
    Object.entries({ 'en-US': 'Organization', ...TRANSLATED }).map(
      ([locale, title]) => [locale, `{ title: ${JSON.stringify(title)} }`],
    ),
  );
  const without = (locale) => {
    const { [locale]: _, ...rest } = titles;
    return rest;
  };
  const check = (content, options) => checkFiles({ [file]: content }, options);

  assert.deepEqual(await check(table(titles)), []);
  assert.deepEqual(
    await check(table({ ...titles, 'ko-KR': '{ title: "Organization" }' })),
    [`${file}:1 ko-KR: title: English text "Organization"`],
  );
  assert.deepEqual(await check(table(without('ko-KR'))), [
    `${file}:1 ko-KR: locale is missing`,
  ]);
  assert.deepEqual(await check(table(without('en-US'))), [
    `${file}:1 en-US: source language is missing`,
  ]);
  assert.deepEqual(await check(table({ ...titles, 'fr-FR': '{}' })), [
    `${file}:1 fr-FR: missing title`,
  ]);
  // The exception list applies here as well.
  assert.deepEqual(
    await check(table({ ...titles, 'fr-FR': '{ title: "Organization" }' }), {
      kept: [
        { reason: 'French.', locales: ['fr-FR'], texts: ['Organization'] },
      ],
    }),
    [],
  );
  // Names are followed within the file and through relative imports; a library's calendar locales hold no text.
  assert.deepEqual(
    await checkFiles({
      'packages/plugins/demo/server/ko.ts':
        'const ko = { title: "Organization" }; export default ko;',
      [file]: `import ko from './ko.js'; const en = { title: 'Organization' };
${table({ ...titles, 'en-US': 'en', 'ko-KR': 'ko' })}`,
    }),
    [`${file}:2 ko-KR: title: English text "Organization"`],
  );
  assert.deepEqual(
    await check(
      `import { de } from 'calendar/locale'; ${table(
        Object.fromEntries(SUPPORTED_LOCALES.map((locale) => [locale, 'de'])),
      )}`,
    ),
    [],
  );
});

test('reads the texts of functions in a locale table', async () => {
  const file = 'packages/plugins/demo/server/summaries.ts';
  const check = (french) =>
    checkFiles({
      [file]: `const summaries = { ${SUPPORTED_LOCALES.map((locale) => {
        const text = locale === 'en-US' ? 'Move' : TRANSLATED[locale];
        const own =
          locale === 'fr-FR'
            ? french
            : `(name, mode) => \`${text} \${name}\${mode === 'end' ? '${locale === 'en-US' ? ' as manager' : text}' : ''}\``;
        return `'${locale}': { move: ${own} }`;
      }).join(', ')} };`,
    });
  // `mode === 'end'` compares a value and is no text.
  assert.deepEqual(
    await check(
      "(name, mode) => `Déplacer ${name}${mode === 'end' ? ' et nommer' : ''}`",
    ),
    [],
  );
  assert.deepEqual(
    await check(
      "(name, mode) => `Déplacer ${name}${mode === 'end' ? ' as manager' : ''}`",
    ),
    [`${file}:1 fr-FR: move: English text " as manager"`],
  );
  assert.deepEqual(await check("() => 'Déplacer'"), [
    `${file}:1 fr-FR: move: interpolation differs`,
  ]);
});

// CI runs the script tests rather than `pnpm check`, so this is what keeps an incomplete translation from being merged.
test('finds every language of this repository complete', async () => {
  const { reports, unused, checked, tables } = await i18nCheck();
  assert.ok(checked > 0);
  assert.ok(tables > 0);
  assert.deepEqual(reports, []);
  assert.deepEqual(unused, []);
  const { scripts } = JSON.parse(
    await readFile(new URL('../../package.json', import.meta.url), 'utf8'),
  );
  assert.match(scripts.check, /&& pnpm i18n:check --strict &&/u);
});
