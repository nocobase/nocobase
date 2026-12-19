// @vitest-environment node
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it, vi } from 'vitest';

import cliPlugin from '../cli/index.ts';
import ScheduleSync from '../cli/sync.ts';

/** `scheduler sync` bound to a stand-in application, to show it no longer loads or starts one. */
function bindSync() {
  const createApp = vi.fn();
  const loadRuntime = vi.fn();
  const Sync = bindAppCommand(ScheduleSync, {
    id: 'scheduler:sync',
    rootDir: import.meta.dirname,
    loadRuntime,
    createApp,
  });
  return { Sync, createApp, loadRuntime };
}

describe('scheduler sync (deprecated)', () => {
  it('stays under the scheduler topic so existing scripts keep working', () => {
    expect(cliPlugin).toMatchObject({
      topic: 'scheduler',
      commands: { sync: ScheduleSync },
    });
    expect(ScheduleSync.summary).toMatch(/^Deprecated/);
  });

  it('says schedules synchronize on their own and changes nothing, with or without --finalize', async () => {
    const { Sync, createApp, loadRuntime } = bindSync();

    const run = await runAppCommand(Sync, ['--finalize', '--json']);

    expect(run.json()).toEqual({
      schemaVersion: 1,
      ok: true,
      command: 'scheduler sync',
      status: 'success',
      result: { deprecated: true },
      warnings: [],
    });
    expect(createApp).not.toHaveBeenCalled();
    expect(loadRuntime).not.toHaveBeenCalled();
  });
});
