// @vitest-environment node
import {
  AppConfigRevisionConflictError,
  type AppConfigAccessor,
  type AppConfigItem,
  type ConfigValidationContext,
} from '@nocobase/app-server/config';
import { describe, expect, it, vi } from 'vitest';

import { validateApiKeysConfig, type ApiKeysConfig } from '../server/config.js';
import { resolveRules } from '../server/rules.js';
import { readRulesView, updateRules } from '../server/rules-settings.js';

/**
 * Validates `value` as if every field it gives came from config.yml, except those in `stored`, and returns what was
 * reported. `deployed` is what config.yml sets under the stored values, by default the fields not stored.
 */
function validate(
  value: ApiKeysConfig,
  stored: readonly string[] = [],
  deployed: ApiKeysConfig = Object.fromEntries(
    Object.entries(value).filter(([path]) => !stored.includes(path)),
  ),
) {
  const issues: string[] = [];
  const context: ConfigValidationContext = {
    error: (path, message) => issues.push(`error ${path}: ${message}`),
    warning: (path, message) => issues.push(`warning ${path}: ${message}`),
    isUserProvided: (path) =>
      value[path as keyof ApiKeysConfig] !== undefined &&
      !stored.includes(path),
    isStored: (path) => stored.includes(path),
    deployed: (path) => deployed[path as keyof ApiKeysConfig],
  };
  validateApiKeysConfig(value, context);
  return issues;
}

describe('apiKeys configuration', () => {
  it('accepts a legacy reminder channel with migration guidance', () => {
    expect(validate({ inboxChannel: 'legacy' })).toEqual([
      expect.stringMatching(/^warning inboxChannel: .*notification\.channels/u),
    ]);
    expect(validate({})).toEqual([]);
  });
  it.each([
    [{ personalMaxDays: 0, idleDisableDays: 0 }, []],
    [{ personalMaxDays: null, idleDisableDays: null }, []],
    [
      { personalMaxDays: 365, personalDefaultDays: 365, idleDisableDays: 8 },
      [],
    ],
    [{ personalMaxDays: 366 }, ['error personalMaxDays']],
    [{ personalMaxDays: -1 }, ['error personalMaxDays']],
    [{ personalDefaultDays: 0 }, ['error personalDefaultDays']],
    [{ idleDisableDays: 1 }, ['error idleDisableDays']],
    [{ idleDisableDays: 7 }, ['error idleDisableDays']],
    [{ allowSameAsMe: 'yes' as never }, ['error allowSameAsMe']],
    [
      { personalMaxDays: 30, personalDefaultDays: 60 },
      ['error personalDefaultDays'],
    ],
    // The former name still applies, with a warning to rename it.
    [{ maxScopedKeyDays: 30 }, ['warning maxScopedKeyDays']],
    [
      { maxScopedKeyDays: 30, personalDefaultDays: 60 },
      ['warning maxScopedKeyDays', 'error personalDefaultDays'],
    ],
    [
      { maxScopedKeyDays: 30, personalMaxDays: 30 },
      ['warning maxScopedKeyDays'],
    ],
    // Both 0 and null mean no limit, so they agree.
    [
      { maxScopedKeyDays: null, personalMaxDays: 0 },
      ['warning maxScopedKeyDays'],
    ],
    [{ maxScopedKeyDays: 30, personalMaxDays: 90 }, ['error maxScopedKeyDays']],
  ] as [ApiKeysConfig, string[]][])('checks %j', (value, expected) => {
    expect(validate(value).map((issue) => issue.split(':')[0])).toEqual(
      expected,
    );
  });

  it('lets a stored longest lifetime win over the former name in config.yml', () => {
    // An earlier version saved "no limit" from the page over `maxScopedKeyDays: 90`; the upgrade stores it as 0.
    expect(
      validate({ maxScopedKeyDays: 90, personalMaxDays: 0 }, [
        'personalMaxDays',
      ]).map((issue) => issue.split(':')[0]),
    ).toEqual(['warning maxScopedKeyDays']);
    expect(
      validate(
        { maxScopedKeyDays: 90, personalMaxDays: 30, personalDefaultDays: 60 },
        ['personalMaxDays', 'personalDefaultDays'],
      ).map((issue) => issue.split(':')[0]),
    ).toEqual(['warning maxScopedKeyDays', 'error personalDefaultDays']);
  });

  it('still refuses two names in config.yml that disagree under a stored value', () => {
    expect(
      validate(
        { maxScopedKeyDays: 90, personalMaxDays: 0 },
        ['personalMaxDays'],
        { maxScopedKeyDays: 90, personalMaxDays: 30 },
      ).map((issue) => issue.split(':')[0]),
    ).toEqual(['error maxScopedKeyDays']);
    // Names that agree in config.yml stay a warning whatever the store saves over them.
    expect(
      validate(
        { maxScopedKeyDays: 90, personalMaxDays: 0 },
        ['personalMaxDays'],
        { maxScopedKeyDays: 90, personalMaxDays: 90 },
      ).map((issue) => issue.split(':')[0]),
    ).toEqual(['warning maxScopedKeyDays']);
  });

  it.each([
    ['personalMaxDays', 366],
    ['personalMaxDays', -1],
    ['maxScopedKeyDays', 366],
    ['maxScopedKeyDays', -1],
  ] as const)(
    'refuses %s: %i in config.yml under a stored longest lifetime',
    (field, days) => {
      // The store's 0 applies, but config.yml stays what restoring returns to and must hold a valid value.
      const deployed = { maxScopedKeyDays: 90, [field]: days };
      expect(
        validate(
          { ...deployed, personalMaxDays: 0 },
          ['personalMaxDays'],
          deployed,
        )
          .map((issue) => issue.split(':')[0])
          .filter((issue) => issue.startsWith('error')),
      ).toEqual([`error ${field}`]);
    },
  );

  it.each([
    ['personalDefaultDays', 366],
    ['personalDefaultDays', -1],
    ['idleDisableDays', 366],
    ['idleDisableDays', 7],
  ] as const)(
    'refuses %s: %i in config.yml under a stored value',
    (field, days) => {
      expect(
        validate({ [field]: 30 }, [field], { [field]: days }).map(
          (issue) => issue.split(':')[0],
        ),
      ).toEqual([`error ${field}`]);
    },
  );

  it('lets an unset default expiry follow a shorter longest-allowed', () => {
    // The default 90 days comes from the code, not from the deployment or the page.
    const issues: string[] = [];
    validateApiKeysConfig(
      { personalMaxDays: 30, personalDefaultDays: 90 },
      {
        error: (path) => issues.push(path),
        warning: (path) => issues.push(path),
        isUserProvided: (path) => path === 'personalMaxDays',
        isStored: () => false,
      },
    );
    expect(issues).toEqual([]);
    expect(
      resolveRules(
        { personalMaxDays: 30, personalDefaultDays: 90 },
        (field) => field === 'personalMaxDays',
      ),
    ).toMatchObject({ personalMaxDays: 30, personalDefaultDays: 30 });
  });

  it.each([
    [
      {},
      { personalMaxDays: null, personalDefaultDays: 90, idleDisableDays: null },
    ],
    [
      { personalMaxDays: 0, idleDisableDays: 0 },
      { personalMaxDays: null, personalDefaultDays: 90, idleDisableDays: null },
    ],
    [
      { personalMaxDays: 60, personalDefaultDays: 30, idleDisableDays: 45 },
      { personalMaxDays: 60, personalDefaultDays: 30, idleDisableDays: 45 },
    ],
    [
      { maxScopedKeyDays: 30 },
      { personalMaxDays: 30, personalDefaultDays: 30 },
    ],
    // A personalMaxDays that was set wins over the former name, 0 included.
    [
      { maxScopedKeyDays: 30, personalMaxDays: 0 },
      { personalMaxDays: null, personalDefaultDays: 90 },
    ],
  ] as [ApiKeysConfig, object][])('reads the rules from %j', (value, rules) => {
    expect(
      resolveRules(value, (field) => value[field] !== undefined),
    ).toMatchObject(rules);
  });
});

/** A configuration reading `section`, where `stored` paths come from the store over `base` (config.yml when given). */
function fakeConfig(
  section: ApiKeysConfig,
  {
    deployment = [],
    stored = {},
  }: {
    deployment?: readonly string[];
    stored?: Partial<Record<keyof ApiKeysConfig, unknown>>;
  },
) {
  const defaults: Record<string, unknown> = {
    allowSameAsMe: false,
    personalMaxDays: 0,
    personalDefaultDays: 90,
    idleDisableDays: 0,
  };
  const sourceOf = (field: string) =>
    field in stored
      ? 'store'
      : deployment.includes(field)
        ? 'deployment'
        : 'defaults';
  const items = Object.keys(defaults).map(
    (field) =>
      ({
        path: `apiKeys.${field}`,
        value: section[field as keyof ApiKeysConfig],
        source: sourceOf(field),
        stored: field in stored,
        editable: true,
        baseValue: deployment.includes(field)
          ? section[field as keyof ApiKeysConfig]
          : defaults[field],
        baseSource: deployment.includes(field)
          ? { source: 'deployment', sourceName: 'config.yml' }
          : { source: 'defaults' },
      }) as unknown as AppConfigItem,
  );
  const merged = { ...defaults, ...section, ...stored };
  return {
    get: (path: string) =>
      path === 'apiKeys'
        ? merged
        : merged[path.replace('apiKeys.', '') as keyof typeof merged],
    provenance: (path: string) => {
      const field = path.replace('apiKeys.', '');
      return field in merged
        ? { source: sourceOf(field), sourceName: 'config.yml' }
        : undefined;
    },
    items: () => items,
    update: vi.fn(),
    reload: vi.fn(async () => ({ changedNamespaces: [] })),
    revisions: () => ({ store: '1', deployment: 'd', env: 'e' }),
    status: () => ({ store: { name: 'database', shared: true } }),
    isStored: (path: string) => path.replace('apiKeys.', '') in stored,
    layers: () => ({ defaults: { apiKeys: defaults }, overrides: {} }),
  } as unknown as AppConfigAccessor & {
    update: ReturnType<typeof vi.fn>;
    reload: ReturnType<typeof vi.fn>;
  };
}

describe('key rules settings', () => {
  it('shows the former name in config.yml as the source and what restoring returns to', () => {
    // config.yml has `maxScopedKeyDays: 90`; an earlier version saved "no limit" over it.
    const saved = readRulesView(
      fakeConfig(
        { maxScopedKeyDays: 90 },
        { deployment: ['maxScopedKeyDays'], stored: { personalMaxDays: 0 } },
      ),
      true,
    );
    expect(saved.personalMaxDays).toBeNull();
    expect(saved.fields.personalMaxDays).toMatchObject({
      source: 'store',
      overridden: true,
      restoreValue: 90,
    });
    const restored = readRulesView(
      fakeConfig(
        { maxScopedKeyDays: 90 },
        { deployment: ['maxScopedKeyDays'] },
      ),
      true,
    );
    expect(restored.personalMaxDays).toBe(90);
    expect(restored.fields.personalMaxDays).toMatchObject({
      source: 'config',
      stored: false,
    });
  });

  it('restores a default expiry to what the longest lifetime allows', () => {
    const view = readRulesView(
      fakeConfig(
        {},
        { stored: { personalMaxDays: 30, personalDefaultDays: 7 } },
      ),
      true,
    );
    expect(view.personalDefaultDays).toBe(7);
    expect(view.fields.personalDefaultDays).toMatchObject({
      source: 'store',
      overridden: false,
      restoreValue: 30,
    });
  });

  it('reads the store again when another process saved first', async () => {
    const config = fakeConfig({}, {});
    const conflict = new AppConfigRevisionConflictError('2');
    config.update.mockRejectedValue(conflict);
    await expect(
      updateRules(config, { revision: '1', allowSameAsMe: true }, 'admin'),
    ).rejects.toBe(conflict);
    expect(config.reload).toHaveBeenCalledTimes(1);
  });
});
