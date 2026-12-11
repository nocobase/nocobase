import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const publicRegistries = [
  'registry.cn-shanghai.aliyuncs.com',
  'docker.io',
];
const repository = 'nocobase/studio-ce';

export const BUDGET = Object.freeze({
  inspectTimeoutSeconds: 30,
  inspectAttempts: 2,
  pullTimeoutSeconds: 180,
  pullAttempts: 2,
  pushTimeoutSeconds: 300,
  pushAttempts: 3,
  sameRegistryTimeoutSeconds: 60,
  sameRegistryAttempts: 2,
  timeoutGraceMs: 15_000,
  retryDelayMs: 5_000,
  pushRetryDelayMs: 10_000,
});
const SKOPEO_RETRY_TIMES = '3';
const PARALLEL_COPIES = 2;

let cachedParallelCopiesSupport;

function waitSync(ms) {
  if (ms <= 0) return;
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function withRetry(label, attempts, delayMs, run, sleep = waitSync) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return run(attempt);
    } catch (error) {
      lastError = error;
      if (attempt === attempts) break;
      const detail =
        String(error?.stderr || error?.message || error).trim() ||
        'unknown error';
      console.error(
        `${label} failed (attempt ${attempt}/${attempts}): ${detail}. Retrying in ${Math.round(delayMs / 1000)}s...`,
      );
      sleep(delayMs);
    }
  }
  throw lastError;
}

function registryOf(reference) {
  return reference.split('/')[0];
}

function supportsImageParallelCopies(exec = execFileSync) {
  if (exec === execFileSync && cachedParallelCopiesSupport !== undefined)
    return cachedParallelCopiesSupport;
  let supported;
  try {
    const help = exec('skopeo', ['copy', '--help'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
      timeout: 15_000,
    });
    supported = String(help).includes('--image-parallel-copies');
  } catch {
    supported = false;
  }
  if (exec === execFileSync) cachedParallelCopiesSupport = supported;
  return supported;
}

export function digestOf(reference, anonymous = false, options = {}) {
  const {
    exec = execFileSync,
    attempts = BUDGET.inspectAttempts,
    delayMs = BUDGET.retryDelayMs,
    sleep = waitSync,
    timeoutSeconds = BUDGET.inspectTimeoutSeconds,
  } = options;
  return withRetry(
    'Inspect ' + reference,
    attempts,
    delayMs,
    () => {
      try {
        const manifest = exec(
          'skopeo',
          [
            '--command-timeout',
            `${timeoutSeconds}s`,
            'inspect',
            '--raw',
            ...(anonymous ? ['--no-creds'] : []),
            'docker://' + reference,
          ],
          {
            stdio: ['ignore', 'pipe', 'pipe'],
            timeout: timeoutSeconds * 1000 + BUDGET.timeoutGraceMs,
            killSignal: 'SIGKILL',
          },
        );
        return 'sha256:' + createHash('sha256').update(manifest).digest('hex');
      } catch (error) {
        if (
          /manifest unknown|name unknown/i.test(
            String(error?.stderr || error?.message),
          )
        )
          return null;
        throw error;
      }
    },
    sleep,
  );
}

export function copy(source, target, options = {}) {
  const {
    exec = execFileSync,
    sleep = waitSync,
    pullAttempts = BUDGET.pullAttempts,
    pushAttempts = BUDGET.pushAttempts,
    sameRegistryAttempts = BUDGET.sameRegistryAttempts,
    retryDelayMs = BUDGET.retryDelayMs,
    pushRetryDelayMs = BUDGET.pushRetryDelayMs,
    pullTimeoutSeconds = BUDGET.pullTimeoutSeconds,
    pushTimeoutSeconds = BUDGET.pushTimeoutSeconds,
    sameRegistryTimeoutSeconds = BUDGET.sameRegistryTimeoutSeconds,
    parallelCopies = supportsImageParallelCopies(exec) ? PARALLEL_COPIES : null,
  } = options;

  function runCopy(from, to, timeoutSeconds, limitParallel) {
    exec(
      'skopeo',
      [
        '--command-timeout',
        `${timeoutSeconds}s`,
        'copy',
        '--all',
        '--preserve-digests',
        '--retry-times',
        SKOPEO_RETRY_TIMES,
        ...(limitParallel && parallelCopies
          ? ['--image-parallel-copies', String(parallelCopies)]
          : []),
        from,
        to,
      ],
      {
        stdio: 'inherit',
        timeout: timeoutSeconds * 1000 + BUDGET.timeoutGraceMs,
        killSignal: 'SIGKILL',
      },
    );
  }

  if (registryOf(source) === registryOf(target)) {
    withRetry(
      'Copy ' + target,
      sameRegistryAttempts,
      retryDelayMs,
      () =>
        runCopy(
          'docker://' + source,
          'docker://' + target,
          sameRegistryTimeoutSeconds,
          false,
        ),
      sleep,
    );
    return;
  }

  // Stage cross-registry copies through a local OCI layout so slow or stalled
  // uploads to remote mirrors never hold the source stream open and retries
  // resume from disk while skipping blobs already persisted at the destination.
  const dir = mkdtempSync(join(tmpdir(), 'studio-ce-'));
  const stage = join(dir, 'image');
  try {
    withRetry(
      'Pull ' + source,
      pullAttempts,
      retryDelayMs,
      () => {
        rmSync(stage, { recursive: true, force: true });
        mkdirSync(stage, { recursive: true });
        runCopy(
          'docker://' + source,
          'oci:' + stage,
          pullTimeoutSeconds,
          false,
        );
      },
      sleep,
    );
    withRetry(
      'Push ' + target,
      pushAttempts,
      pushRetryDelayMs,
      () =>
        runCopy('oci:' + stage, 'docker://' + target, pushTimeoutSeconds, true),
      sleep,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export function publishCommunity(
  host,
  plan,
  digest,
  inspect = digestOf,
  publish = copy,
) {
  if (!publicRegistries.includes(host)) throw new Error('Unknown CE registry.');
  const image = plan.images.find((entry) => entry.edition === 'studio-ce');
  if (image?.repository !== repository || !/^sha256:[0-9a-f]{64}$/.test(digest))
    throw new Error('Missing Studio CE publication identity.');
  const source = 'pkg-v3.nocobase.com/' + repository + '@' + digest;
  const targets = [plan.version, ...Object.keys(image.aliases)].map((tag) => ({
    reference: host + '/' + repository + ':' + tag,
    prior: tag === plan.version ? null : image.aliases[tag],
  }));
  function check({ reference, prior }) {
    const current = inspect(reference);
    if (current && current !== digest && current !== prior)
      throw new Error('Conflicting public tag: ' + reference);
    return current;
  }
  targets.forEach(check);
  for (const target of targets) {
    if (check(target) !== digest) {
      // Blobs already exist in the destination once its version tag is published.
      const from =
        target === targets[0] ? source : host + '/' + repository + '@' + digest;
      publish(from, target.reference);
    }
    if (inspect(target.reference, true) !== digest)
      throw new Error(
        'Anonymous manifest digest mismatch: ' + target.reference,
      );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  publishCommunity(
    process.env.DESTINATION,
    JSON.parse(process.env.IMAGE_PLAN),
    process.env.CE_DIGEST,
  );
