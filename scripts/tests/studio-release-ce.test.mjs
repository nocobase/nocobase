import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import test from 'node:test';
import {
  BUDGET,
  copy,
  digestOf,
  publicRegistries,
  publishCommunity,
} from '../studio-release-ce.mjs';

const version = '1.0.0-beta.82';
const repository = 'nocobase/studio-ce';
const old = 'sha256:' + 'a'.repeat(64);
const digest = 'sha256:' + 'b'.repeat(64);
const plan = {
  version,
  images: [{ edition: 'studio-ce', repository, aliases: { beta: old } }],
};

for (const host of publicRegistries) {
  test(
    host + ' copies only CE, resumes a partial run and protects existing tags',
    () => {
      const ref = (tag) => host + '/' + repository + ':' + tag;
      const tags = new Map([[ref('beta'), old]]);
      const writes = [];
      const inspect = (name) => tags.get(name);
      let fail = true;
      function publish(source, target) {
        assert.equal(
          source,
          (target === ref(version) ? 'pkg-v3.nocobase.com' : host) +
            '/' +
            repository +
            '@' +
            digest,
        );
        if (target === ref('beta') && fail) throw new Error('interrupted');
        writes.push(target);
        tags.set(target, digest);
      }
      const run = () => publishCommunity(host, plan, digest, inspect, publish);
      assert.throws(run, /interrupted/);
      fail = false;
      run();
      run();
      assert.deepEqual(writes, [ref(version), ref('beta')]);
      tags.set(ref(version), old);
      assert.throws(run, /Conflicting/);
      tags.delete(ref(version));
      tags.set(ref('beta'), 'changed');
      assert.throws(run, /Conflicting/);
      assert.equal(tags.has(ref(version)), false);
    },
  );
}
test('both public jobs gate the release and are skipped in a dry run', () => {
  const yaml = readFileSync(
    new URL('../../.github/workflows/v3-studio-release.yml', import.meta.url),
    'utf8',
  );
  const job = yaml.split('\n  public-ce:\n')[1].split('\n  release:\n')[0];
  assert.ok(job.includes('registry: [' + publicRegistries.join(', ') + ']'));
  assert.ok(job.includes('fail-fast: false'));
  assert.ok(job.includes('if: ${{ !inputs.dry_run }}'));
  assert.ok(
    yaml
      .split('\n  release:\n')[1]
      .includes('needs: [prepare, manifest, public-ce]'),
  );
});

test('cross-registry copy stages locally, retries push without re-pulling, and cleans up', () => {
  const calls = [];
  const sleeps = [];
  let stagedDir = null;
  let pushCalls = 0;

  const exec = (cmd, args) => {
    assert.equal(cmd, 'skopeo');
    if (args[0] === 'copy' && args[1] === '--help')
      return '      --image-parallel-copies uint';
    calls.push(args);
    const from = args.at(-2);
    const to = args.at(-1);
    if (to.startsWith('oci:')) {
      stagedDir = to.slice('oci:'.length);
      assert.equal(existsSync(stagedDir), true);
      assert.equal(args.includes('--image-parallel-copies'), false);
    }
    if (from.startsWith('oci:')) {
      pushCalls += 1;
      assert.equal(from, 'oci:' + stagedDir);
      assert.equal(args.includes('--image-parallel-copies'), true);
      if (pushCalls === 1) throw new Error('context deadline exceeded');
    }
    return '';
  };

  copy(
    'pkg-v3.nocobase.com/' + repository + '@' + digest,
    'registry.cn-shanghai.aliyuncs.com/' + repository + ':' + version,
    { exec, sleep: (ms) => sleeps.push(ms), pushRetryDelayMs: 1000 },
  );

  assert.equal(calls.length, 3);
  assert.ok(calls[0].at(-2).startsWith('docker://pkg-v3.nocobase.com/'));
  assert.ok(calls[0].at(-1).startsWith('oci:'));
  assert.equal(calls[1].at(-2), calls[0].at(-1));
  assert.equal(calls[2].at(-2), calls[0].at(-1));
  assert.deepEqual(sleeps, [1000]);
  assert.equal(existsSync(dirname(stagedDir)), false);

  // Temp directory is also removed when every push attempt fails, and unsupported
  // skopeo versions omit --image-parallel-copies.
  let failedStageDir = null;
  assert.throws(
    () =>
      copy(
        'pkg-v3.nocobase.com/' + repository + '@' + digest,
        'registry.cn-shanghai.aliyuncs.com/' + repository + ':' + version,
        {
          pushAttempts: 2,
          pushRetryDelayMs: 0,
          sleep: () => {},
          exec: (_cmd, args) => {
            if (args[0] === 'copy' && args[1] === '--help') return 'no flag';
            const from = args.at(-2);
            const to = args.at(-1);
            if (to.startsWith('oci:')) {
              failedStageDir = to.slice('oci:'.length);
              return '';
            }
            assert.equal(args.includes('--image-parallel-copies'), false);
            assert.equal(from, 'oci:' + failedStageDir);
            throw new Error('stalled');
          },
        },
      ),
    /stalled/,
  );
  assert.equal(existsSync(dirname(failedStageDir)), false);
});

test('same-registry copy skips local staging and retries transient errors', () => {
  const calls = [];
  let failedOnce = false;
  copy(
    'registry.cn-shanghai.aliyuncs.com/' + repository + '@' + digest,
    'registry.cn-shanghai.aliyuncs.com/' + repository + ':beta',
    {
      parallelCopies: 2,
      retryDelayMs: 0,
      sleep: () => {},
      exec: (_cmd, args) => {
        calls.push(args);
        if (!failedOnce) {
          failedOnce = true;
          throw new Error('EOF');
        }
        return '';
      },
    },
  );
  assert.equal(calls.length, 2);
  for (const args of calls) {
    assert.ok(
      args.at(-2).startsWith('docker://registry.cn-shanghai.aliyuncs.com/'),
    );
    assert.ok(
      args.at(-1).startsWith('docker://registry.cn-shanghai.aliyuncs.com/'),
    );
    assert.equal(args.includes('--image-parallel-copies'), false);
  }
});

test('digestOf returns null immediately on missing tags and retries transient failures', () => {
  let missingCalls = 0;
  const missing = digestOf(
    'registry.cn-shanghai.aliyuncs.com/' + repository + ':' + version,
    false,
    {
      delayMs: 0,
      sleep: () => {},
      exec: () => {
        missingCalls += 1;
        const err = new Error('not found');
        err.stderr = 'FATA[0001] reading manifest: manifest unknown';
        throw err;
      },
    },
  );
  assert.equal(missing, null);
  assert.equal(missingCalls, 1);

  const raw = Buffer.from('{"schemaVersion":2}');
  const expected = 'sha256:' + createHash('sha256').update(raw).digest('hex');
  let transientCalls = 0;
  const resolved = digestOf(
    'registry.cn-shanghai.aliyuncs.com/' + repository + ':' + version,
    true,
    {
      delayMs: 0,
      sleep: () => {},
      exec: (_cmd, args) => {
        transientCalls += 1;
        assert.ok(args.includes('--command-timeout'));
        assert.ok(args.includes('--no-creds'));
        if (transientCalls === 1) throw new Error('i/o timeout');
        return raw;
      },
    },
  );
  assert.equal(resolved, expected);
  assert.equal(transientCalls, 2);
});

test('worst-case retry budget fits inside the public-ce workflow job timeout', () => {
  const yaml = readFileSync(
    new URL('../../.github/workflows/v3-studio-release.yml', import.meta.url),
    'utf8',
  );
  const job = yaml.split('\n  public-ce:\n')[1].split('\n  release:\n')[0];
  const match = job.match(/^\s+timeout-minutes:\s*(\d+)/m);
  assert.ok(match, 'public-ce job must declare timeout-minutes');
  const jobTimeoutSeconds = Number(match[1]) * 60;

  const graceSeconds = BUDGET.timeoutGraceMs / 1000;
  const retryDelaySeconds = BUDGET.retryDelayMs / 1000;
  const pushDelaySeconds = BUDGET.pushRetryDelayMs / 1000;
  const phase = (attempts, timeoutSeconds, delaySeconds) =>
    attempts * (timeoutSeconds + graceSeconds) + (attempts - 1) * delaySeconds;

  const maxTargets = 3; // version tag + up to two aliases (beta, latest)
  const crossRegistryCopy =
    phase(BUDGET.pullAttempts, BUDGET.pullTimeoutSeconds, retryDelaySeconds) +
    phase(BUDGET.pushAttempts, BUDGET.pushTimeoutSeconds, pushDelaySeconds);
  const aliasCopies =
    (maxTargets - 1) *
    phase(
      BUDGET.sameRegistryAttempts,
      BUDGET.sameRegistryTimeoutSeconds,
      retryDelaySeconds,
    );
  const inspects =
    maxTargets *
    3 *
    phase(
      BUDGET.inspectAttempts,
      BUDGET.inspectTimeoutSeconds,
      retryDelaySeconds,
    );
  const setupHeadroomSeconds = 300;

  assert.ok(
    crossRegistryCopy + aliasCopies + inspects + setupHeadroomSeconds <=
      jobTimeoutSeconds,
    `Worst-case publish budget (${crossRegistryCopy + aliasCopies + inspects}s + ${setupHeadroomSeconds}s setup) exceeds public-ce timeout-minutes (${jobTimeoutSeconds}s)`,
  );
});
