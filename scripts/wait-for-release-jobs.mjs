// Let a job of v3-release.yml that started early wait for jobs of the same run it depends on, and read what they announced.
//
// Usage, with GH_TOKEN allowed to read actions and checks:
//   node wait-for-release-jobs.mjs checks --job 'Test Pro with this release (build)' --job ... --timeout-minutes 125
//   node wait-for-release-jobs.mjs release --job 'Publish beta' --tag <release tag> --source <release commit> --timeout-minutes 120
//
// A job that needs another one cannot start before it ends, and one that does not cannot read its outputs. pro-candidate prepares the candidate while the Pro checks run, and pro-release builds it while the open-source packages are published, so both wait here before they write anything, and the jobs they wait for announce their result as a notice annotation, in JSON, in a step that runs only once everything else in them passed.
//
// `checks` requires every named Pro check to succeed and writes the Pro commit, its versioned tree and the release tags it lacked (`sha`, `tree`, `unmerged_tags`) to GITHUB_OUTPUT. A leg that checked all of Pro on its own, on a re-run after Pro develop moved, decides alone; otherwise every leg must have checked the same commit and tree.
//
// `release` requires the job that publishes the open-source packages to succeed for exactly this tag and commit, and writes the commit that merged it back (`merge_sha`). When that job failed, was cancelled or was skipped, it writes `aborted=true` and fails, so nothing of Pro is published.
//
// Only the current attempt's record of a job counts. "Re-run failed jobs" lists every job in the new attempt, a job it does not re-run as a copy of its earlier record, so a failure or a success of an earlier attempt is never mistaken for the job that is running again.
import fs from 'node:fs';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';

import { announcements, listJobs } from './wait-for-pro-checks.mjs';

export const checkAnnotationTitle = 'Pro check result';
export const releaseAnnotationTitle = 'Open-source release published';

const shaPattern = /^[0-9a-f]{40}$/u;

export class JobNotSuccessful extends Error {}

// GitHub leaves the expressions in the name of a job it skipped, such as "Publish ${{ needs.prepare.outputs.channel }}".
function isNamed(job, name) {
  if (job.name === name) return true;
  const parts = job.name.split(/\$\{\{.*?\}\}/u);
  return (
    parts.length > 1 &&
    new RegExp(
      `^${parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('.+')}$`,
      'u',
    ).test(name)
  );
}

// Wait until every job in `names` succeeded in this attempt; resolves to each one's record and announcement.
export async function waitForJobs({
  names,
  title,
  api = process.env.GITHUB_API_URL ?? 'https://api.github.com',
  token = process.env.GH_TOKEN,
  repository = process.env.GITHUB_REPOSITORY,
  runId = process.env.GITHUB_RUN_ID,
  runAttempt = Number(process.env.GITHUB_RUN_ATTEMPT),
  intervalSeconds = 15,
  timeoutSeconds = 3600,
}) {
  if (names.length === 0) throw new Error('Name at least one --job');
  for (const [name, value] of Object.entries({
    token,
    repository,
    runId,
    runAttempt,
  })) {
    if (!value) throw new Error(`Missing ${name}`);
  }
  const context = { api, token, repository, runId };
  const deadline = Date.now() + timeoutSeconds * 1000;
  const results = new Map();
  const silent = new Map();
  let failedRequests = 0;
  let reported = '';
  for (;;) {
    const waiting = [];
    try {
      const jobs = await listJobs(context);
      for (const name of names.filter((name) => !results.has(name))) {
        const records = jobs.filter((job) => isNamed(job, name));
        const job = records
          .filter(({ run_attempt: attempt }) => attempt === runAttempt)
          .sort((a, b) => a.id - b.id)
          .at(-1);
        if (job?.status !== 'completed') {
          waiting.push(`${name} (${job?.status ?? 'not started'})`);
          continue;
        }
        if (job.conclusion !== 'success') {
          throw new JobNotSuccessful(
            `${name} finished as ${job.conclusion} (${job.html_url})`,
          );
        }
        const [message, ...others] = await announcements(
          context,
          records,
          job,
          title,
        );
        if (message === undefined) {
          // The annotations of a job that has just finished may take a moment to appear.
          silent.set(name, (silent.get(name) ?? 0) + 1);
          if (silent.get(name) >= 5) {
            throw new JobNotSuccessful(
              `${name} (${job.html_url}) passed without announcing a "${title}"`,
            );
          }
          waiting.push(`${name} (reading its result)`);
          continue;
        }
        if (others.length > 0) {
          throw new JobNotSuccessful(
            `${name} (${job.html_url}) announced more than one "${title}"`,
          );
        }
        console.log(`${name} passed (${job.html_url}): ${message}`);
        results.set(name, { job, announcement: JSON.parse(message) });
      }
      failedRequests = 0;
    } catch (error) {
      if (error instanceof JobNotSuccessful) throw error;
      // The wait lasts many minutes, so a request GitHub fails to answer must not end the release.
      failedRequests += 1;
      if (failedRequests >= 5) throw error;
      console.log(`Trying again after: ${error.message}`);
      waiting.push('the GitHub API');
    }
    if (waiting.length === 0) return results;
    if (Date.now() > deadline) {
      throw new Error(
        `Gave up after ${timeoutSeconds} seconds waiting for ${waiting.join(', ')}`,
      );
    }
    const status = `Waiting for ${waiting.join(', ')}`;
    if (status !== reported) console.log(status);
    reported = status;
    await sleep(intervalSeconds * 1000);
  }
}

// What the Pro checks tested together: { sha, tree, unmerged_tags }.
export async function waitForProCheckLegs(options) {
  const results = await waitForJobs({
    ...options,
    title: checkAnnotationTitle,
  });
  for (const [name, { announcement }] of results) {
    if (
      !shaPattern.test(announcement.sha ?? '') ||
      !shaPattern.test(announcement.tree ?? '')
    ) {
      throw new Error(`${name} announced no Pro commit and tree`);
    }
  }
  const legs = [...results.values()];
  // The latest one saw the newest Pro develop.
  const alone = legs
    .filter(({ announcement }) => announcement.scope === 'all')
    .sort((a, b) => a.job.completed_at.localeCompare(b.job.completed_at))
    .at(-1);
  if (alone) return alone.announcement;
  const [first] = legs;
  for (const { announcement } of legs) {
    if (
      announcement.sha !== first.announcement.sha ||
      announcement.tree !== first.announcement.tree
    ) {
      const list = [...results]
        .map(
          ([
            name,
            {
              announcement: { sha, tree },
            },
          ]) => `${name}: ${sha} as ${tree}`,
        )
        .join('; ');
      throw new Error(
        `The Pro checks tested different versioned trees (${list}). The registry changed between them, so nothing was published; start a new V3 Release.`,
      );
    }
  }
  return first.announcement;
}

// The commit on the default branch that merged the published release back.
export async function waitForRelease({ tag, source, ...options }) {
  const results = await waitForJobs({
    ...options,
    title: releaseAnnotationTitle,
  });
  const [{ announcement }] = results.values();
  if (announcement.tag !== tag || announcement.source_sha !== source) {
    throw new JobNotSuccessful(
      `The open-source release published ${announcement.tag} at ${announcement.source_sha}, not ${tag} at ${source}`,
    );
  }
  if (!shaPattern.test(announcement.merge_sha ?? '')) {
    throw new JobNotSuccessful(
      `The open-source release announced no merge commit for ${tag}`,
    );
  }
  return announcement.merge_sha;
}

function output(values) {
  if (!process.env.GITHUB_OUTPUT) return;
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    Object.entries(values)
      .map(([name, value]) => `${name}=${value}\n`)
      .join(''),
  );
}

if (import.meta.main) {
  try {
    const { positionals, values } = parseArgs({
      allowPositionals: true,
      options: {
        job: { type: 'string', multiple: true, default: [] },
        tag: { type: 'string' },
        source: { type: 'string' },
        'timeout-minutes': { type: 'string', default: '60' },
      },
    });
    const options = {
      names: values.job,
      timeoutSeconds: Number(values['timeout-minutes']) * 60,
    };
    if (positionals.length === 1 && positionals[0] === 'checks') {
      try {
        const { sha, tree, unmerged_tags } = await waitForProCheckLegs(options);
        output({ sha, tree, unmerged_tags });
        console.log(`The Pro checks passed on Pro ${sha} as tree ${tree}.`);
      } catch (error) {
        if (!(error instanceof JobNotSuccessful)) throw error;
        throw new Error(`${error.message}, so nothing was published.`, {
          cause: error,
        });
      }
    } else if (
      positionals.length === 1 &&
      positionals[0] === 'release' &&
      values.job.length === 1 &&
      values.tag &&
      values.source
    ) {
      try {
        const mergeSha = await waitForRelease({
          ...options,
          tag: values.tag,
          source: values.source,
        });
        output({ merge_sha: mergeSha });
        console.log(`${values.tag} is published and merged as ${mergeSha}.`);
      } catch (error) {
        if (!(error instanceof JobNotSuccessful)) throw error;
        output({ aborted: 'true' });
        throw new Error(
          `${error.message}, so Pro was not published. Fix the open-source release, then use "Re-run failed jobs": this job runs again with it.`,
          { cause: error },
        );
      }
    } else {
      throw new Error(
        'Usage: wait-for-release-jobs.mjs checks --job <name>... | release --job <name> --tag <tag> --source <sha>',
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    for (const line of message.split('\n')) console.log(`::error::${line}`);
    process.exitCode = 1;
  }
}
