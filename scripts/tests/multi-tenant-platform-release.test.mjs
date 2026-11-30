import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  bumpManifest,
  prepareImage,
  publishImage,
  releaseVersion,
  repository,
} from '../multi-tenant-platform-release.mjs';

const commit = 'a'.repeat(40);
const hash = (body) =>
  `sha256:${createHash('sha256').update(body).digest('hex')}`;
function fixture(version = '1.2.3') {
  const tags = new Map();
  const writes = [];
  const platforms = ['amd64', 'arm64'].map((architecture) => ({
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
    prepare: () => prepareImage(registry, { version, commit }),
  };
}

test('stable and beta versions determine the channel and next application version', () => {
  assert.deepEqual(releaseVersion('1.2.3'), {
    version: '1.2.3',
    channel: 'latest',
    next: '1.2.4',
  });
  assert.deepEqual(releaseVersion('1.2.3-beta.9'), {
    version: '1.2.3-beta.9',
    channel: 'beta',
    next: '1.2.3-beta.10',
  });
  assert.equal(
    releaseVersion('1.2.9007199254740992').next,
    '1.2.9007199254740993',
  );
  for (const bad of [
    '',
    null,
    undefined,
    '1.2',
    'v1.2.3',
    '01.2.3',
    '1.2.3+build',
    '1.2.3-rc.1',
    '1.2.3-beta',
    '1.2.3-beta.01',
    '1.2.3\n',
    `1.2.${'9'.repeat(128)}`,
  ]) {
    assert.throws(() => releaseVersion(bad), /Expected/);
  }
});

test('bumps only the root version and refuses a changed version or malformed manifest', () => {
  const before =
    '{\n  "version": "1.2.3",\n  "nocobase": {"defaultTemplateVersion":"1.2.3"},\n  "dependencies": {"example":"1.2.3"}\n}\n';
  assert.equal(
    bumpManifest(before, '1.2.3', '1.2.4'),
    before.replace('"version": "1.2.3"', '"version": "1.2.4"'),
  );
  assert.throws(() => bumpManifest(before, '1.2.4', '1.2.5'));
  assert.throws(() => bumpManifest(before, '1.2.3', '2.0.0'));
  assert.throws(() => bumpManifest('{"version":"1.2.3"}', '1.2.3', '1.2.4'));
});

test('stable release records latest, and an existing version blocks a new run', async () => {
  const f = fixture();
  f.tags.set('latest', hash('old'));
  assert.deepEqual((await f.prepare()).aliases, { latest: hash('old') });
  f.tags.set('1.2.3', hash('published'));
  await assert.rejects(f.prepare(), /already exists/);
  assert.equal(f.writes.length, 0);
});

test('beta adopts an absent or prerelease latest but never a stable or unknown latest', async () => {
  for (const [otherTags, movesLatest] of [
    [[], true],
    [['1.2.3-beta.1'], true],
    [['1.2.3'], false],
    [['1.2.3-beta.1', '1.2.3'], false],
    [['unrecognized'], false],
  ]) {
    const f = fixture('1.2.3-beta.2');
    if (otherTags.length) f.tags.set('latest', hash('old'));
    for (const tag of otherTags) f.tags.set(tag, hash('old'));
    const plan = await f.prepare();
    assert.equal(Object.hasOwn(plan.aliases, 'latest'), movesLatest);
    assert.equal(Object.hasOwn(plan.aliases, 'beta'), true);
    assert.equal(f.writes.length, 0);
  }
});

test('a credential-free dry run cannot be published', async () => {
  const plan = await prepareImage(null, { version: '1.2.3-beta.2', commit });
  assert.deepEqual(plan.aliases, { beta: null });
  assert.equal(plan.registryChecked, false);
  const f = fixture();
  await assert.rejects(
    publishImage(f.registry, plan, f.platforms),
    /Invalid release plan/,
  );
});

test('publishes both platforms under one immutable version before moving latest; retry is a no-op', async () => {
  const f = fixture();
  const plan = await f.prepare();
  const digest = await publishImage(f.registry, plan, f.platforms);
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
  assert.equal(f.tags.get('latest'), digest);
  assert.equal(await publishImage(f.registry, plan, f.platforms), digest);
  assert.equal(f.writes.length, 2);
});

test('resumes a partial publication and a successful write whose response was lost', async () => {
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
      publishImage(f.registry, plan, f.platforms),
      /network/,
    );
    f.registry.put = put;
    await publishImage(f.registry, plan, f.platforms);
    assert.equal(f.writes.filter((write) => write.tag === '1.2.3').length, 1);
    assert.equal(f.tags.get('1.2.3'), f.tags.get('latest'));
  }
});

test('a conflicting immutable version or advanced alias stops publication before any writes', async () => {
  for (const tag of ['1.2.3', 'latest']) {
    const f = fixture();
    const plan = await f.prepare();
    f.tags.set(tag, hash('newer'));
    await assert.rejects(
      publishImage(f.registry, plan, f.platforms),
      /Refusing to overwrite/,
    );
    assert.equal(f.writes.length, 0);
  }
});

test('rechecks alias changes during publication and refuses a stale retry', async () => {
  const f = fixture();
  const plan = await f.prepare();
  const put = f.registry.put;
  f.registry.put = async (...args) => {
    await put(...args);
    f.tags.set('latest', hash('newer'));
  };
  await assert.rejects(
    publishImage(f.registry, plan, f.platforms),
    /Refusing to overwrite/,
  );
  assert.deepEqual(
    f.writes.map((write) => write.tag),
    ['1.2.3'],
  );
  f.registry.put = put;
  await assert.rejects(
    publishImage(f.registry, plan, f.platforms),
    /Refusing to overwrite/,
  );
});

test('rejects missing, duplicate, malformed and mismatched platform records before writing', async () => {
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
      p[0].architecture = 'x64';
    },
  ]) {
    const f = fixture();
    change(f.platforms);
    await assert.rejects(
      publishImage(f.registry, await f.prepare(), f.platforms),
    );
    assert.equal(f.writes.length, 0);
  }
});

test('rejects forged release plans and fails closed on registry errors', async () => {
  for (const change of [
    (p) => {
      p.repository = 'nocobase/studio';
    },
    (p) => {
      p.channel = 'beta';
    },
    (p) => {
      p.commit = 'main';
    },
    (p) => {
      p.aliases.evil = null;
    },
    (p) => {
      p.aliases.latest = 'invalid';
    },
    (p) => {
      p.aliases = {};
    },
  ]) {
    const f = fixture();
    const plan = await f.prepare();
    change(plan);
    await assert.rejects(publishImage(f.registry, plan, f.platforms));
    assert.equal(f.writes.length, 0);
  }
  const f = fixture();
  f.registry.digest = async () => {
    throw new Error('HTTP 403');
  };
  await assert.rejects(f.prepare(), /HTTP 403/);
  assert.equal(f.writes.length, 0);
});
