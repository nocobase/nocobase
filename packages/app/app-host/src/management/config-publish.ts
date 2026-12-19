/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * The record of an App's configuration published since its deployment, in `<appRevisionsDir>/<appId>/config-published.json`.
 *
 * A publish replaces the deployment's configuration file in place (`config.<deployment revision>.yml`), so the file
 * name keeps the deployment's revision while its content is the published one; this record says which. A restarted
 * Host that is given the same deployment again keeps the published file rather than writing the deployment's content
 * over it, as long as the file still matches the record. A deployment of another revision replaces both.
 */
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { HostConfigIssue, HostConfigShadowedPath } from './types.ts';

export const CONFIG_PUBLISHED_FILE = 'config-published.json';
/** How many earlier versions of a published configuration file are kept beside it. */
export const CONFIG_BACKUPS_KEPT = 3;

export interface PublishedConfigRecord {
  readonly formatVersion: 1;
  /**
   * The logical revision the file holds: the control plane's, or for a publish that named none, the one the App had
   * before it (so a later, older revision is still refused). Absent only in a record written before it was kept.
   */
  readonly revision?: string;
  readonly sha256: string;
  readonly configPath: string;
  readonly publishedAt: string;
  /** The deployment revision the file is named after, which a publish never changes. */
  readonly baseSpecRevision: string;
}

const REVISION = /^[a-zA-Z0-9_-]{1,128}$/;

/** A revision is a file-name part: letters, digits, `_` and `-`. */
export function isConfigRevision(revision: unknown): revision is string {
  return typeof revision === 'string' && REVISION.test(revision);
}

export function assertConfigRevision(revision: string): void {
  if (!isConfigRevision(revision))
    throw new Error('Invalid configuration revision');
}

/**
 * Orders configuration revisions. The control plane counts them in whole numbers, compared as numbers. A deployment
 * that names no revision falls back to its id (such as `dep-1` or a UUID), which no counter follows: any whole number
 * is newer than such an id, so the first counted publish after it is accepted. Two ids that are not numbers compare as
 * strings, which keeps sortable ids (zero-padded or time-ordered) in order.
 */
export function compareRevisions(left: string, right: string): number {
  const leftCounted = /^\d+$/.test(left);
  const rightCounted = /^\d+$/.test(right);
  if (leftCounted && rightCounted) {
    const a = BigInt(left);
    const b = BigInt(right);
    return a === b ? 0 : a < b ? -1 : 1;
  }
  if (leftCounted !== rightCounted) return leftCounted ? 1 : -1;
  return left === right ? 0 : left < right ? -1 : 1;
}

export function sha256(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

function recordPath(deploymentsDir: string, appId: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(appId)) throw new Error('Invalid app ID');
  return path.join(deploymentsDir, appId, CONFIG_PUBLISHED_FILE);
}

export async function readPublishedRecord(
  deploymentsDir: string,
  appId: string,
): Promise<PublishedConfigRecord | null> {
  try {
    const value = JSON.parse(
      await readFile(recordPath(deploymentsDir, appId), 'utf8'),
    ) as Partial<PublishedConfigRecord>;
    // Revisions are compared and named in file names: a record whose revisions are not revisions is not trusted.
    return value.formatVersion === 1 &&
      typeof value.sha256 === 'string' &&
      typeof value.configPath === 'string' &&
      isConfigRevision(value.baseSpecRevision) &&
      (value.revision === undefined || isConfigRevision(value.revision))
      ? (value as PublishedConfigRecord)
      : null;
  } catch {
    return null;
  }
}

/** The record when the file it names still holds what was published, otherwise null. */
export async function currentPublishedRecord(
  deploymentsDir: string,
  appId: string,
  configPath: string,
): Promise<PublishedConfigRecord | null> {
  const record = await readPublishedRecord(deploymentsDir, appId);
  if (!record || record.configPath !== configPath) return null;
  const content = await readFile(configPath).catch(() => null);
  return content && sha256(content) === record.sha256 ? record : null;
}

export async function writePublishedRecord(
  deploymentsDir: string,
  appId: string,
  record: PublishedConfigRecord,
): Promise<void> {
  const target = recordPath(deploymentsDir, appId);
  const temporary = `${target}.${randomUUID()}.tmp`;
  try {
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(temporary, `${JSON.stringify(record)}\n`, { mode: 0o600 });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function removePublishedRecord(
  deploymentsDir: string,
  appId: string,
): Promise<void> {
  await rm(recordPath(deploymentsDir, appId), { force: true });
}

/**
 * What a publish or a status says about an issue: its path and level, never the App's own message. A validator's
 * message is free text that may quote the value it refused (`names the connection "…"`), and nothing the Host answers
 * carries configuration values, so each level has a fixed message.
 */
export const CONFIG_ISSUE_MESSAGES = {
  error: 'The value is not valid',
  warning: 'The value needs attention',
} as const;

export function hostIssues(
  issues: unknown,
  /** The level of an issue that names none. */
  fallback: HostConfigIssue['level'] = 'warning',
): HostConfigIssue[] {
  if (!Array.isArray(issues)) return [];
  return issues.map((issue: { path?: unknown; level?: unknown } | null) => {
    const level =
      issue?.level === 'error' || issue?.level === 'warning'
        ? issue.level
        : fallback;
    return {
      path: typeof issue?.path === 'string' ? issue.path : '',
      message: CONFIG_ISSUE_MESSAGES[level],
      level,
    };
  });
}

/** The paths an App's answer lists, or undefined when it lists none (an App from before the classification). */
export function pathList(value: unknown): string[] | undefined {
  return Array.isArray(value) &&
    value.every((entry) => typeof entry === 'string')
    ? [...value]
    : undefined;
}

/** The shadowed paths an App's preview lists, with nothing but their path, source and variable name. */
export function shadowedPaths(value: unknown): HostConfigShadowedPath[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(
    (entry: { path?: unknown; by?: unknown; variable?: unknown } | null) => {
      if (typeof entry?.path !== 'string') return [];
      const found = shadowedPath(entry.path, {
        source: typeof entry.by === 'string' ? entry.by : '',
        ...(typeof entry.variable === 'string'
          ? { variable: entry.variable }
          : {}),
      });
      return found ? [found] : [];
    },
  );
}

/** The leaf paths of a configuration map: arrays and scalars are leaves. */
export function leafPaths(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value))
    return prefix ? [prefix] : [];
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, child]) => leafPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

export function shadowedPath(
  key: string,
  provenance: { source: string; variable?: string } | undefined,
): HostConfigShadowedPath | null {
  if (provenance?.source !== 'store' && provenance?.source !== 'env')
    return null;
  return {
    path: key,
    by: provenance.source,
    ...(provenance.variable ? { variable: provenance.variable } : {}),
  };
}
