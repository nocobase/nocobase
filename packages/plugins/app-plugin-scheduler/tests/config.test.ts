import {
  AppConfig,
  AppConfigRevisionConflictError,
} from '@nocobase/app-server/config';
import { describe, expect, it } from 'vitest';

import {
  defineSchedulerConfig,
  readSchedulerSettings,
  readSettingsView,
  updateSchedulerSettings,
} from '../server/config.js';

/** The `scheduler` section as an application declares it, with config.yml and a store kept in memory. */
async function configuration({
  store = true,
  env = {},
  deployed = {},
}: {
  readonly store?: boolean;
  readonly env?: Readonly<Record<string, string>>;
  readonly deployed?: Readonly<Record<string, unknown>>;
} = {}) {
  const config = new AppConfig().load({
    name: 'configuration-file',
    read: async () => ({ kind: 'map', value: { scheduler: deployed } }),
  });
  await config.loadAll();
  config.defineSections(
    new Map([['scheduler', defineSchedulerConfig().rules!]]),
  );
  await config.loadSectionEnvironment(env);
  let snapshot: { revision: string; entries: Record<string, unknown> } = {
    revision: '0',
    entries: {},
  };
  if (store)
    await config.attachStore({
      name: 'memory',
      shared: false,
      supportsSecrets: true,
      read: async () => snapshot,
      write: async (
        changes: readonly {
          readonly op: 'set' | 'unset';
          readonly path: string;
          readonly value?: unknown;
        }[],
        { expectedRevision }: { readonly expectedRevision: string },
      ) => {
        if (expectedRevision !== snapshot.revision)
          throw new AppConfigRevisionConflictError(snapshot.revision);
        const entries = { ...snapshot.entries };
        for (const change of changes)
          if (change.op === 'set') entries[change.path] = change.value;
          else delete entries[change.path];
        snapshot = { revision: String(Number(snapshot.revision) + 1), entries };
        return snapshot;
      },
    } as never);
  return { config, stored: () => snapshot.entries };
}

describe('scheduler settings', () => {
  it('defaults to 90 days and 1000 runs per schedule, and says where each value comes from', async () => {
    const { config } = await configuration({
      deployed: { maxOccurrencesPerSchedule: 2000 },
      env: { SCHEDULER_RETENTION_DAYS: '30' },
    });
    expect(readSchedulerSettings(config)).toEqual({
      retentionDays: 30,
      maxOccurrencesPerSchedule: 2000,
      autoPrune: true,
    });
    const view = readSettingsView(config, true);
    expect(view.retentionDays).toMatchObject({
      value: 30,
      source: 'environment',
      env: 'SCHEDULER_RETENTION_DAYS',
      editable: false,
    });
    expect(view.maxOccurrencesPerSchedule).toMatchObject({
      value: 2000,
      source: 'config',
      editable: true,
    });
    expect(view.autoPrune).toMatchObject({
      editable: false,
      readonlyReason: 'notWritable',
    });
    expect(
      readSettingsView(config, false).maxOccurrencesPerSchedule,
    ).toMatchObject({ editable: false, readonlyReason: 'permission' });
  });

  it('saves over config.yml at the revision read, restores, and refuses a stale revision', async () => {
    const { config, stored } = await configuration();
    const revision = readSettingsView(config, true).revision!;
    const change = await updateSchedulerSettings(
      config,
      { revision, retentionDays: 14, maxOccurrencesPerSchedule: 500 },
      'user-1',
    );
    expect(stored()).toEqual({
      'scheduler.retentionDays': 14,
      'scheduler.maxOccurrencesPerSchedule': 500,
    });
    expect(change.settings.retentionDays).toMatchObject({
      value: 14,
      source: 'store',
      stored: true,
    });
    expect(readSchedulerSettings(config).retentionDays).toBe(14);
    await expect(
      updateSchedulerSettings(config, { revision, retentionDays: 7 }, 'user-1'),
    ).rejects.toBeInstanceOf(AppConfigRevisionConflictError);
    const restored = await updateSchedulerSettings(
      config,
      {
        revision: readSettingsView(config, true).revision!,
        restore: ['retentionDays'],
      },
      'user-1',
    );
    expect(stored()).toEqual({ 'scheduler.maxOccurrencesPerSchedule': 500 });
    expect(restored.settings.retentionDays).toMatchObject({
      value: 90,
      source: 'default',
    });
  });

  it('refuses a value out of range, and a setting both changed and restored', async () => {
    const { config } = await configuration();
    const revision = readSettingsView(config, true).revision!;
    await expect(
      updateSchedulerSettings(
        config,
        { revision, retentionDays: 4000 },
        'user-1',
      ),
    ).rejects.toThrow();
    await expect(
      updateSchedulerSettings(
        config,
        { revision, retentionDays: 10, restore: ['retentionDays'] },
        'user-1',
      ),
    ).rejects.toMatchObject({ reason: 'INVALID_SETTINGS' });
  });

  it('is read-only where the application keeps no configuration store', async () => {
    const { config } = await configuration({ store: false });
    const view = readSettingsView(config, true);
    expect(view.retentionDays).toMatchObject({
      value: 90,
      editable: false,
      readonlyReason: 'storeDisabled',
    });
    await expect(
      updateSchedulerSettings(
        config,
        { revision: '0', retentionDays: 10 },
        'user-1',
      ),
    ).rejects.toMatchObject({ name: 'ConfigStoreError' });
  });

  it('reads defaults when the application declares the section without these settings', () => {
    const config = { get: () => ({ jobs: 'default' }) };
    expect(readSchedulerSettings(config as never)).toEqual({
      retentionDays: 90,
      maxOccurrencesPerSchedule: 1000,
      autoPrune: true,
    });
  });
});
