import { foldMailQuotedContent } from './mail-quoted-content.js';
import type { MailMessage } from '../mail-client.js';
import { rewriteMailInlineImages } from './mail-inline-images.js';
import {
  attributeNames,
  elementChildren,
  htmlTagName,
  isSafeMailImageSource,
  parseInertHtml,
  removeAttribute,
  removeElement,
  sanitizeMailCss,
  unwrapElement,
} from './mail-html-safety.js';

const ALLOWED_TAGS = new Set(
  'HTML HEAD BODY TITLE STYLE A ABBR ADDRESS ARTICLE ASIDE B BDI BDO BLOCKQUOTE BR CAPTION CENTER CITE CODE COL COLGROUP DD DEL DETAILS DFN DIV DL DT EM FIGCAPTION FIGURE FONT FOOTER H1 H2 H3 H4 H5 H6 HEADER HR I IMG INS KBD LI MAIN MARK NAV OL P PRE Q S SAMP SECTION SMALL SPAN STRIKE STRONG SUB SUMMARY SUP TABLE TBODY TD TFOOT TH THEAD TIME TR TT U UL VAR WBR'.split(
    ' ',
  ),
);
const FORMATTING_ATTRIBUTES = new Set(
  'id class style title lang dir align valign width height bgcolor border cellpadding cellspacing colspan rowspan span color face size nowrap hspace vspace text link alink vlink'.split(
    ' ',
  ),
);

/** For a script-disabled sandboxed iframe only; never inject into the App DOM. */
export function createMailMessageDocument(
  message: Pick<MailMessage, 'accountId' | 'id' | 'attachments'>,
  html: string,
  scope: 'personal' | 'management' = 'personal',
  quoteLabel?: string,
): string {
  const document = parseInertHtml(html);
  sanitizeElement(document.documentElement, true);
  // Only now, so the App's attachment URLs come from this message's own CIDs and never from the markup.
  rewriteMailInlineImages(document, message, scope);
  if (quoteLabel) foldMailQuotedContent(document, quoteLabel);

  const policy = document.createElement('meta');
  policy.httpEquiv = 'Content-Security-Policy';
  policy.content =
    "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src http: https: data:; font-src data:; base-uri 'none'; form-action 'none'";
  const referrer = document.createElement('meta');
  referrer.name = 'referrer';
  referrer.content = 'no-referrer';
  const defaults = document.createElement('style');
  // Theme values are supplied by the parent after the sandbox document parses.
  defaults.textContent =
    'html { color: var(--mail-foreground, #111); background: var(--mail-background, transparent); font: var(--mail-text-sm, 14px)/var(--mail-text-sm--line-height, 1.5) var(--mail-font-sans, Arial, sans-serif); } body { margin: 0; padding: 0; } img { max-width: 100%; } :where(h1, h2, h3, h4, h5, h6) { margin-top: 8px; margin-bottom: 8px; }';
  document.head.prepend(policy, referrer, defaults);
  return `<!doctype html>\n${document.documentElement.outerHTML}`;
}

/** Preserves mail formatting for delivery; render only inside a sandboxed frame. */
export function sanitizeForwardMailHtml(html: string): string {
  const document = parseInertHtml(html);
  sanitizeElement(document.documentElement, true);
  return `<!doctype html>\n${document.documentElement.outerHTML}`;
}

function sanitizeElement(element: Element, allowContentId = false): void {
  const tagName = htmlTagName(element);
  for (const attribute of attributeNames(element)) {
    const name = attribute.toLowerCase();
    const value = element.getAttribute(attribute) ?? '';
    const link =
      tagName === 'A' &&
      name === 'href' &&
      /^(?:https?:|mailto:|tel:|#)/iu.test(value.trim());
    const image =
      ((tagName === 'IMG' && name === 'src') || name === 'background') &&
      isSafeMailImageSource(value, allowContentId && tagName === 'IMG');
    const citation =
      tagName === 'BLOCKQUOTE' && name === 'type' && value === 'cite';
    const imageText = tagName === 'IMG' && name === 'alt';
    if (
      !FORMATTING_ATTRIBUTES.has(name) &&
      !link &&
      !image &&
      !imageText &&
      !citation
    )
      removeAttribute(element, attribute);
    else if (name === 'style') {
      element.setAttribute(attribute, sanitizeMailCss(value));
    }
  }
  if (tagName === 'STYLE') {
    element.textContent = sanitizeMailCss(element.textContent ?? '');
  }
  if (tagName === 'A' && element.hasAttribute('href')) {
    element.setAttribute('target', '_blank');
    element.setAttribute('rel', 'noopener noreferrer');
  }
  for (const child of elementChildren(element)) {
    const childTagName = htmlTagName(child);
    if (!childTagName) {
      removeElement(child);
      continue;
    }
    sanitizeElement(child, allowContentId);
    if (!ALLOWED_TAGS.has(childTagName)) unwrapElement(child);
  }
}
