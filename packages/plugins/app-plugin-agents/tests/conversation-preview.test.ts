import { describe, expect, it } from 'vitest';

import {
  CONVERSATION_PREVIEW_MAX,
  previewText,
} from '../server/core/conversations/preview.js';

describe('conversation preview', () => {
  it('puts the newest text on one line without Markdown marks', () => {
    expect(
      previewText('## Result\n\n- **Wireless earbuds**: 86\n- [Mug](http://x)'),
    ).toBe('Result - Wireless earbuds : 86 - Mug');
    expect(previewText('```ts\nconst a = 1;\n```\nDone.')).toBe('Done.');
    expect(previewText('  \n ')).toBeNull();
  });

  it('cuts a long text and hides what looks like a secret', () => {
    const long = previewText('word '.repeat(100))!;
    expect(long.length).toBe(CONVERSATION_PREVIEW_MAX);
    expect(long.endsWith('…')).toBe(true);
    expect(
      previewText('Use the key sk-ant-abcdefghijklmnopqrstuvwxyz0123'),
    ).not.toContain('abcdefghijklmnop');
  });
});
