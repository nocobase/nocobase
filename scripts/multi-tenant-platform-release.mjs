import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Registry } from './studio-release-images.mjs';

export const repository = 'nocobase/multi-tenant-platform-app';
const architectures = ['amd64', 'arm64'];
const digestPattern = /^sha256:[a-f0-9]{64}$/;
const hash = (body) =>
  `sha256:${createHash('sha256').update(body).digest('hex')}`;

/** Keep the application's version; never stamp a development version into a release. */
export function releaseVersion(version) {
  const match =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(beta\.(0|[1-9]\d*)))?$/.exec(
      version,
    );
  if (!match || match[0] !== version || version.length > 128) {
    throw new Error(
      'Expected a stable version or X.Y.Z-beta.N without build metadata.',
    );
  }
  const [, major, minor, patch, prerelease, beta] = match;
  return {
    version,
    channel: prerelease ? 'beta' : 'latest',
    next: prerelease
      ? `${major}.${minor}.${patch}-beta.${BigInt(beta) + 1n}`
      : `${major}.${minor}.${BigInt(patch) + 1n}`,
  };
}

function identity(version, commit) {
  releaseVersion(version);
  if (!/^[a-f0-9]{40}$/.test(commit))
    throw new Error('Expected a full source commit SHA.');
}

/** A read-only plan records alias baselines so a delayed retry cannot undo a newer release. */
export async function prepareImage(registry, { version, commit }) {
  identity(version, commit);
  const { channel } = releaseVersion(version);
  if (registry && (await registry.digest(repository, version))) {
    throw new Error(
      'Version already exists. Re-run failed jobs of the original run; do not rebuild it.',
    );
  }
  const current = (tag) => (registry ? registry.digest(repository, tag) : null);
  const aliases = { [channel]: await current(channel) };
  if (channel === 'beta' && registry) {
    const latest = await current('latest');
    if (!latest) aliases.latest = null;
    else {
      const matching = [];
      for (const tag of await registry.tags(repository)) {
        if (
          /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(tag) &&
          (await current(tag)) === latest
        )
          matching.push(tag);
      }
      if (matching.length && matching.every((tag) => tag.includes('-')))
        aliases.latest = latest;
    }
  }
  return {
    repository,
    version,
    commit,
    channel,
    aliases,
    registryChecked: Boolean(registry),
  };
}

/** Publish an immutable two-platform index, then advance aliases; identical retries are no-ops. */
export async function publishImage(registry, plan, platforms) {
  identity(plan.version, plan.commit);
  const channel = releaseVersion(plan.version).channel;
  if (
    plan.repository !== repository ||
    plan.channel !== channel ||
    !plan.registryChecked ||
    !Object.hasOwn(plan.aliases, channel) ||
    Object.keys(plan.aliases).some(
      (tag) => ![channel, 'latest'].includes(tag),
    ) ||
    Object.values(plan.aliases).some(
      (digest) => digest !== null && !digestPattern.test(digest),
    ) ||
    platforms.length !== architectures.length
  )
    throw new Error('Invalid release plan.');
  const manifests = [];
  for (const architecture of architectures) {
    const records = platforms.filter(
      (item) => item.architecture === architecture,
    );
    if (records.length !== 1)
      throw new Error(`Expected exactly one ${architecture} digest.`);
    const item = records[0];
    if (
      item.commit !== plan.commit ||
      item.version !== plan.version ||
      !digestPattern.test(item.digest)
    ) {
      throw new Error('Platform artifact does not match the release plan.');
    }
    manifests.push({
      ...(await registry.manifest(repository, item.digest)),
      platform: { os: 'linux', architecture },
    });
  }
  const body = JSON.stringify({
    schemaVersion: 2,
    mediaType: 'application/vnd.oci.image.index.v1+json',
    manifests,
    annotations: {
      'org.opencontainers.image.title': 'NocoBase Multi-tenant Platform',
      'org.opencontainers.image.source': `https://github.com/${repository}`,
      'org.opencontainers.image.revision': plan.commit,
      'org.opencontainers.image.version': plan.version,
    },
  });
  const digest = hash(body);
  const check = async (tag, before) => {
    const now = await registry.digest(repository, tag);
    if (now !== before && now !== digest)
      throw new Error(`Refusing to overwrite ${repository}:${tag}.`);
    return now;
  };
  await check(plan.version, null);
  for (const [tag, before] of Object.entries(plan.aliases))
    await check(tag, before);
  // Recheck immediately before each write. Only this serialized workflow may publish this repository.
  if (!(await check(plan.version, null)))
    await registry.put(repository, plan.version, body);
  for (const [tag, before] of Object.entries(plan.aliases)) {
    if ((await check(tag, before)) !== digest)
      await registry.put(repository, tag, body);
  }
  return digest;
}

/** Change only the root version, preserving formatting, dependency versions and template metadata. */
export function bumpManifest(source, version, next) {
  assert.equal(releaseVersion(version).next, next);
  const before = JSON.parse(source);
  assert.equal(before.version, version);
  const result = source.replace(/^(\s{2}"version": ")[^"]*(")/m, `$1${next}$2`);
  const after = JSON.parse(result);
  assert.equal(after.version, next);
  delete before.version;
  delete after.version;
  assert.deepEqual(after, before);
  return result;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  const output = (key, value) =>
    appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  const command = process.argv[2];
  if (command === 'version') {
    const manifest = JSON.parse(readFileSync(process.argv[3], 'utf8'));
    assert.equal(manifest.name, '@nocobase/multi-tenant-platform-app');
    for (const [key, value] of Object.entries(releaseVersion(manifest.version)))
      output(key, value);
  } else if (command === 'bump') {
    const file = process.argv[3];
    writeFileSync(
      file,
      bumpManifest(
        readFileSync(file, 'utf8'),
        process.env.VERSION,
        process.env.NEXT,
      ),
    );
  } else {
    const password = process.env.DOCKER_PUBLISH_TOKEN;
    if (!password && (command !== 'prepare' || process.env.DRY_RUN !== 'true'))
      throw new Error('Registry credentials are required.');
    if (command === 'prepare') {
      const plan = await prepareImage(
        password ? new Registry(process.env.REGISTRY, password) : null,
        {
          version: process.env.VERSION,
          commit: process.env.COMMIT,
        },
      );
      output('image_plan', JSON.stringify(plan));
      if (!password)
        console.warn(
          '::warning::Dry run without registry credentials; publication availability is not checked.',
        );
    } else if (command === 'publish') {
      const platforms = architectures.map((arch) =>
        JSON.parse(
          readFileSync(path.join(process.env.DIGESTS, `${arch}.json`), 'utf8'),
        ),
      );
      output(
        'digest',
        await publishImage(
          new Registry(process.env.REGISTRY, password, 'pull,push'),
          JSON.parse(process.env.IMAGE_PLAN),
          platforms,
        ),
      );
    } else throw new Error('Use version, prepare, publish or bump.');
  }
}
