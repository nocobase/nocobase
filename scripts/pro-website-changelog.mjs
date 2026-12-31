// Renders a Pro release's changelog entry for the website: the Markdown files nocobase/website-v3 reads from
// `homepage/content/changelog/` to list the commercial plugins' changes on www.nocobase.com's changelog page, in the
// same cards as the NocoBase 3 releases (scripts/website-changelog.mjs). The files are named after Pro's own batch,
// `pro-<channel>-<version>.md` in English and `pro-<channel>-<version>.zh-CN.md` / `.ja-JP.md` beside it, so no two
// releases share a file and publishing either side again never touches the other's. The website merges them when it is
// built.
//
// Each change's text starts with the edition it needs, `{{edition:enterprise}}` when Pro's
// `scripts/changelog-scopes.json` gives its module `"edition": "enterprise"` and `{{edition:professional}}` otherwise,
// which the website shows as a badge. The file is read out of the tagged commit too, so a tag from before it named
// editions has only Professional+ changes.
//
// `batch` is the batch the changes are listed under. A Pro release published together with the open-source packages
// carries an `OSS-Release: <aggregate tag>` trailer in its commit (pro-candidate in v3-release.yml): its batch is that
// release's, which may differ from Pro's own on a day only one side released, and `url` is that release's public GitHub
// Release. A Pro release of its own has its own batch and no `url`, because nocobase/nocobase3-pro is private.
//
// The notes are the release's sections of Pro's root changelogs, read out of the tagged commit like the open-source ones
// and without pull request links or authors. Links that lead nowhere for a reader outside the private repository,
// relative ones and those into it, are reduced to their text, and notes that still name the repository are refused. A
// release with no user-facing changes has no files.
//
// An entry the website already has is left alone, so sending a release again changes nothing, and wording corrected on
// the website is never replaced by the tagged one. To write an entry afresh, delete its files there first.
// `publishedAt` is `--published-at`, for a backfill, or now.
//
// v3-pro-website-changelog.yml runs it after a Pro release and commits the files to website-v3's main branch.
//
// Usage:
//   node scripts/pro-website-changelog.mjs <pro-tag> [--root <dir>] [--out-dir <dir>]
//     [--published-at YYYY-MM-DDTHH:MM:SSZ]
//
// `--root` (default `.`) is the nocobase3-pro checkout the tag is read from. Without `--out-dir` it prints the English
// file; with it, it writes the files and prints their paths, one per line, or nothing when it wrote none. Exits 0 when
// there is no entry or the website has it; non-zero only on bad usage, a tag that cannot be read, or notes that must not
// be published.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { parseTag, releaseUrl } from './changelog.mjs';
import {
  collectNotes,
  describeRelease,
  entryFileNames,
  NOTE_LOCALES,
  readChangelogs,
  REPO,
} from './website-changelog.mjs';
import {
  now,
  readEntry,
  serializeEntry,
  writeEntries,
} from './website-entry.mjs';

/** The front matter fields of a Pro release entry, in the order they are written; `url` is left out when unknown. */
const FIELDS = [
  'type',
  'source',
  'channel',
  'version',
  'batch',
  'title',
  'date',
  'publishedAt',
  'url',
];

/** Pro's module names and editions, in its repository. */
const SCOPES_FILE = 'scripts/changelog-scopes.json';

const PRO_REPO = 'nocobase3-pro';
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/u;

/**
 * Reduces the links only Pro's own repository can resolve to their text.
 * @param {string} markdown
 * @returns {string}
 */
export function unlinkPrivate(markdown) {
  return markdown.replace(
    /(?<!!)\[([^\]]*)\]\(([^)\s]*)[^)]*\)/gu,
    (link, text, href) =>
      /^https?:\/\//u.test(href) && !href.includes(PRO_REPO) ? link : text,
  );
}

/**
 * Starts each change's text with its edition marker.
 * @param {string} markdown the notes in one language, as changelog.mjs renders them
 * @param {string} locale
 * @param {Record<string, Record<string, string>>} scopes Pro's scopes file
 * @returns {string}
 */
export function markEditions(markdown, locale, scopes) {
  const language = Object.keys(NOTE_LOCALES).find(
    (key) => NOTE_LOCALES[key] === locale,
  );
  const names = (enterprise) =>
    Object.values(scopes)
      .filter(({ edition }) => (edition === 'enterprise') === enterprise)
      .map((scope) => scope[language]);
  // A name that a scope without the edition uses too says nothing about the change.
  const enterprise = new Set(names(true)).difference(new Set(names(false)));
  let marker = '';
  return markdown
    .split('\n')
    .map((line) => {
      const [, name, text] = /^- \*\*\[(.+?)\]\*\*(.*)$/u.exec(line) ?? [];
      if (name) {
        marker = `{{edition:${enterprise.has(name) ? 'enterprise' : 'professional'}}}`;
        return text.trim() ? `- **[${name}]** ${marker}${text}` : line;
      }
      return line.replace(/^( {2}- )(?=\S)/u, `$1${marker} `);
    })
    .join('\n');
}

/**
 * The website's entry for a Pro release, or undefined when it has no English notes.
 * @param {{ tag: string, ossTag?: string, changelogs: Parameters<typeof collectNotes>[0],
 *   scopes?: Parameters<typeof markEditions>[2], publishedAt: string }} release
 *   `ossTag` is the open-source release it was published with, if any
 */
export function buildProEntry({
  tag,
  ossTag,
  changelogs,
  scopes = {},
  publishedAt,
}) {
  if (!TIMESTAMP.test(publishedAt))
    throw new Error(`Not a YYYY-MM-DDTHH:MM:SSZ time: ${publishedAt}`);
  const { channel, version } = describeRelease(tag);
  if (ossTag && parseTag(ossTag)?.channel !== channel)
    throw new Error(`${tag} names "${ossTag}", not a ${channel} release.`);
  const notes = Object.fromEntries(
    Object.entries(collectNotes(changelogs, tag)).map(([locale, text]) => [
      locale,
      markEditions(unlinkPrivate(text), locale, scopes),
    ]),
  );
  if (!notes.en) return undefined;
  for (const [locale, text] of Object.entries(notes)) {
    if (text.includes(PRO_REPO))
      throw new Error(
        `The ${locale} notes of ${tag} name the private repository ${PRO_REPO}; they are not published.`,
      );
  }
  const { version: batch, date, title } = describeRelease(ossTag || tag);
  return {
    id: `pro-${channel}-${version}`,
    type: 'release',
    source: 'pro',
    channel,
    version,
    batch,
    title,
    date,
    publishedAt,
    ...(ossTag ? { url: releaseUrl(REPO, ossTag) } : {}),
    notes,
  };
}

/**
 * The entry's files by name, one per locale that has notes, English first.
 * @param {NonNullable<ReturnType<typeof buildProEntry>>} entry
 * @returns {Record<string, string>}
 */
export function renderEntryFiles(entry) {
  const fields = FIELDS.filter((field) => entry[field] !== undefined);
  return Object.fromEntries(
    Object.entries(entryFileNames(entry.id))
      .filter(([locale]) => entry.notes[locale])
      .map(([locale, name]) => [name, serializeEntry(entry, locale, fields)]),
  );
}

/**
 * The open-source release tag a Pro release was published with, or undefined for a Pro release of its own.
 * @param {string} tag
 * @param {string} cwd
 */
export function readOssTag(tag, cwd) {
  const value = execFileSync(
    'git',
    [
      'log',
      '-1',
      '--format=%(trailers:key=OSS-Release,valueonly)',
      `refs/tags/${tag}^{commit}`,
    ],
    { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
  return value || undefined;
}

/**
 * Pro's scopes at the tagged commit, empty for a tag from before the file existed.
 * @param {string} tag
 * @param {string} cwd
 * @returns {Parameters<typeof markEditions>[2]}
 */
export function readScopes(tag, cwd) {
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const commit = `refs/tags/${tag}^{commit}`;
  return git('ls-tree', '--name-only', commit, SCOPES_FILE)
    ? JSON.parse(git('show', `${commit}:${SCOPES_FILE}`))
    : {};
}

function main(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      root: { type: 'string', default: '.' },
      'out-dir': { type: 'string' },
      'published-at': { type: 'string' },
    },
  });
  const [tag] = positionals;
  if (!tag || positionals.length > 1)
    throw new Error(
      'Usage: pro-website-changelog.mjs <pro-tag> [--root <dir>] [--out-dir <dir>] [--published-at YYYY-MM-DDTHH:MM:SSZ]',
    );
  const { channel, version } = describeRelease(tag);
  const names = entryFileNames(`pro-${channel}-${version}`);
  const root = path.resolve(values.root);
  const outDir = values['out-dir'];
  if (readEntry(outDir, names.en) !== undefined) {
    console.error(
      `The website already has the entry for ${tag}; it is left alone.`,
    );
    return;
  }
  const entry = buildProEntry({
    tag,
    changelogs: readChangelogs(tag, root),
    ossTag: readOssTag(tag, root),
    scopes: readScopes(tag, root),
    publishedAt: values['published-at'] ?? now(),
  });
  if (!entry) {
    console.error(
      `${tag} has no user-facing changes; there is no website entry for it.`,
    );
    return;
  }
  writeEntries(
    outDir,
    names,
    renderEntryFiles(entry),
    'its language has no section.',
  );
}

if (path.basename(process.argv[1] ?? '') === 'pro-website-changelog.mjs') {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
