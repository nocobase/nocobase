// Reject malformed changesets before release. require-changesets.mjs checks whether a changeset is required.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const changesetDir = path.join(root, '.changeset');
const VALID_BUMPS = new Set(['patch', 'minor', 'major']);

// Visit both levels of packages/<category>/<package> to discover package manifests.
function readWorkspacePackages() {
  const packagesDir = path.join(root, 'packages');
  const names = new Map();
  if (!fs.existsSync(packagesDir)) return names;
  for (const category of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    const categoryDir = path.join(packagesDir, category.name);
    for (const entry of fs.readdirSync(categoryDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifest = path.join(categoryDir, entry.name, 'package.json');
      if (!fs.existsSync(manifest)) continue;
      const { name, version } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      names.set(name, version);
    }
  }
  return names;
}

const known = readWorkspacePackages();
const errors = [];

// In prerelease mode changesets computes `semver.inc(version, type)` and appends `-<tag>.<n>`. For a version that is
// already a numbered prerelease of an X.0.0 release, `semver.inc('1.0.0-beta.33', 'major')` is `1.0.0`, so a `major`
// changeset only yields `1.0.0-beta.34`, the same as a patch, and the break never shows in the version.
// `2.0.0-beta`, with no number, is the placeholder that starts the next line: it is never published, and changesets
// turns it into `2.0.0-beta.0`. Outside prerelease mode a major bump always moves the major, so the rule is off.
function readPreMode() {
  const preFile = path.join(changesetDir, 'pre.json');
  if (!fs.existsSync(preFile)) return undefined;
  return JSON.parse(fs.readFileSync(preFile, 'utf8')).mode;
}

const inPreMode = readPreMode() === 'pre';

function swallowedMajor(version) {
  const parsed =
    /^(\d+)\.(\d+)\.(\d+)-([0-9A-Za-z-]+)((?:\.[0-9A-Za-z-]+)+)(?:\+.*)?$/u.exec(
      version ?? '',
    );
  if (!parsed || parsed[2] !== '0' || parsed[3] !== '0') return undefined;
  return { major: Number(parsed[1]), tag: parsed[4] };
}

if (!fs.existsSync(changesetDir)) {
  console.log('No .changeset directory. Skipping validation.');
  process.exit(0);
}

// Prerelease versioning rereads pre/ for cumulative bumps, so references to removed packages there also fail releases.
function collectChangesetFiles() {
  const files = [];
  for (const dir of [changesetDir, path.join(changesetDir, 'pre')]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      if (!entry.name.endsWith('.md') || entry.name === 'README.md') continue;
      files.push(path.join(dir, entry.name));
    }
  }
  return files;
}

const files = collectChangesetFiles();

for (const full of files) {
  const file = path.relative(changesetDir, full);
  const raw = fs.readFileSync(full, 'utf8');

  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    errors.push(`${file}: Missing YAML frontmatter`);
    continue;
  }

  const body = raw.slice(match[0].length).trim();
  if (!body) {
    errors.push(`${file}: Missing change description`);
  }

  // Only the first frontmatter block is parsed. Later declarations would silently become changelog text.
  const strayBlock = body.match(
    /^---\r?\n\s*(?:"[^"]+"|'[^']+'|[^:\n]+)\s*:\s*(?:patch|minor|major)\b/m,
  );
  if (strayBlock) {
    errors.push(
      `${file}: Found a second frontmatter block. Changesets reads only the first block and treats later declarations as text. Combine all packages in one block.`,
    );
  }

  const lines = match[1].split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) {
    errors.push(`${file}: Empty frontmatter. Declare at least one package.`);
    continue;
  }

  for (const line of lines) {
    const entry = line.match(
      /^\s*(?:"([^"]+)"|'([^']+)'|([^:]+?))\s*:\s*(.+?)\s*$/,
    );
    if (!entry) {
      errors.push(`${file}: Cannot parse declaration -> ${line.trim()}`);
      continue;
    }
    const name = (entry[1] ?? entry[2] ?? entry[3]).trim();
    const bump = entry[4].replace(/^["']|["']$/g, '').trim();

    if (!known.has(name)) {
      errors.push(`${file}: Unknown package "${name}"`);
    }
    const swallowed =
      inPreMode && bump === 'major' && path.dirname(full) === changesetDir
        ? swallowedMajor(known.get(name))
        : undefined;
    if (swallowed) {
      const next = `${swallowed.major + 1}.0.0-${swallowed.tag}`;
      errors.push(
        `${file}: "${name}" is at ${known.get(name)}, and in prerelease mode a major bump of an X.0.0 prerelease only increments the prerelease number, so the breaking change would not show in the version. ` +
          `Set its package.json version to ${next} and add a "## ${next}" heading to its CHANGELOG.md; changesets then releases it as ${next}.0. ` +
          `Also give every package that lists it in dependencies or peerDependencies a patch entry, because their workspace ranges still accept ${next}.0 and changesets will not release them on its own.`,
      );
    }
    if (!VALID_BUMPS.has(bump)) {
      errors.push(
        `${file}: Invalid bump "${bump}" (expected patch, minor or major)`,
      );
    }
  }
}

if (errors.length) {
  console.error('Changeset validation failed:\n');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Changeset validation passed (${files.length} files).`);
