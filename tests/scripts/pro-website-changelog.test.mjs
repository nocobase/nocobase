import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { parse } from 'yaml';

import {
  buildProEntry,
  markEditions,
  readOssTag,
  readScopes,
  renderEntryFiles,
  unlinkPrivate,
} from '../../scripts/pro-website-changelog.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const script = path.join(root, 'scripts/pro-website-changelog.mjs');
const at = '2026-11-24T14:43:00Z';

const pr = (number) =>
  `([#${number}](https://github.com/nocobase/nocobase3-pro/pull/${number}))`;
const changelog = (tag, body) =>
  `# Changelog\n\n## [${tag}](https://github.com/nocobase/nocobase3-pro/releases/tag/${encodeURIComponent(tag)})\n\n${body}\n`;

function workflow(name) {
  return readFileSync(path.join(root, '.github/workflows', name), 'utf8');
}

function repository(t) {
  const directory = mkdtempSync(path.join(tmpdir(), 'nocobase-pro-website-'));
  t.after(() => rmSync(directory, { force: true, recursive: true }));
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_SYSTEM: '/dev/null',
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  const git = (cwd, ...args) =>
    execFileSync('git', args, {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  // One commit per release, tagged like Pro's, with its changelog and, for a joint release, the trailer pro-candidate adds.
  const pro = path.join(directory, 'pro');
  mkdirSync(pro);
  git(pro, 'init', '--quiet');
  const release = (tag, body, ossTag) => {
    writeFileSync(path.join(pro, 'CHANGELOG.md'), changelog(tag, body));
    git(pro, 'add', '.');
    const trailers = `OSS-Release: ${ossTag}\nOSS-Run: https://github.com/nocobase/nocobase/actions/runs/1`;
    git(
      pro,
      'commit',
      '--quiet',
      '-m',
      `chore: release ${tag.split('/')[1]} [skip ci]`,
      ...(ossTag ? ['-m', trailers] : []),
    );
    git(pro, 'tag', tag);
  };
  return { directory, env, git, pro, release };
}

test('a joint release is listed under the open-source batch it was published with', () => {
  const tag = 'release-beta/2026-11-24.1';
  const entry = buildProEntry({
    tag,
    ossTag: 'nocobase-v3-beta/2026-11-24.2',
    publishedAt: at,
    changelogs: {
      en: changelog(tag, `### 🎉 New Features\n\n- **[Mail]** New. ${pr(1)}`),
      zh: changelog(tag, `### 🎉 新特性\n\n- **[邮件]** 新。 ${pr(1)}`),
    },
  });
  const matter = [
    '---',
    'type: "release"',
    'source: "pro"',
    'channel: "beta"',
    'version: "2026-11-24.1"',
    'batch: "2026-11-24.2"',
    'title: "NocoBase · 2026-11-24.2"',
    'date: "2026-11-24"',
    `publishedAt: "${at}"`,
    'url: "https://github.com/nocobase/nocobase/releases/tag/nocobase-v3-beta%2F2026-11-24.2"',
    '---',
    '',
  ].join('\n');
  assert.deepEqual(renderEntryFiles(entry), {
    'pro-beta-2026-11-24.1.md': `${matter}\n### 🎉 New Features\n\n- **[Mail]** {{edition:professional}} New.\n`,
    'pro-beta-2026-11-24.1.zh-CN.md': `${matter}\n### 🎉 新特性\n\n- **[邮件]** {{edition:professional}} 新。\n`,
  });
});

test('a release of Pro alone keeps its own batch and has no url', () => {
  const tag = 'release/2026-12-28.1';
  const [[name, content]] = Object.entries(
    renderEntryFiles(
      buildProEntry({
        tag,
        publishedAt: at,
        changelogs: { en: changelog(tag, '- **[Mail]** Fix.') },
      }),
    ),
  );
  assert.equal(name, 'pro-stable-2026-12-28.1.md');
  assert.match(content, /^batch: "2026-12-28\.1"$/mu);
  assert.doesNotMatch(content, /url:|undefined|github/u);
});

test('each change is marked with the edition of its module', () => {
  const scopes = {
    audit: { en: 'Audit logs', zh: '审计日志', edition: 'enterprise' },
    mail: { en: 'Mail', zh: '邮件' },
    jobs: { en: 'Jobs', zh: '任务', edition: 'enterprise' },
    'jobs-basic': { en: 'Jobs', zh: '任务' },
  };
  const E = '{{edition:enterprise}}';
  const P = '{{edition:professional}}';
  assert.equal(
    markEditions(
      '### 🐛 Bug Fixes\n\n- **[Audit logs]**\n  - One.\n  - Two.\n- **[Mail]** Three.\n- **[Jobs]** Mixed.\n- **[General]** Four.',
      'en',
      scopes,
    ),
    `### 🐛 Bug Fixes\n\n- **[Audit logs]**\n  - ${E} One.\n  - ${E} Two.\n- **[Mail]** ${P} Three.\n- **[Jobs]** ${P} Mixed.\n- **[General]** ${P} Four.`,
  );
  assert.equal(
    markEditions('- **[审计日志]** 一。', 'zh-CN', scopes),
    `- **[审计日志]** ${E} 一。`,
  );
  assert.equal(
    markEditions('- **[Audit logs]** One.', 'en', {}),
    `- **[Audit logs]** ${P} One.`,
  );
});

test('a release without user-facing changes has no entry', () => {
  const tag = 'release-beta/2026-12-28.1';
  for (const changelogs of [
    { en: changelog(tag, 'No user-facing changes.') },
    { zh: changelog(tag, '- **[邮件]** 修复。') },
    {},
  ])
    assert.equal(
      buildProEntry({ tag, publishedAt: at, changelogs }),
      undefined,
    );
});

test('refuses a mismatched channel and notes that name the private repository', () => {
  const tag = 'release-beta/2026-12-28.1';
  const build = (body, ossTag) =>
    buildProEntry({
      tag,
      ossTag,
      publishedAt: at,
      changelogs: { en: changelog(tag, body) },
    });
  assert.throws(
    () => build('- **[A]** x', 'nocobase-v3/2026-12-28.1'),
    /beta release/u,
  );
  assert.throws(() => build('- **[A]** x', 'v2.0.0'), /beta release/u);
  assert.throws(
    () => build('- **[A]** See nocobase/nocobase3-pro#12.'),
    /private repository/u,
  );
});

test('links only the private repository can resolve become text', () => {
  assert.equal(
    unlinkPrivate(
      '- **[A]** [guide](docs/a.md), [run](https://github.com/nocobase/nocobase3-pro/actions) and [site](https://www.nocobase.com/ "t")',
    ),
    '- **[A]** guide, run and [site](https://www.nocobase.com/ "t")',
  );
});

test('writes only its own files, and leaves an entry the website has alone', (t) => {
  const { directory, pro, release } = repository(t);
  const joint = 'release-beta/2026-11-27.4';
  release('release-beta/2026-11-27.3', `- **[A]** Alone. ${pr(1)}`);
  mkdirSync(path.join(pro, 'scripts'));
  writeFileSync(
    path.join(pro, 'scripts/changelog-scopes.json'),
    '{ "a": { "en": "A", "zh": "A", "ja": "A", "edition": "enterprise" } }',
  );
  release(joint, `- **[A]** Joint. ${pr(2)}`, 'nocobase-v3-beta/2026-11-27.3');
  release('release-beta/2026-11-28.1', 'No user-facing changes.');
  assert.equal(readOssTag(joint, pro), 'nocobase-v3-beta/2026-11-27.3');
  assert.equal(readOssTag('release-beta/2026-11-27.3', pro), undefined);

  const out = path.join(directory, 'out');
  mkdirSync(out);
  writeFileSync(path.join(out, 'beta-2026-11-27.3.md'), 'open source\n');
  const run = (tag, ...args) =>
    execFileSync(
      process.execPath,
      [script, tag, '--root', pro, '--out-dir', out, ...args],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  const read = () =>
    Object.fromEntries(
      readdirSync(out)
        .sort()
        .map((name) => [name, readFileSync(path.join(out, name), 'utf8')]),
    );
  assert.equal(
    run(joint, '--published-at', at),
    `${path.join(out, 'pro-beta-2026-11-27.4.md')}\n`,
  );
  run('release-beta/2026-11-27.3', '--published-at', at);
  assert.equal(run('release-beta/2026-11-28.1'), '');
  const written = read();
  // Two Pro releases listed under one open-source batch are two files.
  assert.deepEqual(Object.keys(written), [
    'beta-2026-11-27.3.md',
    'pro-beta-2026-11-27.3.md',
    'pro-beta-2026-11-27.4.md',
  ]);
  for (const name of Object.keys(written).slice(1))
    assert.match(written[name], /^batch: "2026-11-27\.3"$/mu);
  // The editions come from the tagged commit, and a tag from before the file existed has none.
  assert.deepEqual(readScopes('release-beta/2026-11-27.3', pro), {});
  assert.match(
    written['pro-beta-2026-11-27.3.md'],
    /\{\{edition:professional\}\} Alone\.$/mu,
  );
  assert.match(
    written['pro-beta-2026-11-27.4.md'],
    /\{\{edition:enterprise\}\} Joint\.$/mu,
  );
  // Wording corrected on the website survives a resend.
  const edited = path.join(out, 'pro-beta-2026-11-27.4.md');
  writeFileSync(edited, 'corrected\n');
  assert.equal(run(joint), '');
  assert.equal(readFileSync(edited, 'utf8'), 'corrected\n');
});

test('the commit step survives a push that lands first, and a rerun commits nothing', (t) => {
  const { directory, env, git, pro, release } = repository(t);
  const tag = 'release-beta/2026-12-28.1';
  release(tag, `- **[A]** Fix. ${pr(1)}`, 'nocobase-v3-beta/2026-12-28.1');

  const content = 'homepage/content/changelog';
  const remote = path.join(directory, 'website.git');
  git(directory, 'init', '--quiet', '--bare', '-b', 'main', remote);
  const clone = (name) => {
    const target = path.join(directory, name);
    git(directory, 'clone', '--quiet', remote, target);
    return target;
  };
  const oss = clone('oss');
  mkdirSync(path.join(oss, content), { recursive: true });
  const commitOss = (name) => {
    writeFileSync(path.join(oss, content, name), 'open source\n');
    git(oss, 'add', '.');
    git(oss, 'commit', '--quiet', '-m', name);
    git(oss, 'push', '--quiet', 'origin', 'HEAD:main');
  };
  commitOss('README.md');
  const website = clone('website-v3');
  commitOss('beta-2026-12-28.1.md');

  const command = parse(workflow('v3-pro-website-changelog.yml'))
    .jobs['website-changelog'].steps.find(({ id }) => id === 'commit')
    .run.replace(/\$\{\{[^}]*\}\}/gu, 'https://github.com');
  const bin = path.join(directory, 'bin');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'sleep'), '#!/bin/sh\n');
  chmodSync(path.join(bin, 'sleep'), 0o755);
  const run = () =>
    execFileSync('bash', ['-e', '-o', 'pipefail', '-c', command], {
      cwd: website,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        TAG: tag,
        GITHUB_WORKSPACE: root,
        GITHUB_STEP_SUMMARY: path.join(directory, 'summary.md'),
        RUNNER_TEMP: path.dirname(pro),
      },
    });
  assert.match(run(), /attempt 1 was rejected[\s\S]*Committed /u);
  assert.deepEqual(
    git(remote, 'ls-tree', '--name-only', `main:${content}`).split('\n'),
    ['README.md', 'beta-2026-12-28.1.md', 'pro-beta-2026-12-28.1.md', ''],
  );
  assert.equal(
    git(remote, 'log', '-1', '--format=%an %s', 'main').trim(),
    `Test chore(changelog): add pro ${tag}`,
  );
  const head = git(remote, 'rev-parse', 'main');
  assert.match(run(), /already has the entry/u);
  assert.equal(git(remote, 'rev-parse', 'main'), head);
});

test('both Pro releases publish the entry after Pro, as a best-effort job that can be run by hand', () => {
  const source = workflow('v3-pro-website-changelog.yml');
  assert.match(source, /^ {2}workflow_dispatch:\n {4}inputs:\n {6}tag:$/mu);
  assert.match(source, /^ {4}continue-on-error: true$/mu);
  assert.match(
    source,
    /repositories: nocobase3-pro\n\s+permission-contents: read/u,
  );
  assert.match(
    source,
    /repositories: website-v3\n\s+permission-contents: write/u,
  );
  assert.match(source, /git push origin HEAD:main/u);
  // website-v3's site.yml has to run on the commit to publish it, and Pro's source never leaves the job.
  assert.doesNotMatch(source, /skip ci|upload-artifact|actions\/cache/iu);
  assert.match(source, /::warning::The website changelog for Pro/u);
  assert.match(source, /TITLE: NocoBase 3 Pro 更新日志未发布到官网/u);

  for (const [name, job, needs, tag] of [
    [
      'v3-release.yml',
      'pro-website-changelog',
      'pro-release',
      'needs.pro-candidate.outputs.name',
    ],
    [
      'v3-pro-release.yml',
      'website-changelog',
      'release',
      'needs.release.outputs.tag',
    ],
  ]) {
    const caller = workflow(name)
      .split(`\n  ${job}:\n`)[1]
      .split(/\n {2}[a-z][\w-]*:\n/u)[0];
    assert.ok(
      caller.includes('uses: ./.github/workflows/v3-pro-website-changelog.yml'),
      name,
    );
    assert.ok(caller.includes(`needs.${needs}.result == 'success'`), name);
    assert.ok(caller.includes('!inputs.dry_run'), name);
    assert.ok(caller.includes(`tag: \${{ ${tag} }}`), name);
    assert.match(caller, /NOCOBASE_APP_PRIVATE_KEY: /u, name);
    assert.match(caller, /RELEASE_RESULT_FEISHU_WEBHOOK_URL: /u, name);
  }
  assert.match(
    workflow('v3-pro-release.yml'),
    /outputs:\n {6}tag: \$\{\{ steps\.branch\.outputs\.name \}\}/u,
  );
});
