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

export const parseMarkdown = _.memoize(async (text: string) => {
  if (!text) {
    return text;
  }
  try {
    const { default: md } = await import('./md');
    const diagramImages = new Set<string>();
    const html = md.render(text, { diagramImages });
    return sanitizeMarkdownHtml(html, diagramImages);
  } catch {
    parseMarkdown.cache.delete(text);
    return _.escape(text);
  }
});

export function useParseMarkdown(text: string) {
  const [html, setHtml] = useState<any>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    parseMarkdown(text)
      .then((r) => {
        setHtml(r);
        setLoading(false);
      })
      .catch((error) => console.log(error));
  }, [text]);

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
