// @vitest-environment node
import type { ConfigValidationContext } from '@nocobase/app-server/config';
import { describe, expect, it } from 'vitest';

import { validateApiKeysConfig, type ApiKeysConfig } from '../server/config.js';
import { resolveRules } from '../server/rules.js';

/** Validates `value` as if every field it gives came from config.yml, and returns what was reported. */
function validate(value: ApiKeysConfig, stored: readonly string[] = []) {
  const issues: string[] = [];
  const context: ConfigValidationContext = {
    error: (path, message) => issues.push(`error ${path}: ${message}`),
    warning: (path, message) => issues.push(`warning ${path}: ${message}`),
    isUserProvided: (path) =>
      value[path as keyof ApiKeysConfig] !== undefined &&
      !stored.includes(path),
    isStored: (path) => stored.includes(path),
  };
  validateApiKeysConfig(value, context);
  return issues;
}

describe('apiKeys configuration', () => {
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
