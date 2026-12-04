import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { editions, prepareImages } from '../multi-tenant-platform-release.mjs';

const workflow = readFileSync(
  new URL(
    '../../.github/workflows/v3-multi-tenant-platform-release.yml',
    import.meta.url,
  ),
  'utf8',
);
const studio = readFileSync(
  new URL('../../.github/workflows/v3-studio-release.yml', import.meta.url),
  'utf8',
);
const adapt = (text) =>
  text
    .replaceAll('studio', 'multi-tenant-platform-app')
    .replaceAll('Studio', 'Multi-tenant Platform');

function job(source, name) {
  const section = source.split(`\n  ${name}:\n`)[1];
  assert.ok(section, `Missing job ${name}`);
  return section.split(/\n {2}[a-z][\w-]*:\n/)[0];
}
function step(source, name) {
  const section = source.split(`      - name: ${name}\n`)[1];
  assert.ok(section, `Missing step ${name}`);
  return section.split('\n      - name:')[0];
}
function script(source, name) {
  const body = step(source, name).split('        run: |\n')[1];
  assert.ok(body, `Missing script ${name}`);
  const result = [];
  for (const line of body.split('\n')) {
    if (line && !line.startsWith('          ')) break;
    result.push(line.slice(10));
  }
  return result.join('\n').trimEnd();
}

const prepare = job(workflow, 'prepare');
const release = job(workflow, 'release');
const studioPrepare = job(studio, 'prepare');
const studioRelease = job(studio, 'release');

test('source resolution, tag checks and release steps are Studio scripts with only product substitutions', () => {
  for (const [ours, reference, names] of [
    [
      prepare,
      studioPrepare,
      [
        'Validate source override',
        'Resolve the source',
        "Check studio's tag and bump branch are free",
      ],
    ],
    [
      release,
      studioRelease,
      [
        'Configure git',
        'Tag the released commit',
        'Merge the bump back',
        'Create the GitHub release',
      ],
    ],
  ]) {
    for (const name of names)
      assert.equal(
        script(ours, adapt(name)),
        adapt(script(reference, name)),
        name,
      );
  }
  assert.equal(
    script(prepare, 'Pick the source branch'),
    script(studioPrepare, 'Pick the source branch').replace(
      'branch=dev',
      'branch=main',
    ),
  );
  const version = adapt(script(studioPrepare, 'Read and validate the version'))
    .replace('.scripts["build:image"]', '.scripts["build"]')
    .replace(
      'This Multi-tenant Platform revision has no edition build entry. Merge the Multi-tenant Platform edition implementation before releasing this channel.',
      'This application revision has no build entry.',
    );
  assert.equal(script(prepare, 'Read and validate the version'), version);
  assert.equal(
    script(release, 'Bump the version'),
    adapt(script(studioRelease, 'Bump the version')).replaceAll(
      'package.json packages/multi-tenant-platform-app-cli/package.json',
      'package.json',
    ),
  );
  assert.equal(
    script(release, 'Write the release notes'),
    adapt(script(studioRelease, 'Write the release notes')).replace(
      'if [ "$CHANNEL" = "beta" ]; then args+=(--changelog-root .); fi',
      'args+=(--changelog-root .)',
    ),
  );
});

test('single-image publication and digest artifacts retain Studio contracts', () => {
  const image = job(workflow, 'image');
  for (const name of ['Export the digest', 'Upload the digest']) {
    assert.equal(
      step(image, name).trimEnd(),
      step(job(studio, 'image'), name).trimEnd(),
    );
  }
  assert.match(image, /edition: \[multi-tenant-platform\]/);
  assert.match(image, /arch: \[amd64, arm64\]/);
  assert.match(image, /push-by-digest=true,name-canonical=true,push=true/);
  assert.match(image, /type=cacheonly/);
  assert.match(workflow, /retention-days: 30/);
  const manifest = job(workflow, 'manifest');
  assert.match(manifest, /pattern: digest-\*/);
  assert.match(
    manifest,
    /IMAGE_PLAN: \$\{\{ needs.prepare.outputs.image_plan \}\}/,
  );
  assert.match(
    manifest,
    /node scripts\/multi-tenant-platform-release.mjs publish/,
  );
  assert.doesNotMatch(manifest, /build-push-action/);
});

test('source and build adaptations pin both gitlinks without credential or source artifacts', () => {
  const image = job(workflow, 'image');
  assert.match(image, /repository: nocobase\/multi-tenant-platform-app/);
  assert.match(image, /repository: nocobase\/nocobase3-pro/);
  assert.match(image, /repository: nocobase\/nocobase\n/);
  assert.match(image, /git ls-tree HEAD -- vendor\/nocobase3-pro/);
  assert.match(
    image,
    /git -C vendor\/nocobase3-pro ls-tree HEAD -- vendor\/nocobase3/,
  );
  assert.ok(
    image.indexOf('Revoke the source token') < image.indexOf('pnpm install'),
  );
  assert.match(image, /pnpm install --frozen-lockfile/);
  assert.match(image, /pnpm build --target "\$TARGET" --node-version 24/);
  assert.match(image, /package_json_file: package.json/);
  assert.doesNotMatch(
    image,
    /cache-to:|cache-from:|cache: pnpm|NPM_TOKEN|submodules: recursive/,
  );
  assert.match(
    image,
    /cp -a dist Dockerfile Dockerfile.dockerignore config.example.yml/,
  );
  assert.match(image, /DOCKER_PUBLISH_TOKEN/);
  assert.match(workflow, /DOCKER_BUILD_RECORD_UPLOAD: 'false'/);
});

test('dry-run gates, optional release notes and partial-state reporting match Studio', () => {
  for (const name of ['manifest', 'release'])
    assert.match(job(workflow, name), /if: \$\{\{ !inputs.dry_run \}\}/);
  for (const name of [
    'Create the GitHub release',
    'Upload the release notes to the registry',
  ]) {
    assert.match(step(release, name), /continue-on-error: true/);
    assert.match(
      step(release, name),
      /!cancelled\(\) && steps.tag.outputs.tagged == 'true'/,
    );
  }
  const summary = script(release, 'Summary');
  for (const label of [
    'Git tag',
    'Bump to',
    'GitHub release',
    'Release notes on',
  ])
    assert.ok(summary.includes(label));
  assert.match(
    script(release, 'Notify success'),
    /GitHub Release 没有创建成功，需要手动创建/,
  );
  assert.match(step(release, 'Notify merge failure'), /合回之前不要再次发布/);
  assert.match(
    step(release, 'Fail the run when merge back failed'),
    /run: exit 1/,
  );
  assert.match(
    job(workflow, 'notify-failure'),
    /needs.release.outputs.merged != 'false'/,
  );
  assert.equal(
    script(job(workflow, 'notify-failure'), 'Notify failure'),
    adapt(script(job(studio, 'notify-failure'), 'Notify failure')).replace(
      /elif \[ "\$PUBLIC_CE_RESULT" = "failure" \]; then\n[^\n]*\n {0,10}/,
      '',
    ),
  );
});

test('no new historical-PR recovery or risk-hardening is introduced', () => {
  const merge = script(release, 'Merge the bump back');
  assert.match(merge, /gh pr create/);
  assert.match(merge, /--squash --delete-branch --subject/);
  assert.doesNotMatch(
    merge,
    /gh pr list|--match-head-commit|headRefOid|headRepository/,
  );
  assert.match(merge, /\[skip ci\]/);
  assert.match(script(release, 'Bump the version'), /\[skip ci\]/);
  assert.doesNotMatch(workflow, /public-ce:|installer:|website_token/);
  assert.match(workflow, /options:\n {10}- beta\n {10}- latest/);
});

function runScript(t, body, env = {}, setup = '') {
  const cwd = mkdtempSync(path.join(tmpdir(), 'platform-release-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const output = path.join(cwd, 'output');
  writeFileSync(output, '');
  const result = spawnSync(
    'bash',
    ['-e', '-o', 'pipefail', '-c', `${setup}\n${body}`],
    {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        RUNNER_TEMP: cwd,
        GITHUB_OUTPUT: output,
        VERSION: '1.2.3',
        NEXT: '1.2.4',
        SOURCE_BRANCH: 'main',
        BUMP_BRANCH: 'release/test',
        REGISTRY: 'example.test',
        IMAGE_REPOSITORY: 'nocobase/multi-tenant-platform',
        RUN_URL: 'https://example.test/run',
        ...env,
      },
    },
  );
  return { ...result, cwd, output: readFileSync(output, 'utf8') };
}

test('version calculation follows Studio for stable, beta, rc and invalid prereleases', (t) => {
  for (const [version, next] of [
    ['1.2.3', '1.2.4'],
    ['1.2.3-beta.9', '1.2.3-beta.10'],
    ['1.2.3-rc.1', '1.2.3-rc.2'],
    ['1.2.3-9', '1.2.3-10'],
    ['1.2.3-beta', null],
  ]) {
    const result = runScript(
      t,
      script(prepare, 'Read and validate the version'),
      { INPUT_VERSION: version },
      'jq() { if [ "$1" = "-e" ]; then return 0; fi; printf "%s\\n" "$INPUT_VERSION"; }',
    );
    assert.equal(result.status, next ? 0 : 1, result.stderr);
    if (next) assert.ok(result.output.includes(`next=${next}\n`));
  }
});

test('merge outcomes keep Studio success and manual-intervention semantics', (t) => {
  for (const [rc, state, merged] of [
    ['0', 'OPEN', true],
    ['1', 'MERGED', true],
    ['1', 'OPEN', false],
  ]) {
    const result = runScript(
      t,
      script(release, 'Merge the bump back'),
      { MERGE_RC: rc, MERGE_STATE: state },
      `gh() {
      case "$2" in
        create) echo https://example.test/pull/1 ;;
        merge) return "$MERGE_RC" ;;
        view) echo "$MERGE_STATE" ;;
        *) return 99 ;;
      esac
    }`,
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.output.includes(`merged=${merged}\n`));
    if (!merged) assert.match(result.stdout, /needs manual work/);
  }
});

test('GitHub Release failures remain best-effort and do not report a created release', (t) => {
  const result = runScript(
    t,
    script(release, 'Create the GitHub release'),
    { CHANNEL: 'latest', NOTES_AVAILABLE: 'false' },
    'gh() { return 1; }',
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.output, /result=failed/);
  assert.doesNotMatch(result.output, /result=created|url=/);
  assert.match(result.stdout, /create it by hand/);
});

// Application main@72672da3a840f481c7079a9da93ecd177deafcf9 (#82) defines this
// contract in scripts/release/release-notes.mjs and .agents/rules/pull-requests.md.
// The source repository is not the image name; registry notes exclude private PR links.
test('the image plan, matrix and notices use the application image, not its source repository', async () => {
  const repository = 'nocobase/multi-tenant-platform';
  assert.match(workflow, /IMAGE_REPOSITORY: nocobase\/multi-tenant-platform\n/);
  assert.deepEqual(editions, ['multi-tenant-platform']);
  const plan = await prepareImages(null, {
    version: '1.2.3',
    commit: 'a'.repeat(40),
    channel: 'latest',
  });
  assert.equal(plan.images[0].repository, repository);
  const image = job(workflow, 'image');
  assert.match(image, /edition: \[multi-tenant-platform\]/);
  assert.ok(
    step(image, 'Build and push').includes(
      "format('nocobase/{0}', matrix.edition)",
    ),
  );
  assert.match(image, /repository: nocobase\/multi-tenant-platform-app\n/);
  assert.match(
    script(release, 'Write the release notes'),
    /--repo nocobase\/multi-tenant-platform-app /,
  );
  assert.ok(
    script(release, 'Notify success').includes('multi-tenant-platform:${tag}'),
  );
  assert.ok(
    !script(release, 'Notify success').includes(
      'multi-tenant-platform-app:${tag}',
    ),
  );
});

const publicNotesSetup = `
mkdir -p "$RUNNER_TEMP/notes"
for locale in en zh-CN ja-JP; do
  printf 'Full notes with private PR links\\n' > "$RUNNER_TEMP/notes/release-notes.$locale.md"
  printf 'Wrong per-image notes\\n' > "$RUNNER_TEMP/notes/release-notes.multi-tenant-platform.$locale.md"
  if [ "$locale" != "$OMIT_LOCALE" ]; then
    printf 'Public %s notes\\n' "$locale" > "$RUNNER_TEMP/notes/release-notes.public.$locale.md"
  fi
done
curl() {
  printf '%s\\n' "$@" > "$RUNNER_TEMP/curl-args"
  while [ "$#" -gt 0 ]; do
    if [ "$1" = '--data-binary' ]; then
      cp "\${2#@}" "$RUNNER_TEMP/upload.json"
    fi
    shift
  done
  return "\${CURL_STATUS:-0}"
}
`;

test('registry uploads public notes to the application update endpoint, with Japanese optional', (t) => {
  for (const omit of ['', 'ja-JP']) {
    const result = runScript(
      t,
      script(release, 'Upload the release notes to the registry'),
      {
        OMIT_LOCALE: omit,
        DOCKER_PUBLISH_TOKEN: 'test-only',
      },
      publicNotesSetup,
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output, 'result=uploaded\n');
    const args = readFileSync(path.join(result.cwd, 'curl-args'), 'utf8')
      .trimEnd()
      .split('\n');
    assert.equal(
      args.at(-1),
      'https://example.test/-/release-notes/nocobase/multi-tenant-platform/1.2.3',
    );
    assert.equal(args[args.indexOf('--request') + 1], 'PUT');
    const body = JSON.parse(
      readFileSync(path.join(result.cwd, 'upload.json'), 'utf8'),
    );
    assert.deepEqual(body, {
      en: 'Public en notes\n',
      'zh-CN': 'Public zh-CN notes\n',
      ...(omit ? {} : { 'ja-JP': 'Public ja-JP notes\n' }),
    });
  }
});

test('missing required public notes skip upload without falling back to private or per-image notes', (t) => {
  for (const omit of ['en', 'zh-CN']) {
    const result = runScript(
      t,
      script(release, 'Upload the release notes to the registry'),
      {
        OMIT_LOCALE: omit,
        DOCKER_PUBLISH_TOKEN: 'test-only',
      },
      publicNotesSetup,
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output, 'result=skipped\n');
    assert.match(result.stdout, /::warning::/);
    assert.equal(existsSync(path.join(result.cwd, 'curl-args')), false);
  }
});

test('public notes upload failures retain Studio best-effort reporting', (t) => {
  const result = runScript(
    t,
    script(release, 'Upload the release notes to the registry'),
    {
      OMIT_LOCALE: '',
      CURL_STATUS: '1',
      DOCKER_PUBLISH_TOKEN: 'test-only',
    },
    publicNotesSetup,
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.output, 'result=failed\n');
  assert.match(result.stdout, /upload them by hand/);
});
