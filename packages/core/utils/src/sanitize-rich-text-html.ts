/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import sanitizeHtml from 'sanitize-html';

type HtmlAttributes = Record<string, string>;

const imageDataUrlPattern = /^data:image\/(?:gif|jpe?g|png|webp);base64,[a-z\d+/=\s]+$/i;
const dimensionPattern = /^(?:\d{1,4}(?:\.\d+)?(?:px)?|(?:100|[1-9]?\d)(?:\.\d+)?%)$/;
const imageStyleDimensionPattern = /^(?:\d{1,4}(?:\.\d+)?px|(?:100|[1-9]?\d)(?:\.\d+)?%)$/;

function sanitizeLinkAttributes(attribs: HtmlAttributes) {
  const nextAttributes = { ...attribs };
  if (nextAttributes.target && !['_blank', '_self'].includes(nextAttributes.target)) {
    delete nextAttributes.target;
  }
  if (nextAttributes.target === '_blank') {
    nextAttributes.rel = 'noopener noreferrer';
  } else {
    delete nextAttributes.rel;
  }
  return nextAttributes;
}

function sanitizeImageAttributes(attribs: HtmlAttributes) {
  const nextAttributes = { ...attribs };
  if (nextAttributes.src?.trim().toLowerCase().startsWith('data:') && !imageDataUrlPattern.test(nextAttributes.src)) {
    delete nextAttributes.src;
  }
  for (const dimension of ['width', 'height']) {
    if (nextAttributes[dimension] && !dimensionPattern.test(nextAttributes[dimension])) {
      delete nextAttributes[dimension];
    }
  }
  return nextAttributes;
}

const richTextSanitizeOptions = {
  allowedTags: [
    'a',
    'b',
    'blockquote',
    'br',
    'em',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'i',
    'img',
    'li',
    'ol',
    'p',
    's',
    'span',
    'strike',
    'strong',
    'u',
    'ul',
  ],
  allowedAttributes: {
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height', 'style'],
    span: ['style'],
  },
  allowedClasses: {
    blockquote: [/^ql-indent-[1-9]$/],
    h1: [/^ql-indent-[1-9]$/],
    h2: [/^ql-indent-[1-9]$/],
    h3: [/^ql-indent-[1-9]$/],
    h4: [/^ql-indent-[1-9]$/],
    h5: [/^ql-indent-[1-9]$/],
    h6: [/^ql-indent-[1-9]$/],
    li: [/^ql-indent-[1-9]$/],
    p: [/^ql-indent-[1-9]$/],
  },
  allowedStyles: {
    img: {
      height: [imageStyleDimensionPattern],
      width: [imageStyleDimensionPattern],
    },
    span: {
      'font-size': [/^(?:12|14|16|18|20|24|32|48)px$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: {
    img: ['http', 'https', 'data'],
  },
  allowProtocolRelative: false,
  transformTags: {
    a(tagName: string, attribs: HtmlAttributes) {
      return { tagName, attribs: sanitizeLinkAttributes(attribs) };
    },
    img(tagName: string, attribs: HtmlAttributes) {
      return { tagName, attribs: sanitizeImageAttributes(attribs) };
    },
  },
};

export function sanitizeRichTextHtml(value: string) {
  return sanitizeHtml(value, richTextSanitizeOptions);
}

// Markdown also produces tables, highlighted code and diagrams. Keep those extensions out of rich text fields.
const markdownColors = [
  /^[a-z]{1,24}$/i,
  /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i,
  /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i,
];
const alignedTextAttributes = ['style', { name: 'align', values: ['left', 'center', 'right', 'justify'] }];
const markdownSanitizeOptions = {
  ...richTextSanitizeOptions,
  allowedTags: [
    ...richTextSanitizeOptions.allowedTags,
    'abbr',
    'code',
    'dd',
    'del',
    'details',
    'div',
    'dl',
    'dt',
    'hr',
    'ins',
    'kbd',
    'mark',
    'pre',
    'qr-code',
    'small',
    'sub',
    'summary',
    'sup',
    'table',
    'thead',
    'tbody',
    'tfoot',
    'tr',
    'th',
    'td',
  ],
  nonTextTags: ['script', 'style', 'textarea', 'option', 'iframe', 'object', 'svg', 'math', 'template', 'noscript'],
  allowedAttributes: {
    ...richTextSanitizeOptions.allowedAttributes,
    a: [...richTextSanitizeOptions.allowedAttributes.a, 'title', 'style'],
    abbr: ['title'],
    p: alignedTextAttributes,
    div: alignedTextAttributes,
    h1: alignedTextAttributes,
    h2: alignedTextAttributes,
    h3: alignedTextAttributes,
    h4: alignedTextAttributes,
    h5: alignedTextAttributes,
    h6: alignedTextAttributes,
    ol: ['start'],
    details: ['open'],
    'qr-code': ['value', 'size', 'color', 'bordered'],
    th: [...alignedTextAttributes, 'colspan', 'rowspan'],
    td: [...alignedTextAttributes, 'colspan', 'rowspan'],
  },
  allowedClasses: {
    ...richTextSanitizeOptions.allowedClasses,
    code: ['hljs', /^language-[\w.+#-]+$/],
    span: [/^hljs-[\w-]+$/, 'class_', 'function_'],
  },
  allowedStyles: {
    ...richTextSanitizeOptions.allowedStyles,
    '*': {
      color: markdownColors,
      'background-color': markdownColors,
      'text-align': [/^(?:left|center|right|justify)$/i],
    },
    img: {
      ...richTextSanitizeOptions.allowedStyles.img,
      'max-width': [imageStyleDimensionPattern],
      'max-height': [imageStyleDimensionPattern],
    },
  },
};

function resolveMarkdownUrl(attributes: HtmlAttributes, key: 'href' | 'src') {
  const value = attributes[key]?.trim();
  if (!value?.startsWith('//')) return;
  try {
    const protocol = globalThis.location?.protocol === 'http:' ? 'http:' : 'https:';
    const url = new URL(protocol + value);
    if (url.username || url.password) {
      delete attributes[key];
    } else {
      attributes[key] = url.href;
    }
  } catch {
    delete attributes[key];
  }
}

export function sanitizeMarkdownHtml(value: string, diagramImages?: ReadonlySet<string>) {
  return sanitizeHtml(value, {
    ...markdownSanitizeOptions,
    transformTags: {
      a(tagName: string, attributes: HtmlAttributes) {
        const attribs = sanitizeLinkAttributes(attributes);
        resolveMarkdownUrl(attribs, 'href');
        return { tagName, attribs };
      },
      img(tagName: string, attributes: HtmlAttributes) {
        const attribs = sanitizeImageAttributes(attributes);
        resolveMarkdownUrl(attribs, 'src');
        // Only the current Mermaid renderer can supply an SVG image. Never enable SVG for arbitrary HTML.
        if (diagramImages?.has(attributes.src)) attribs.src = attributes.src;
        return { tagName, attribs };
      },
    },
  });
}
