import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  createReadStream,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export const repository = 'nocobase/finder-smart-lab';
export const packageName = '@nocobase/finder-smart-lab';

export function releasePlan(version) {
  const match =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(
      version,
    );
  if (!match || match[4]?.split('.').some((part) => /^0\d+$/.test(part)))
    throw new Error(
      'The source package version must be semver without build metadata.',
    );
  let next;
  if (match[4]) {
    const parts = match[4].split('.');
    if (!/^\d+$/.test(parts.at(-1)))
      throw new Error('The prerelease version must end in a number.');
    parts[parts.length - 1] = String(BigInt(parts.at(-1)) + 1n);
    next = `${match[1]}.${match[2]}.${match[3]}-${parts.join('.')}`;
  } else next = `${match[1]}.${match[2]}.${BigInt(match[3]) + 1n}`;
  return {
    version,
    next,
    tag: `v${version}`,
    bump_branch: `release/multi-tenant-sub-app-${next}`,
  };
}

export function serverUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('The target server must be an absolute HTTP(S) URL.');
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error(
      'The target server must be a base URL without credentials, query or fragment.',
    );
  return url.href.replace(/\/+$/, '');
}

export function githubClient(token, fetcher = fetch) {
  if (!token)
    throw new Error('A source repository GitHub App token is required.');
  return async (route, method = 'GET', body, optional = false) => {
    let response;
    try {
      response = await fetcher(
        `https://api.github.com/repos/${repository}/${route}`,
        {
          method,
          redirect: 'error',
          signal: AbortSignal.timeout(30_000),
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'Content-Type': 'application/json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
          body: body ? JSON.stringify(body) : undefined,
        },
      );
    } catch {
      throw new Error(
        `GitHub ${method} ${route} response unknown; inspect the resource before retrying.`,
      );
    }
    if (optional && response.status === 404) return null;
    if (!response.ok)
      throw new Error(
        `GitHub ${method} ${route} failed (HTTP ${response.status}). Published artifacts and tags are retained.`,
      );
    if (response.status === 204) return null;
    try {
      return await response.json();
    } catch {
      throw new Error(
        `GitHub ${method} ${route} returned unreadable JSON; inspect the resource before retrying.`,
      );
    }
  };
}

export async function prepare(env, api) {
  const dryRun = env.DRY_RUN === 'true';
  if (env.SOURCE_REF && (!dryRun || !/^[a-f0-9]{40}$/.test(env.SOURCE_REF)))
    throw new Error(
      'source_ref requires dry_run and a full lowercase commit SHA.',
    );
  const server = serverUrl(env.NB_DEPLOY_SERVER);
  const source = await api(`commits/${env.SOURCE_REF || 'main'}`);
  if (!/^[a-f0-9]{40}$/.test(source.sha))
    throw new Error('GitHub returned an invalid source SHA.');
  const file = await api(`contents/package.json?ref=${source.sha}`);
  const metadata = JSON.parse(
    Buffer.from(file.content, 'base64').toString('utf8'),
  );
  if (
    metadata.name !== packageName ||
    !metadata.scripts?.build ||
    !metadata.scripts?.['check:portal-archive']
  )
    throw new Error(
      'The source does not match the child application build contract.',
    );
  const plan = {
    ...releasePlan(metadata.version),
    commit: source.sha,
    server,
    repository,
    dryRun,
  };
  if (!env.SOURCE_REF) {
    if (await api(`git/ref/tags/${plan.tag}`, 'GET', undefined, true))
      throw new Error(
        `Tag ${plan.tag} already exists. Complete the previous release before starting another.`,
      );
    if (await api(`git/ref/heads/${plan.bump_branch}`, 'GET', undefined, true))
      throw new Error(
        `Branch ${plan.bump_branch} already exists. Resolve its version PR first.`,
      );
  }
  return plan;
}

export function runCommand(args, json = false) {
  const result = spawnSync('pnpm', ['--silent', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', json ? 'pipe' : 'inherit', 'inherit'],
    maxBuffer: 16 * 1024 * 1024,
  });
  let answer;
  if (json) {
    try {
      answer = JSON.parse(result.stdout);
    } catch {
      const error = new Error(
        'Deployment CLI returned unreadable JSON. Inspect the platform before retrying an upload.',
      );
      error.exitCode = args[3] === 'upload' ? 6 : result.status || 1;
      throw error;
    }
  }
  if (result.error || result.status !== 0 || (json && answer?.ok !== true)) {
    const error = new Error(
      answer?.error?.code || 'Application build or deployment command failed.',
    );
    error.exitCode = result.status || 1;
    throw error;
  }
  return answer;
}

export async function artifact(env, run = runCommand) {
  if (!env.NB_DEPLOY_API_KEY)
    throw new Error(
      'Configure MULTI_TENANT_SUB_APP_DEPLOY_API_KEY on nocobase/nocobase.',
    );
  if (existsSync('deploy.yml'))
    throw new Error('Release CI must not inherit a local deploy.yml.');
  if (env.TARGET_NODE && !env.TARGET_PLATFORM)
    throw new Error(
      'target_node requires target_platform with this deployment CLI.',
    );
  const metadata = JSON.parse(readFileSync('package.json', 'utf8'));
  if (metadata.name !== packageName || metadata.version !== env.VERSION)
    throw new Error('The checked-out package does not match the release plan.');
  const commit = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });
  if (commit.status !== 0 || commit.stdout.trim() !== env.COMMIT)
    throw new Error('The checkout is not the pinned release commit.');
  const report = {
    repository,
    commit: env.COMMIT,
    version: env.VERSION,
    server: serverUrl(env.NB_DEPLOY_SERVER),
    dryRun: env.DRY_RUN === 'true',
    status: 'building',
  };
  const reportFile = path.join(
    env.RUNNER_TEMP,
    'multi-tenant-sub-app-release.json',
  );
  try {
    const build = ['nocobase', 'deploy', 'artifact', 'build', '--json'];
    if (env.TARGET_PLATFORM) build.push('--platform', env.TARGET_PLATFORM);
    if (env.TARGET_NODE) build.push('--node', env.TARGET_NODE);
    run(build, true);
    const archive = 'storage/exports/dist.tar.gz';
    run(['check:portal-archive', archive]);
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(archive)) hash.update(chunk);
    report.sha256 = hash.digest('hex');
    report.buildTarget = JSON.parse(
      readFileSync('dist/package.json', 'utf8'),
    ).nocobase?.buildTarget;
    if (report.dryRun) report.status = 'built';
    else {
      report.status = 'uploading';
      writeFileSync(reportFile, JSON.stringify(report, null, 2));
      // Never automatically retry a write with a fresh deployment receipt.
      run(
        [
          'nocobase',
          'deploy',
          'artifact',
          'upload',
          '--archive',
          archive,
          '--version',
          env.VERSION,
          '--yes',
          '--json',
        ],
        true,
      );
      report.status = 'uploaded';
    }
    return report;
  } catch (error) {
    report.status = error.exitCode === 6 ? 'unknown' : 'failed';
    throw error;
  } finally {
    writeFileSync(reportFile, `${JSON.stringify(report, null, 2)}\n`);
  }
}

export async function finalize(env, api, checkpoint = () => {}, sleep = delay) {
  if (env.DRY_RUN !== 'false' || env.UPLOAD_STATUS !== 'uploaded')
    throw new Error(
      'Git tagging requires a confirmed upload from a real release.',
    );
  if (
    !/^[a-f0-9]{40}$/.test(env.COMMIT) ||
    !/^[a-f0-9]{64}$/.test(env.ARCHIVE_SHA256)
  )
    throw new Error('Missing pinned commit or archive checksum.');
  const plan = releasePlan(env.VERSION);
  const report = {
    ...plan,
    repository,
    commit: env.COMMIT,
    server: serverUrl(env.NB_DEPLOY_SERVER),
    sha256: env.ARCHIVE_SHA256,
    uploaded: true,
    stage: 'tag',
  };
  const mark = () => checkpoint({ ...report });
  mark();
  const tag = await api(`git/ref/tags/${plan.tag}`, 'GET', undefined, true);
  if (tag) {
    if (tag.object?.sha !== env.COMMIT || tag.object?.type !== 'commit')
      throw new Error(
        'The existing release tag does not match the built commit.',
      );
  } else
    await api('git/refs', 'POST', {
      ref: `refs/tags/${plan.tag}`,
      sha: env.COMMIT,
    });
  report.tagged = true;
  report.stage = 'version-bump';
  mark();
  let failure;
  try {
    const file = await api(`contents/package.json?ref=${env.COMMIT}`);
    const metadata = JSON.parse(
      Buffer.from(file.content, 'base64').toString('utf8'),
    );
    if (metadata.version !== env.VERSION || metadata.name !== packageName)
      throw new Error('Source package changed from the release plan.');
    metadata.version = plan.next;
    const original = await api(`git/commits/${env.COMMIT}`);
    const tree = await api('git/trees', 'POST', {
      base_tree: original.tree.sha,
      tree: [
        {
          path: 'package.json',
          mode: '100644',
          type: 'blob',
          content: `${JSON.stringify(metadata, null, 2)}\n`,
        },
      ],
    });
    const title = `chore: bump multi-tenant-sub-app version to ${plan.next} [skip ci]`;
    const commit = await api('git/commits', 'POST', {
      message: title,
      tree: tree.sha,
      parents: [env.COMMIT],
    });
    await api('git/refs', 'POST', {
      ref: `refs/heads/${plan.bump_branch}`,
      sha: commit.sha,
    });
    const pr = await api('pulls', 'POST', {
      title,
      head: plan.bump_branch,
      base: 'main',
      body: `Uploaded ${plan.version} to ${report.server} and tagged ${plan.tag} at ${env.COMMIT}. Advance the source version to ${plan.next}.\n\nRelease run: ${env.RUN_URL}`,
    });
    report.prUrl = pr.html_url;
    report.stage = 'merge';
    mark();
    for (let attempt = 0; attempt < 15; attempt++) {
      const current = await api(`pulls/${pr.number}`);
      if (current.mergeable !== null) break;
      await sleep(2000);
    }
    const merged = await api(`pulls/${pr.number}/merge`, 'PUT', {
      sha: commit.sha,
      merge_method: 'squash',
      commit_title: title,
    });
    if (!merged.merged)
      throw new Error(`The version PR needs manual resolution: ${pr.html_url}`);
    report.merged = true;
    mark();
    try {
      const branch = await api(
        `git/ref/heads/${plan.bump_branch}`,
        'GET',
        undefined,
        true,
      );
      if (branch?.object?.sha === commit.sha)
        await api(`git/refs/heads/${plan.bump_branch}`, 'DELETE');
    } catch {
      report.branchCleanup =
        'failed; remove the merged version branch manually';
    }
  } catch (error) {
    failure = error;
  }
  // As in the platform release, metadata can be completed without republishing the archive.
  report.stage = 'github-release';
  mark();
  try {
    const existing = await api(
      `releases/tags/${plan.tag}`,
      'GET',
      undefined,
      true,
    );
    const release =
      existing ||
      (await api('releases', 'POST', {
        tag_name: plan.tag,
        name: plan.tag,
        prerelease: plan.version.includes('-'),
        body: `Multi-tenant Sub-app ${plan.version} uploaded to ${report.server} as a test version.\n\nSource: ${env.COMMIT}\n\nArchive SHA-256: ${env.ARCHIVE_SHA256}\n\nRelease run: ${env.RUN_URL}\n\nPublish the version in the platform before tenants upgrade.`,
      }));
    report.releaseUrl = release.html_url;
  } catch {
    report.releaseMetadata = 'failed; create the GitHub Release manually';
  }
  report.stage = failure ? 'needs-manual-merge' : 'complete';
  mark();
  if (failure) throw failure;
  return report;
}

function output(values) {
  if (process.env.GITHUB_OUTPUT)
    for (const [key, value] of Object.entries(values))
      if (['string', 'boolean'].includes(typeof value))
        appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}
function summary(value) {
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Multi-tenant Sub-app release\n\n\`\`\`json\n${JSON.stringify(value, null, 2)}\n\`\`\`\n`,
    );
}
async function main() {
  const env = process.env;
  let result;
  switch (process.argv[2]) {
    case 'prepare':
      result = await prepare(env, githubClient(env.GH_TOKEN));
      break;
    case 'artifact':
      result = await artifact(env);
      break;
    case 'finalize': {
      let latest;
      try {
        result = await finalize(env, githubClient(env.GH_TOKEN), (state) => {
          latest = state;
        });
      } finally {
        if (latest) summary(latest);
      }
      break;
    }
    default:
      throw new Error('Use prepare, artifact or finalize.');
  }
  output(result);
  if (process.argv[2] !== 'finalize') summary(result);
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = error.exitCode || 1;
  });
