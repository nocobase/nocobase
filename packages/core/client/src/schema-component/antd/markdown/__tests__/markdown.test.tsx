/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { act, fireEvent, render, waitFor } from '@nocobase/test/client';
import React from 'react';
import { vi } from 'vitest';
import App1 from '../demos/demo1';
import App2 from '../demos/demo2';
import { parseMarkdown } from '../util';
import { MemoryRouter } from 'react-router-dom';
import * as templates from '../../../common/utils/uitls';

vi.mock('mermaid', () => ({ default: { initialize: vi.fn() } }));

describe('Markdown', () => {
  it('preserves editable source and filters the rendered field', async () => {
    const { container } = render(
      <MemoryRouter>
        <App1 />
      </MemoryRouter>,
    );
    const textarea = container.querySelector('.ant-input') as HTMLTextAreaElement;
    const value = '## Hello World\n\n<img src="/example.png" onerror="untrusted">';
    act(() => {
      fireEvent.change(textarea, { target: { value } });
    });
    await waitFor(() => expect(container.querySelector('h2')).toHaveTextContent('Hello World'));
    expect(container.querySelector('img')).toHaveAttribute('src', '/example.png');
    expect(container.querySelector('img')).not.toHaveAttribute('onerror');
    expect(textarea.value).toBe(value);
  });
});

describe('Markdown.Void', function () {
  it('filters the original content when template evaluation falls back to it', async () => {
    const renderContent = vi
      .spyOn(templates, 'getRenderContent')
      .mockResolvedValueOnce('<strong>fallback</strong><img src="/example.png" onerror="untrusted">');
    try {
      const { container } = render(<App2 />);
      await waitFor(() => expect(container.querySelector('strong')).toHaveTextContent('fallback'));
      expect(container.querySelector('img')).not.toHaveAttribute('onerror');
    } finally {
      renderContent.mockRestore();
    }
  });

  it('should display the value of user input', async () => {
    const { container } = render(<App2 />);
    const button = container.querySelector('.ant-btn') as HTMLButtonElement;

    expect(button).not.toBeNull();
    expect(container.querySelector('.ant-input')).toBeNull();

    // TODO: fix this test
    // await userEvent.click(button);
    // expect(document.querySelector('.ant-input')).not.toBeNull();
  });
});

describe('Markdown sanitization', function () {
  it('falls back to escaped text on a renderer error', async () => {
    const { default: md } = await import('../md');
    const renderer = vi.spyOn(md, 'render').mockImplementationOnce(() => {
      throw new Error('Unable to render');
    });
    try {
      expect(await parseMarkdown('<b>fallback</b>')).toBe('&lt;b&gt;fallback&lt;/b&gt;');
    } finally {
      renderer.mockRestore();
    }
  });

  it('filters generated HTML and preserves normal Markdown content', async () => {
    const html = await parseMarkdown('<b onclick="untrusted">text</b><a href="javascript:untrusted">link</a>');
    expect(html).toContain('<b>text</b><a>link</a>');
  });

  it('should remove iframes from rendered markdown while preserving normal content', async () => {
    const html = await parseMarkdown(
      '<iframe srcdoc="<img src=x onerror=alert(1)>"></iframe>before <strong>safe</strong> after',
    );

    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('srcdoc');
    expect(html).toContain('before');
    expect(html).toContain('after');
    expect(html).toContain('<strong>safe</strong>');
  });
});
