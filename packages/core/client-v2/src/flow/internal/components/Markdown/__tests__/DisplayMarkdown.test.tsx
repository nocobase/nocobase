/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { render, waitFor } from '@nocobase/test/client';
import { sanitizeRichTextHtml } from '@nocobase/utils/client';
import Mermaid from 'mermaid';
import React from 'react';
import { DisplayMarkdown } from '../DisplayMarkdown';
import { parseMarkdown } from '../util';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    mermaidAPI: {
      render: (_id: string, _source: string, done: (svg: string) => void) => done('<svg></svg>'),
    },
  },
}));

describe('DisplayMarkdown', () => {
  it('renders diagrams in strict mode and never trusts their source in another document', async () => {
    const html = await parseMarkdown('```mermaid\ngraph LR\nA-->B\n```');
    expect(Mermaid.initialize).toHaveBeenCalledWith(expect.objectContaining({ securityLevel: 'strict' }));
    expect(html).toContain('src="data:image/svg+xml,');
    expect(await parseMarkdown(html)).not.toContain('data:image/svg+xml,');
  });

  it('filters Markdown by default and preserves tables and code highlighting', async () => {
    const value = [
      '<img src="/example.png" onerror="untrusted">',
      '',
      '| Item |',
      '| :--: |',
      '| **A** |',
      '',
      '```js',
      'const value = 1;',
      '```',
    ].join('\n');
    const { container } = render(<DisplayMarkdown value={value} overflowMode="ellipsis" />);
    await waitFor(() => expect(container.querySelector('td strong')).toHaveTextContent('A'));
    expect(container.querySelector('img')).toHaveAttribute('src', '/example.png');
    expect(container.querySelector('img')).not.toHaveAttribute('onerror');
    expect(container.querySelector('pre code .hljs-keyword')).toHaveTextContent('const');
  });

  it('sanitizes HTML mode', async () => {
    const { container } = render(
      <DisplayMarkdown
        value={'<p>safe</p><img src="https://example.com/image.png" onerror="alert(1)"><script>alert(1)</script>'}
        sanitizeHtml={sanitizeRichTextHtml}
        textOnly={false}
      />,
    );

    await waitFor(() => expect(container.querySelector('p')).toHaveTextContent('safe'));
    expect(container.querySelector('img')).not.toHaveAttribute('onerror');
    expect(container.querySelector('script')).toBeNull();
  });

  it('renders decoded text as a text node', async () => {
    const payload = '&lt;img src=x onerror=alert(document.domain)&gt;';
    const { container } = render(<DisplayMarkdown value={payload} sanitizeHtml={sanitizeRichTextHtml} textOnly />);

    await waitFor(() => expect(container).toHaveTextContent('<img src=x onerror=alert(document.domain)>'));
    expect(container.querySelector('img')).toBeNull();
  });
});
