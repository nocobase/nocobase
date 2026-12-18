import type { MailTemplate } from '../mail-client.js';
import type { MailTemplateVariables } from '../contracts/composer.js';
import {
  attributeNames,
  elementChildren,
  htmlTagName,
  isSafeMailImageSource,
  parseInertHtml,
  removeAttribute,
  removeElement,
  unwrapElement,
} from './mail-html-safety.js';

export type { MailTemplateVariables } from '../contracts/composer.js';

export interface RenderedMailTemplate {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

const TEMPLATE_VARIABLE =
  /\{\{\s*([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\.\d+)*)\s*\}\}/gu;
const UNSAFE_PATH_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_TAGS = new Set([
  'A',
  'B',
  'BLOCKQUOTE',
  'BR',
  'DIV',
  'EM',
  'FONT',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'IMG',
  'I',
  'LI',
  'OL',
  'P',
  'S',
  'SPAN',
  'STRONG',
  'U',
  'UL',
]);

export function renderMailTemplate(
  template: Pick<MailTemplate, 'subject' | 'text' | 'html'>,
  variables: MailTemplateVariables = {},
): RenderedMailTemplate {
  const subject = interpolateMailTemplate(template.subject, variables);
  const text = interpolateMailTemplate(template.text ?? '', variables);
  const html = sanitizeMailHtml(
    interpolateMailTemplate(template.html, variables, escapeHtml),
  );
  return {
    subject,
    text: text || htmlToPlainText(html),
    html: html || plainTextToMailHtml(text),
  };
}

export function interpolateMailTemplate(
  source: string,
  variables: MailTemplateVariables,
  encode: (value: string) => string = (value) => value,
): string {
  return source.replace(TEMPLATE_VARIABLE, (placeholder, path: string) => {
    const value = resolveTemplateValue(variables, path);
    return value === undefined ? placeholder : encode(stringifyValue(value));
  });
}

export function plainTextToMailHtml(text: string): string {
  if (!text) return '';
  return text
    .split(/\n{2,}/u)
    .map(
      (paragraph) => `<p>${escapeHtml(paragraph).replaceAll('\n', '<br>')}</p>`,
    )
    .join('');
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  // Parse inertly: an active document would fetch images while reading text.
  const container = parseInertHtml(sanitizeMailHtml(html)).body;
  for (const element of container.querySelectorAll('br')) {
    element.replaceWith('\n');
  }
  for (const element of container.querySelectorAll('p, div, li, blockquote')) {
    element.append('\n');
  }
  return (container.textContent ?? '').replace(/\n{3,}/gu, '\n\n').trimEnd();
}

export function sanitizeMailHtml(html: string): string {
  if (!html) return '';
  const document = parseInertHtml(html);
  sanitizeChildren(document.body, document);
  return document.body.innerHTML;
}

function sanitizeChildren(parent: Element, document: Document): void {
  for (const child of elementChildren(parent)) {
    const tagName = htmlTagName(child);
    if (!tagName || tagName === 'STYLE' || tagName === 'TITLE') {
      removeElement(child);
      continue;
    }
    if (!ALLOWED_TAGS.has(tagName)) {
      sanitizeChildren(child, document);
      unwrapElement(child);
      continue;
    }
    // Retain only bounded pixel font sizes, never arbitrary pasted CSS.
    const style = document.createElement('span').style;
    style.cssText = child.getAttribute('style') ?? '';
    const pixelFontSize = style.fontSize;
    removeAttribute(child, 'style');
    for (const name of attributeNames(child)) {
      const value = child.getAttribute(name) ?? '';
      const allowed =
        tagName === 'A' && ['href', 'rel', 'target', 'title'].includes(name);
      const fontSize =
        tagName === 'FONT' && name === 'size' && /^[1-7]$/u.test(value);
      const imageAttribute =
        tagName === 'IMG' &&
        (['alt', 'title', 'src'].includes(name) ||
          (['width', 'height'].includes(name) &&
            /^[1-9]\d{0,4}$/u.test(value) &&
            Number(value) <= 10000));
      const signatureClass =
        tagName === 'DIV' &&
        name === 'class' &&
        value === 'nocobase-mail-signature';
      if (!allowed && !fontSize && !imageAttribute && !signatureClass)
        removeAttribute(child, name);
    }
    if (/^(?:10|12|14|16|18|24|32|48)px$/u.test(pixelFontSize)) {
      child.setAttribute('style', `font-size: ${pixelFontSize};`);
    }
    // Keep imported legacy 48px text distinct from the editor's temporary marker.
    if (tagName === 'FONT' && child.getAttribute('size') === '7') {
      if (!child.hasAttribute('style')) {
        child.setAttribute('style', 'font-size: 48px;');
      }
      removeAttribute(child, 'size');
    }
    if (tagName === 'A') {
      const href = child.getAttribute('href');
      if (href && !isSafeLink(href)) removeAttribute(child, 'href');
      if (child.getAttribute('target') === '_blank') {
        child.setAttribute('rel', 'noopener noreferrer');
      } else {
        removeAttribute(child, 'target');
        removeAttribute(child, 'rel');
      }
    }
    if (tagName === 'IMG') {
      const src = child.getAttribute('src');
      if (!src || !isSafeMailImageSource(src, true))
        removeAttribute(child, 'src');
    }
    sanitizeChildren(child, document);
  }
}

function resolveTemplateValue(
  variables: MailTemplateVariables,
  path: string,
): unknown {
  let value: unknown = variables;
  for (const segment of path.split('.')) {
    if (UNSAFE_PATH_SEGMENTS.has(segment)) return undefined;
    if (Array.isArray(value) && /^\d+$/u.test(segment)) {
      value = value[Number(segment)];
      continue;
    }
    if (!isRecord(value) || !Object.hasOwn(value, segment)) return undefined;
    value = value[segment];
  }
  return value;
}

function stringifyValue(value: unknown): string {
  if (value === null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'bigint') return String(value);
  if (typeof value === 'symbol') return value.description ?? '';
  if (typeof value === 'function') return '';
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '';
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isSafeLink(href: string): boolean {
  return /^(?:https?:|mailto:|tel:|#)/iu.test(href.trim());
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

/** A body as unsaved-change checks compare it: one with neither text nor an image counts as empty. */
export function comparableMailHtml(html: string): string {
  return htmlToPlainText(html).trim() || /<img\b/iu.test(html) ? html : '';
}
