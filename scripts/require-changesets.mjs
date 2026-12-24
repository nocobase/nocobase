// Fail when published files change without a changeset. Authors choose the bump or explicitly opt out with release:skip.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const { BASE_SHA, HEAD_SHA, SKIP_LABEL } = process.env;

if (!BASE_SHA || !HEAD_SHA) {
  console.log('Missing BASE_SHA or HEAD_SHA. Skipping the check.');
  process.exit(0);
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' });
}

// Compare from the merge base so later changes on the target branch do not appear as deletions here.
// Fall back to the base SHA for shallow clones or missing history, preferring extra checks to missed releases.
function diffBase(base, head) {
  try {
    return git('merge-base', base, head).trim() || base;
  } catch {
    return base;
  }
}

// Ignore only paths known to stay out of the published package.
// AGENTS.md, CLAUDE.md and skills/ ship with the package and sync to installed applications.
const DOCS_AND_TESTS = [
  // Include localized README variants and case differences.
  /^README(\.[\w-]+)?\.mdx?$/i,
  /^CHANGELOG\.md$/i,
  /^docs\//,

  // Tests can live at the package root or under nested source directories.
  /^tests?\//,
  /(^|\/)tests?\//,
  /^e2e\//,
  /^skill-evals\//,
  /\.(test|spec)\.[jt]sx?$/,
];

// Development configuration excluded from published packages.
const DEV_CONFIG = [
  /^(eslint|oxlint)\.config\.[jt]s$/,
  /^\.prettierrc/,
  /^\.prettierignore$/,
  /^vitest\.config\.[jt]s$/,
  /^vite\.config\.[jt]s$/,
  /^playwright\.config\.[jt]s$/,
  // The root tsconfig affects published declarations, so ignore only non-build configurations.
  /^tsconfig\.(node|test|vitest|eslint)\.json$/,
];

function lintAndCompilerDevOnly(previous, current) {
  for (const manifest of [previous, current]) {
    for (const script of ['lint', 'lint:fix'])
      delete manifest.scripts?.[script];
    for (const dependency of [
      'eslint',
      'oxlint',
      'oxlint-tsgolint',
      'typescript6',
      'typescript7',
    ])
      delete manifest.devDependencies?.[dependency];
  }
  return JSON.stringify(previous) === JSON.stringify(current);
}

function isIgnoredInPackage(relative, pkg, file, base) {
  if (DOCS_AND_TESTS.some((re) => re.test(relative))) return true;

  // Templates ship source and development configuration. Ignore only documentation and tests.
  const filesField = Array.isArray(pkg.files) ? pkg.files : [];
  const shipsConfig = filesField.some((entry) =>
    /^(eslint\.config|oxlint\.config|vitest\.config|vite\.config|tsconfig)/.test(
      entry,
    ),
  );
  if (shipsConfig) return false;

  if (relative === 'package.json') {
    let previous;
    try {
      previous = JSON.parse(git('show', `${base}:${file}`));
    } catch {
      return false;
    }
    return lintAndCompilerDevOnly(previous, structuredClone(pkg));
  }

  return DEV_CONFIG.some((re) => re.test(relative));
}

// Match the two path segments under packages/ against each changed file.
function loadPackages() {
  const dir = path.join(root, 'packages');
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const category of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const categoryDir = path.join(dir, category.name);
    for (const entry of fs.readdirSync(categoryDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifest = path.join(categoryDir, entry.name, 'package.json');
      if (!fs.existsSync(manifest)) continue;
      const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      map.set(`${category.name}/${entry.name}`, pkg);
    }
  }
  return map;
}

const packages = loadPackages();
const base = diffBase(BASE_SHA, HEAD_SHA);
const changed = git(
  'diff',
  '--name-only',
  '--no-renames',
  '--diff-filter=ACDM',
  base,
  HEAD_SHA,
)
  .split('\n')
  .filter(Boolean);

// Remember the first changed file for each package to explain why a changeset is required.
const touched = new Map();
for (const file of changed) {
  const m = file.match(/^packages\/([^/]+\/[^/]+)\//);
  if (!m) continue;
  const pkg = packages.get(m[1]);
  if (!pkg || pkg.private) continue;
  const relative = file.slice(`packages/${m[1]}/`.length);
  if (isIgnoredInPackage(relative, pkg, file, base)) continue;
  if (!touched.has(pkg.name)) touched.set(pkg.name, relative);
}

// Collect packages covered by new changesets in this pull request.
const declared = new Set();
const changesetFiles = changed.filter((f) =>
  /^\.changeset\/(?!README\.md$)[^/]+\.md$/.test(f),
);
for (const file of changesetFiles) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) continue;
  const match = fs
    .readFileSync(full, 'utf8')
    .match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) continue;
  for (const line of match[1].split(/\r?\n/)) {
    const entry = line.match(/^\s*(?:"([^"]+)"|'([^']+)'|([^:]+?))\s*:/);
    if (entry) declared.add((entry[1] ?? entry[2] ?? entry[3]).trim());
  }
}

const uncovered = [...touched.keys()]
  .filter((name) => !declared.has(name))
  .sort();

const summaryPath = process.env.GITHUB_STEP_SUMMARY;
const write = (text) => {
  console.log(text);
  if (summaryPath) fs.appendFileSync(summaryPath, `${text}\n`);
};

if (SKIP_LABEL === 'true') {
  write('### Changeset check');
  write('');
  write(
    'The `release:skip` label marks this pull request for exclusion from the release.',
  );
  if (uncovered.length) {
    write('');
    write(`Skipped packages: ${uncovered.map((n) => `\`${n}\``).join(', ')}`);
  }
  process.exit(0);
}

write('### Changeset check');
write('');

if (!touched.size) {
  write('No published package files changed.');
  process.exit(0);
}

if (!uncovered.length) {
  write(
    `Changesets cover all changed packages: ${[...touched.keys()].map((n) => `\`${n}\``).join(', ')}`,
  );
  process.exit(0);
}

write('These packages have published changes without a changeset:');
write('');
for (const name of uncovered) {
  write(`- \`${name}\` (for example, \`${touched.get(name)}\`)`);
}
write('');
write('Run `pnpm changeset` and select the packages listed above.');
write('');
write(
  'If no release is needed, for example for a refactor or a revert of an unreleased change, add the `release:skip` label and explain why in the description.',
);

for (const name of uncovered) {
  console.log(`::error::${name} has published changes but no changeset`);
}

process.exit(1);
