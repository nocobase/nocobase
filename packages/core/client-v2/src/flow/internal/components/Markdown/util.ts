/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { sanitizeMarkdownHtml } from '@nocobase/utils/client';
import _ from 'lodash';
import { useEffect, useState } from 'react';
import { stripMarkdownIframes } from '../../../../utils/markdownSanitize';

type HtmlSanitizer = (html: string) => string;

// The same text may be displayed in both Markdown and rich text fields.
const renderMarkdown = _.memoize(async (text: string) => {
  const { default: md } = await import('./md');
  const diagramImages = new Set<string>();
  const html = md.render(text, { diagramImages });
  return { html, diagramImages };
});

export async function parseMarkdown(text: string, sanitizeHtml?: HtmlSanitizer) {
  if (!text) {
    return text;
  }
  try {
    const { html, diagramImages } = await renderMarkdown(text);
    return sanitizeHtml ? sanitizeHtml(stripMarkdownIframes(html)) : sanitizeMarkdownHtml(html, diagramImages);
  } catch {
    renderMarkdown.cache.delete(text);
    return _.escape(text);
  }
}

export function useParseMarkdown(text: string, sanitizeHtml?: HtmlSanitizer) {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    let current = true;
    async function render() {
      const result = await parseMarkdown(text, sanitizeHtml);
      if (current) {
        setHtml(result);
        setLoading(false);
      }
    }
    render();
    return () => {
      current = false;
    };
  }, [text, sanitizeHtml]);

  return { html, loading };
}

export function convertToText(markdownText: string) {
  const content = markdownText;
  let temp = document.createElement('div');
  temp.innerHTML = content;
  const text = temp.innerText ?? temp.textContent;
  temp = null;
  return text?.replace(/[\n\r]/g, '') || '';
}
