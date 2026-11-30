import { describe, expect, it } from 'vitest';

import {
  detectedTools,
  fullestQuota,
  inRuntimeTab,
  osName,
  runtimeStats,
  sortRuntimes,
  strandedQueue,
  undetectedTools,
} from '../../client/pages/runtimes/model.js';
import {
  runnerDraftOf,
  runnerDraftPatch,
  switchTool,
} from '../../client/pages/runtimes/runner-draft.js';
import type { RunnerListItem } from '../../shared/runners.js';
import { runner } from './fixtures.js';

const item = (
  id: string,
  overrides: Parameters<typeof runner>[1] = {},
): RunnerListItem => ({ ...runner(id, overrides), takesCount: 0 });

describe('runtimes page model', () => {
  it('counts the runtimes not revoked, the runs they hold and the free slots of those taking work', () => {
    const stats = runtimeStats([
      item('a', { slots: 4, activeRuns: 3 }),
      item('b', { slots: 2, paused: true }),
      item('c', { status: 'offline', lastSeenAt: '2026-10-01T08:00:00.000Z' }),
      item('d', { status: 'revoked' }),
    ]);
    expect(stats).toMatchObject({
      online: 2,
      total: 3,
      running: 3,
      idle: 1,
      slots: 4,
    });
    expect(stats.offline.map((runner) => runner.id)).toEqual(['c']);
    expect(stats.runningOn.map((runner) => runner.id)).toEqual(['a']);
  });

  it('splits the tabs by whom a runtime runs work for', () => {
    expect(inRuntimeTab(item('a', { trust: 'team' }), 'team')).toBe(true);
    expect(inRuntimeTab(item('a', { trust: 'team' }), 'personal')).toBe(false);
    expect(inRuntimeTab(item('a'), 'personal')).toBe(true);
    expect(inRuntimeTab(item('a'), 'all')).toBe(true);
  });

  it('takes the installed tools when reported, and what is reported or turned on otherwise', () => {
    expect(
      detectedTools(
        runner('a', {
          installedTools: ['gemini'],
          enabledTools: ['claude'],
          tools: [],
        }),
      ),
    ).toEqual(['gemini']);
    const older = runner('a', {
      enabledTools: ['pi'],
      tools: [
        { kind: 'claude', authenticated: true },
        { kind: 'codex', authenticated: false, status: 'notInstalled' },
      ],
    });
    expect(detectedTools(older)).toEqual(['claude', 'pi']);
    expect(undetectedTools(older)).not.toContain('claude');
    expect(undetectedTools(older)).toContain('codex');
  });

  it('finds the fullest current window of the tools turned on', () => {
    const now = Date.parse('2026-10-01T08:00:00.000Z');
    const usage = (
      tool: 'claude' | 'codex',
      usedPercent: number,
      resetsAt: string | null,
    ) => ({
      tool,
      scope: 'tool' as const,
      target: '',
      window: '5h',
      usedPercent,
      resetsAt,
      observedAt: '2026-10-01T07:00:00.000Z',
    });
    const quota = fullestQuota(
      {
        enabledTools: ['claude', 'codex'],
        quotaUsage: [
          usage('claude', 40, null),
          usage('codex', 99, '2026-10-01T07:59:00.000Z'),
          usage('codex', 70, null),
        ],
      },
      now,
    );
    expect(quota).toMatchObject({ tool: 'codex', usedPercent: 70 });
    expect(
      fullestQuota(
        { enabledTools: ['claude'], quotaUsage: [usage('codex', 70, null)] },
        now,
      ),
    ).toBeNull();
  });

  it('saves only what changed in the sheet, and refuses a wrong concurrency or limit', () => {
    const saved = runner('a', {
      name: 'box',
      slots: 2,
      enabledTools: ['claude'],
    });
    const draft = runnerDraftOf(saved);
    expect(runnerDraftPatch(saved, draft)).toEqual({ patch: {} });
    expect(
      runnerDraftPatch(saved, {
        ...draft,
        name: ' studio ',
        enabled: switchTool(draft.enabled, 'codex', true),
      }),
    ).toEqual({ patch: { name: 'studio', enabledTools: ['claude', 'codex'] } });
    expect(
      runnerDraftPatch(saved, {
        ...draft,
        slots: '65',
        toolSlots: { claude: '0' },
      }),
    ).toEqual({
      errors: { slots: true, toolSlots: true },
    });
  });

  it('orders online runtimes before offline and revoked ones, by name within each', () => {
    const sorted = sortRuntimes([
      item('x', { name: 'zeta', status: 'revoked' }),
      item('y', { name: 'build-01', status: 'offline' }),
      item('z', { name: 'zhou-mbp' }),
      item('w', { name: 'build-02' }),
    ]);
    expect(sorted.map((runner) => runner.name)).toEqual([
      'build-02',
      'zhou-mbp',
      'build-01',
      'zeta',
    ]);
  });

  it('writes operating systems as people do', () => {
    expect(osName('darwin')).toBe('macOS');
    expect(osName('linux')).toBe('Linux');
    expect(osName('plan9')).toBe('plan9');
  });

  it('finds the queue an offline runtime holds up only when no runtime taking work has its tool', () => {
    const offline = item('off', { status: 'offline', enabledTools: ['codex'] });
    const online = item('on', { enabledTools: ['claude'] });
    expect(strandedQueue([online, offline], ['codex', 'codex'])).toMatchObject({
      tool: 'codex',
      count: 2,
      runner: { id: 'off' },
    });
    expect(strandedQueue([online, offline], ['codex', 'claude'])).toBeNull();
    expect(strandedQueue([online, offline], [null])).toBeNull();
    expect(strandedQueue([online, offline], [])).toBeNull();
    expect(
      strandedQueue(
        [item('on2', { enabledTools: ['codex'] }), offline],
        ['codex'],
      ),
    ).toBeNull();
    expect(
      strandedQueue(
        [item('p', { enabledTools: ['codex'], paused: true }), offline],
        ['codex'],
      ),
    ).toMatchObject({ runner: { id: 'off' } });
  });
});
