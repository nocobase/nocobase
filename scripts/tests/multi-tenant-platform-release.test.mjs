import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  editions,
  prepareImages,
  publishImages,
  Registry,
} from '../multi-tenant-platform-release.mjs';
import {
  prepareImages as studioPrepare,
  publishImages as studioPublish,
  Registry as StudioRegistry,
} from '../studio-release-images.mjs';

const commit = 'a'.repeat(40);
const repository = 'nocobase/multi-tenant-platform-app';
const hash = (body) =>
  `sha256:${createHash('sha256').update(body).digest('hex')}`;
const compact = (source) => source.replace(/\s+/g, '');

// This is deliberately a copy, not an opportunity to harden Studio's release policy.
test('publication is Studio verbatim except for the single product and manifest labels', () => {
  assert.deepEqual(editions, ['multi-tenant-platform-app']);
  assert.equal(Registry, StudioRegistry);
  assert.equal(
    compact(prepareImages.toString()),
    compact(studioPrepare.toString()),
  );
  const normalized = publishImages
    .toString()
    .replace(
      "'multi-tenant-platform-app': 'NocoBase Multi-tenant Platform',",
      "studio: 'NocoBase Studio', 'studio-ee': 'NocoBase Studio EE', 'studio-ce': 'NocoBase Studio CE',",
    )
    .replace(
      'com.nocobase.multi-tenant-platform.edition',
      'com.nocobase.studio.edition',
    );
  assert.equal(compact(normalized), compact(studioPublish.toString()));
});

function fixture(version = '1.2.3', channel = 'latest') {
  const tags = new Map();
  const writes = [];
  const platforms = ['amd64', 'arm64'].map((architecture) => ({
    edition: editions[0],
    architecture,
    commit,
    version,
    digest: hash(architecture),
  }));
  const registry = {
    digest: async (repo, tag) => {
      assert.equal(repo, repository);
      return tags.get(tag) ?? null;
    },
    tags: async () => [...tags.keys()],
    manifest: async (repo, digest) => ({
      mediaType: 'application/vnd.oci.image.manifest.v1+json',
      size: 123,
      digest,
    }),
    put: async (repo, tag, body) => {
      writes.push({ repo, tag, body });
      tags.set(tag, hash(body));
    },
  };
  return {
    tags,
    writes,
    platforms,
    registry,
    prepare: () => prepareImages(registry, { version, commit, channel }),
  };
}

test('stable releases record latest and existing versions block new runs', async () => {
  const f = fixture();
  f.tags.set('latest', hash('old'));
  assert.deepEqual((await f.prepare()).images[0].aliases, {
    latest: hash('old'),
  });
  f.tags.set('1.2.3', hash('published'));
  await assert.rejects(f.prepare(), /already exists/);
  assert.equal(f.writes.length, 0);
});

test('beta moves an absent or prerelease latest, never a stable or unknown latest', async () => {
  for (const [otherTags, movesLatest] of [
    [[], true],
    [['1.2.3-beta.1'], true],
    [['1.2.3'], false],
    [['1.2.3-beta.1', '1.2.3'], false],
    [['unrecognized'], false],
  ]) {
    const f = fixture('1.2.3-beta.2', 'beta');
    if (otherTags.length) f.tags.set('latest', hash('old'));
    for (const tag of otherTags) f.tags.set(tag, hash('old'));
    const image = (await f.prepare()).images[0];
    assert.equal(Object.hasOwn(image.aliases, 'latest'), movesLatest);
    assert.equal(Object.hasOwn(image.aliases, 'beta'), true);
    assert.equal(f.writes.length, 0);
  }
});

test('channel selection and general prerelease versions follow Studio, without extra restrictions', async () => {
  const plan = await fixture('1.2.3-rc.9', 'beta').prepare();
  assert.deepEqual(plan.images[0].tags, ['1.2.3-rc.9', 'beta', 'latest']);
  assert.deepEqual(
    (await fixture('1.2.3-beta.9', 'latest').prepare()).images[0].tags,
    ['1.2.3-beta.9', 'latest'],
  );
  await assert.rejects(
    fixture('1.2.3+metadata').prepare(),
    /Invalid release identity/,
  );
});

test('credential-free dry runs preserve Studio tag reasoning', async () => {
  const plan = await prepareImages(null, {
    version: '1.2.3-beta.2',
    commit,
    channel: 'beta',
  });
  assert.deepEqual(plan.images[0].aliases, { beta: null });
  assert.match(plan.images[0].latestReason, /not checked/);
});

test('publishes a two-platform immutable version before aliases; identical retry does nothing', async () => {
  const f = fixture();
  const plan = await f.prepare();
  const result = await publishImages(f.registry, plan, f.platforms);
  assert.deepEqual(
    f.writes.map((write) => write.tag),
    ['1.2.3', 'latest'],
  );
  const body = JSON.parse(f.writes[0].body);
  assert.deepEqual(
    body.manifests.map((item) => item.platform),
    [
      { os: 'linux', architecture: 'amd64' },
      { os: 'linux', architecture: 'arm64' },
    ],
  );
  assert.equal(body.annotations['org.opencontainers.image.revision'], commit);
  assert.equal(f.tags.get('latest'), result[0].digest);
  assert.deepEqual(await publishImages(f.registry, plan, f.platforms), result);
  assert.equal(f.writes.length, 2);
});

test('resumes partial publication or a successful write whose response was lost', async () => {
  for (const lostResponse of [false, true]) {
    const f = fixture();
    const plan = await f.prepare();
    const put = f.registry.put;
    f.registry.put = async (...args) => {
      if (lostResponse) await put(...args);
      if (args[1] === (lostResponse ? '1.2.3' : 'latest'))
        throw new Error('network');
      if (!lostResponse) await put(...args);
    };
    await assert.rejects(
      publishImages(f.registry, plan, f.platforms),
      /network/,
    );
    f.registry.put = put;
    await publishImages(f.registry, plan, f.platforms);
    assert.equal(f.writes.filter((write) => write.tag === '1.2.3').length, 1);
    assert.equal(f.tags.get('1.2.3'), f.tags.get('latest'));
  }
});

test('conflicting immutable versions and newer aliases stop publication before writing', async () => {
  for (const tag of ['1.2.3', 'latest']) {
    const f = fixture();
    const plan = await f.prepare();
    f.tags.set(tag, hash('newer'));
    await assert.rejects(
      publishImages(f.registry, plan, f.platforms),
      /overwrite|changed since/,
    );
    assert.equal(f.writes.length, 0);
  }
});

test('alias changes during publication are handled exactly as in Studio', async () => {
  const f = fixture();
  const plan = await f.prepare();
  const put = f.registry.put;
  f.registry.put = async (...args) => {
    await put(...args);
    f.tags.set('latest', hash('newer'));
  };
  await assert.rejects(
    publishImages(f.registry, plan, f.platforms),
    /changed during publication/,
  );
  assert.deepEqual(
    f.writes.map((write) => write.tag),
    ['1.2.3'],
  );
  f.registry.put = put;
  await assert.rejects(
    publishImages(f.registry, plan, f.platforms),
    /changed since preparation/,
  );
});

test('missing, duplicate and mismatched platform records cannot publish', async () => {
  for (const change of [
    (p) => p.pop(),
    (p) => p.push(p[0]),
    (p) => {
      p[1] = p[0];
    },
    (p) => {
      p[0].commit = 'b'.repeat(40);
    },
    (p) => {
      p[0].version = '9.9.9';
    },
    (p) => {
      p[0].digest = 'sha256:bad';
    },
    (p) => {
      p[0].edition = 'studio';
    },
  ]) {
    const f = fixture();
    change(f.platforms);
    await assert.rejects(
      publishImages(f.registry, await f.prepare(), f.platforms),
    );
    assert.equal(f.writes.length, 0);
  }
});
