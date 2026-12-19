import { mkdtempSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJobExecutorService } from './create.js';
import type { ManagedJobExecutorService } from './service.js';
import type { JobsLogger } from './types.js';

export function createTestJobExecutorService(
  options: {
    readonly logger?: JobsLogger;
    readonly attempts?: number;
    readonly concurrency?: number;
  } = {},
): { service: ManagedJobExecutorService; cleanup: () => Promise<void> } {
  const storagePath = mkdtempSync(join(tmpdir(), 'nocobase-jobs-'));
  const { logger, ...settings } = options;
  const service = createJobExecutorService(
    {
      default: 'memory',
      backends: { memory: { adapter: 'memory', ...settings } },
    },
    { appName: 'test', storagePath, ...(logger ? { logger } : {}) },
  );
  return {
    service,
    async cleanup() {
      try {
        await service.shutdown();
      } finally {
        await rm(storagePath, { force: true, recursive: true });
      }
    },
  };
}
