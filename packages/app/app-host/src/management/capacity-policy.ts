/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { HostCapacityPolicy } from './types.ts';

const policyFile = 'capacity-policy.json';

export function isHostCapacityPolicy(
  value: unknown,
): value is HostCapacityPolicy {
  return (
    typeof value === 'object' &&
    value !== null &&
    'evictIdleOnCapacity' in value &&
    typeof value.evictIdleOnCapacity === 'boolean'
  );
}

export async function readCapacityPolicy(
  directory: string,
): Promise<HostCapacityPolicy | undefined> {
  let content: string;
  try {
    content = await readFile(path.join(directory, policyFile), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
  const value: unknown = JSON.parse(content);
  if (!isHostCapacityPolicy(value))
    throw new Error('Invalid Host capacity policy');
  return value;
}

export async function writeCapacityPolicy(
  directory: string,
  policy: HostCapacityPolicy,
): Promise<void> {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const target = path.join(directory, policyFile);
  const temporary = `${target}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(policy), {
      flag: 'wx',
      mode: 0o600,
    });
    await rename(temporary, target);
  } finally {
    await rm(temporary, { force: true });
  }
}
