import { describe, expect, it } from 'vitest';

import { parseJsonSource } from '../../../server/definitions/json-source.js';

describe('parseJsonSource', () => {
  const text =
    '{\n  "nodes": [\n    { "key": "a" },\n    {\n      "a/b": [1, true, null, "x\\n"]\n    }\n  ]\n}\n';

  it('parses like JSON.parse and locates values and keys', () => {
    const parsed = parseJsonSource(text);
    if (!parsed.ok) throw new Error(parsed.message);
    expect(parsed.value).toEqual(JSON.parse(text));
    expect(parsed.locate('/nodes/0/key')).toEqual({ line: 3, column: 14 });
    expect(parsed.locateKey('/nodes/1/a~1b')).toEqual({ line: 5, column: 7 });
    expect(parsed.locate('/nodes/1/a~1b/3')).toEqual({ line: 5, column: 30 });
    // A missing value falls back to its nearest ancestor.
    expect(parsed.locate('/nodes/0/name')).toEqual({ line: 3, column: 5 });
  });

  it('reports where the syntax breaks', () => {
    for (const [source, line, column] of [
      ['{\n  "a": 1,\n}', 3, 1],
      ['{"a": tru}', 1, 7],
      ['[1 2]', 1, 4],
      ['{"a": "x', 1, 7],
      ['{} {}', 1, 4],
    ] as const) {
      const parsed = parseJsonSource(source);
      expect({ source, ok: parsed.ok }).toEqual({ source, ok: false });
      if (!parsed.ok)
        expect({ source, at: parsed.position }).toEqual({
          source,
          at: { line, column },
        });
    }
  });
});
