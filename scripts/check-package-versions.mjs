// Check that every package under packages/ is on the NocoBase 3 version line: version 3.0.0 or above.
//
// Usage:
//   node scripts/check-package-versions.mjs [--root <repository>] [--skip-private]
//
// Every package under packages/ is published as part of NocoBase 3, built-in plugins included. A package below 3.0.0
// sorts under the 3.x packages it ships with, is mistaken for a NocoBase 2 release, and publishes `^0.x` ranges that
// a minor release breaks once prerelease mode ends. changesets only moves a version forward on its own line, so such
// a package never reaches 3.x by itself: @nocobase/app-plugin-department was created at 0.0.1 while #12279 moved every
// other package onto 3.0.0-beta, and was released as 0.1.0-beta.0.
//
// A prerelease of 3.0.0 counts. v3 is in prerelease mode (.changeset/pre.json), where every package is at
// 3.0.0-beta.N or above, and `3.0.0-beta.N` sorts below `3.0.0` in SemVer, so the rule is "the major version is at
// least 3": the range `>=3.0.0-0`.
//
// `--root` checks another repository with the same layout and `--skip-private` leaves out its private packages, so
// nocobase/nocobase3-pro can run this file from its submodule against its own packages/, whose examples are private.
// The PR check (v3-changeset-check.yml), V3 Release (v3-release.yml) and `pnpm check` run it here, and every job that
// versions Pro in V3 Release and V3 Release Pro (v3-pro-release.yml) runs it with `--root . --skip-private` on the Pro checkout.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

export const MINIMUM_MAJOR = 3;
export const MINIMUM_VERSION = `${MINIMUM_MAJOR}.0.0`;
// The version a package moves to when it is below the floor, and the one @nocobase/create-plugin gives a new plugin.
// It is never published: a beta release turns it into 3.0.0-beta.1, the line the workspace is on, and a stable
// release into 3.0.0.
export const STARTING_VERSION = `${MINIMUM_MAJOR}.0.0-beta.0`;

// The pattern semver.org gives for a version, without a leading `v` or surrounding spaces, which npm would rewrite.
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/u;

const RUNTIME_DEPENDENCY_FIELDS = [
  'dependencies',
  'peerDependencies',
  'optionalDependencies',
];

/** Why `version` is not on the 3.x line, or undefined when it is. */
export function versionProblem(version) {
  if (typeof version !== 'string' || version === '') return 'has no version';
  const match = SEMVER.exec(version);
  if (!match)
    return `has version ${JSON.stringify(version)}, which is not a valid semantic version`;
  if (Number(match[1]) < MINIMUM_MAJOR)
    return `is at ${version}, below ${MINIMUM_VERSION}`;
  return undefined;
}

// packages/ is two levels deep, packages/<category>/<package>, exactly as pnpm pack:check discovers what it publishes.
export function readPackages(repoRoot, { skipPrivate = false } = {}) {
  const packagesDirectory = path.join(repoRoot, 'packages');
  const packages = [];
  if (!existsSync(packagesDirectory)) return packages;
  for (const category of readdirSync(packagesDirectory, {
    withFileTypes: true,
  })) {
    if (!category.isDirectory()) continue;
    const categoryDirectory = path.join(packagesDirectory, category.name);
    for (const entry of readdirSync(categoryDirectory, {
      withFileTypes: true,
    })) {
      if (!entry.isDirectory()) continue;
      const directory = path.posix.join('packages', category.name, entry.name);
      const manifestFile = path.join(repoRoot, directory, 'package.json');
      if (!existsSync(manifestFile)) continue;
      const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
      if (skipPrivate && manifest.private === true) continue;
      packages.push({ directory, manifest });
    }
  }
  return packages.sort((left, right) =>
    String(left.manifest.name).localeCompare(String(right.manifest.name)),
  );
}

/** The packages whose version is below the floor, each with the packages whose published ranges name it. */
export function findVersionViolations(packages) {
  return packages.flatMap(({ directory, manifest }) => {
    const problem = versionProblem(manifest.version);
    if (problem === undefined) return [];
    const dependents = packages
      .filter(
        (other) =>
          other.manifest.name !== manifest.name &&
          other.manifest.private !== true &&
          RUNTIME_DEPENDENCY_FIELDS.some((field) =>
            Object.hasOwn(other.manifest[field] ?? {}, manifest.name),
          ),
      )
      .map((other) => other.manifest.name);
    return [
      {
        name: manifest.name ?? directory,
        version: manifest.version,
        directory,
        problem,
        dependents,
      },
    ];
  });
}

/** The changeset that releases the moved packages and republishes the packages that depend on them. */
export function suggestedChangeset(violations) {
  const names = [
    ...new Set(
      violations.flatMap(({ name, dependents }) => [name, ...dependents]),
    ),
  ].sort();
  return [
    '---',
    ...names.map((name) => `'${name}': patch`),
    '---',
    '',
    `Move ${violations.map(({ name }) => name).join(', ')} onto the NocoBase 3 version line.`,
  ].join('\n');
}

export function formatReport(violations, { total }) {
  if (violations.length === 0)
    return `All ${total} packages under packages/ are at ${MINIMUM_VERSION} or above.`;
  const count =
    violations.length === 1
      ? '1 package under packages/ is'
      : `${violations.length} packages under packages/ are`;
  const width = Math.max(...violations.map(({ name }) => name.length));
  const lines = [
    `Package version check failed: ${count} below ${MINIMUM_VERSION}.`,
    '',
    ...violations.flatMap(({ name, directory, problem, dependents }) => [
      `  ${name.padEnd(width)}  ${problem}  (${directory}/package.json)`,
      ...(dependents.length > 0
        ? [`  ${' '.repeat(width)}  depended on by ${dependents.join(', ')}`]
        : []),
    ]),
    '',
    `Why: every package under packages/ is published as part of NocoBase 3 and must be on its version line, ${MINIMUM_VERSION} or above. A prerelease of ${MINIMUM_VERSION} such as 3.0.0-beta.1 counts. A lower version sorts under the 3.x packages it ships with, is mistaken for a NocoBase 2 release, and publishes ^0.x ranges that a minor release breaks. changesets never moves a package to another major line by itself.`,
    '',
    'How to fix it, in the pull request that adds or changes the package:',
    '',
    `  1. Set "version" in the package.json listed above to ${STARTING_VERSION}. It is never published: a beta release turns it into 3.0.0-beta.1, the line the rest of the workspace is on, and a stable release into 3.0.0. Only ever raise a version; every version on the 3.x line already sorts above any 0.x, 1.x or 2.x release.`,
    `  2. Add a "## ${STARTING_VERSION}" heading right below the "# <package name>" title of its CHANGELOG.md. pnpm pack:check requires a heading for the current version.`,
    '  3. Add a changeset that releases it with a patch, together with every package listed as depending on it, so they are republished with ranges that accept the new version. Run pnpm changeset, or save this as .changeset/<name>.md:',
    '',
    ...suggestedChangeset(violations)
      .split('\n')
      .map((line) => (line === '' ? '' : `       ${line}`)),
    '',
    '  4. Check the result: pnpm versions:check && node scripts/validate-changesets.mjs',
    '',
    `A plugin created with pnpm plugin:create (@nocobase/create-plugin) already starts at ${STARTING_VERSION}. A package created by hand starts there too (.agents/rules/dev-config.md).`,
  ];
  return lines.join('\n');
}

// One annotation per package, so a pull request shows the failure next to the manifest that causes it.
export function formatAnnotations(violations) {
  return violations.map(
    ({ name, directory, problem }) =>
      `::error file=${directory}/package.json,title=Package version below ${MINIMUM_VERSION}::${name} ${problem}. Set its version to ${STARTING_VERSION}; the job log explains every step.`,
  );
}

export function parseArguments(argv) {
  const options = { root: process.cwd(), skipPrivate: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--skip-private') options.skipPrivate = true;
    else if (argument === '--root') {
      const value = argv[(index += 1)];
      if (value === undefined || value.startsWith('--'))
        throw new Error('--root needs a directory');
      options.root = path.resolve(value);
    } else throw new Error(`Unknown argument: ${argument}`);
  }
  return options;
}

export function checkPackageVersions({
  root,
  skipPrivate = false,
  env = process.env,
}) {
  const packages = readPackages(root, { skipPrivate });
  if (packages.length === 0)
    throw new Error(
      `Found no packages under ${path.join(root, 'packages')}; pass the repository root with --root.`,
    );
  const violations = findVersionViolations(packages);
  const output = [];
  if (env.GITHUB_ACTIONS === 'true')
    output.push(...formatAnnotations(violations));
  output.push(formatReport(violations, { total: packages.length }));
  return { ok: violations.length === 0, violations, output: output.join('\n') };
}

if (process.argv[1] === import.meta.filename) {
  try {
    const { ok, output } = checkPackageVersions(
      parseArguments(process.argv.slice(2)),
    );
    (ok ? console.log : console.error)(output);
    if (!ok) process.exitCode = 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 2;
  }
}
