/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/* istanbul ignore file -- @preserve */
// 因为这里有 commonjs，在 vitest 下会报错，所以忽略这个文件

import MarkdownIt from 'markdown-it';
import Mermaid from 'mermaid';

/**
 * from https://github.com/agoose77/markdown-it-mermaid
 */

// Define interface to await readiness of import
export default function mermaidPlugin(md: MarkdownIt, options: any) {
  // Setup Mermaid
  Mermaid.initialize({
    ...options,
    securityLevel: 'strict',
  });

  function getLangName(info: string): string {
    return info.split(/\s+/g)[0];
  }

  // Store reference to original renderer.
  const defaultFenceRenderer = md.renderer.rules.fence;

  // Render custom code types as SVGs, letting the fence parser do all the heavy lifting.
  function customFenceRenderer(tokens: any[], idx: number, options: any, env: any, slf: any) {
    const token = tokens[idx];
    const info = token.info.trim();
    const langName = info ? getLangName(info) : '';

    if (['mermaid', '{mermaid}'].indexOf(langName) === -1) {
      if (defaultFenceRenderer !== undefined) {
        return defaultFenceRenderer(tokens, idx, options, env, slf);
      }
      // Missing fence renderer!
      return '';
    }

    let imageHTML = '';
    const imageAttrs: string[][] = [];

    // Create element to render into
    const element = document.createElement('div');
    document.body.appendChild(element);

    // Render with Mermaid
    try {
      const container_id = 'mermaid-container';
      Mermaid.mermaidAPI.render(
        container_id,
        token.content,
        (html: string) => {
          // We need to forcibly extract the max-width/height attributes to set on img tag
          const svg = document.getElementById(container_id);
          if (svg !== null) {
            imageAttrs.push(['style', `max-width:${svg.style.maxWidth};max-height:${svg.style.maxHeight}`]);
          }
          // Store HTML
          imageHTML = html;
        },
        element,
      );
    } catch (e) {
      return `<div class="alert alert-danger">${md.utils.escapeHtml(String(e))}</div>`;
    } finally {
      element.remove();
    }

    // Store encoded image data
    const src = `data:image/svg+xml,${encodeURIComponent(imageHTML)}`;
    env.diagramImages?.add(src);
    imageAttrs.push(['src', src]);
    return `<img ${slf.renderAttrs({ attrs: imageAttrs })}>`;
  }

  md.renderer.rules.fence = customFenceRenderer;
}
