import { expect, test, vi } from 'vitest';
import { sampleNodeResources } from '../src/resources.js';

vi.mock('@nocobase/app-host/management', () => ({
  sampleNodeMemory: () => ({ totalBytes: 4096, availableBytes: 3072 }),
}));

test('reports the same memory budget as Host admission', async () => {
  const reading = await sampleNodeResources(process.cwd());
  expect(reading.memory).toEqual({ totalBytes: 4096, availableBytes: 3072 });
});
