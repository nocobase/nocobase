/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { vi } from 'vitest';
import { sanitizeMarkdownHtml, sanitizeRichTextHtml } from '../sanitize-rich-text-html';

describe('sanitizeMarkdownHtml', () => {
  it('keeps colors and text alignment without allowing arbitrary CSS or changing rich text', () => {
    const html =
      '<p align="center" style="color: green; position: fixed"><span style="background-color: #f1e2d3; font-size:24px">OK</span></p>';
    const result = sanitizeMarkdownHtml(html);
    expect(result).toContain('align="center"');
    expect(result).toContain('style="color:green"');
    expect(result).toContain('style="background-color:#f1e2d3;font-size:24px"');
    expect(result).not.toContain('position');
    expect(sanitizeMarkdownHtml('<div style="text-align: right; background-color: url(/image)">A</div>')).toBe(
      '<div style="text-align:right">A</div>',
    );
    expect(sanitizeRichTextHtml(html)).toBe('<p><span style="font-size:24px">OK</span></p>');
  });

  it('resolves protocol-relative images and links only in Markdown', () => {
    const html = '<a href="//example.org/docs"><img src="//example.org/a.png"></a>';
    expect(sanitizeMarkdownHtml(html)).toBe(
      '<a href="https://example.org/docs"><img src="https://example.org/a.png" /></a>',
    );
    expect(sanitizeRichTextHtml(html)).toBe('<a><img /></a>');
    expect(sanitizeMarkdownHtml('<a href="//invalid host/link">invalid</a>')).toBe('<a>invalid</a>');
    expect(sanitizeMarkdownHtml('<img src="//user@example.org/a.png">')).toBe('<img />');
  });

  it('keeps protocol-relative resources on HTTP when the page uses HTTP', () => {
    vi.stubGlobal('location', { protocol: 'http:' });
    try {
      expect(sanitizeMarkdownHtml('<img src="//example.org/a.png">')).toBe('<img src="http://example.org/a.png" />');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps formatting, local images and links but removes active content and unsafe URLs', () => {
    const result = sanitizeMarkdownHtml(
      [
        '<p onclick="untrusted"><strong>Heading</strong></p>',
        '<img src="/files/image.png" width="120" onerror="untrusted">',
        '<a href="https://example.com" title="Docs" target="_blank">Docs</a>',
        '<a href="javascript:untrusted">text</a>',
        '<iframe>ignored</iframe><script>ignored</script><style>ignored</style>',
        '<svg><title>ignored</title></svg>',
      ].join(''),
    );
    expect(result).toBe(
      '<p><strong>Heading</strong></p><img src="/files/image.png" width="120" />' +
        '<a href="https://example.com" title="Docs" target="_blank" rel="noopener noreferrer">Docs</a><a>text</a>',
    );
  });

  it('preserves Markdown layout, code, and QR values with only their supported attributes', () => {
    const result = sanitizeMarkdownHtml(
      [
        '<table><tr><td style="text-align: right; position: fixed">A</td></tr></table>',
        '<pre><code class="hljs language-js"><span class="hljs-keyword extra">let</span></code></pre>',
        '<qr-code value="order-1" onclick="untrusted"></qr-code>',
      ].join(''),
    );
    expect(result).toContain('<td style="text-align:right">A</td>');
    expect(result).toContain('<code class="hljs language-js"><span class="hljs-keyword">let</span></code>');
    expect(result).toContain('<qr-code value="order-1"></qr-code>');
    expect(result).not.toContain('position');
  });

  it('only keeps diagram images produced by the current render', () => {
    const diagram = 'data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E';
    const source = '<img src="' + diagram + '">';
    expect(sanitizeMarkdownHtml(source, new Set([diagram]))).toContain(diagram);
    expect(sanitizeMarkdownHtml(source)).not.toContain(diagram);
    expect(sanitizeMarkdownHtml('<img src="data:image/png;base64,QQ==">')).toContain('data:image/png;base64,QQ==');
  });
});
