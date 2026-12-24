import { expect, it } from 'vitest';

import * as codex from '../../src/agent/adapters/codex/util.ts';
import * as opencode from '../../src/agent/adapters/opencode/util.ts';
import * as pi from '../../src/agent/adapters/pi/util.ts';
import { MAX_EVENT_TEXT_BYTES } from '../../src/agent/adapters/types.ts';

it.each([codex, pi])(
  'uses the first complete numeric triple and compares components numerically (%#)',
  ({ parseVersion, compareVersions }) => {
    expect(parseVersion('tool v1.10.2-beta (build 3.4.5)')).toBe('1.10.2');
    expect(parseVersion('tool 1.10')).toBeUndefined();
    expect(compareVersions('1.10.2', '1.8.9')).toBe(2);
    expect(compareVersions('1.2', '1.2.0')).toBe(0);
  },
);

it.each([codex, opencode])(
  'caps serialized input at the UTF-8 byte boundary (%#)',
  ({ capInput, capText }) => {
    const exact = 'é'.repeat(MAX_EVENT_TEXT_BYTES / 2);
    expect(capText(exact)).toEqual({ text: exact, truncated: false });
    expect(capInput(exact.slice(1))).toEqual({
      input: exact.slice(1),
      truncated: false,
    });
    expect(capInput(exact)).toEqual({
      input: { preview: '"' + exact.slice(1) + '�' },
      truncated: true,
    });
    expect(capInput(1n)).toEqual({ input: '1', truncated: false });
  },
);
