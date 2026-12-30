import type { MailSignature } from '../mail-client.js';

import { parseInertHtml } from './mail-html-safety.js';
import { htmlToPlainText, sanitizeMailHtml } from './mail-template.js';

export interface MailSignatureContent {
  readonly text: string;
  readonly html: string;
}

/** Replaces the managed signature suffix without touching the user's message body. */
export function replaceMailSignatureContent(
  content: MailSignatureContent,
  signatures: readonly MailSignature[],
  signatureId: string,
): MailSignatureContent {
  const html = stripManagedSignatures(content.html, signatures);
  const text = content.html
    ? html === content.html
      ? content.text
      : htmlToPlainText(html)
    : stripKnownSuffix(
        content.text,
        signatures.map((signature) => `\n\n-- \n${signature.text}`),
      );
  const signature =
    signatureId === '__none__'
      ? undefined
      : signatures.find((item) =>
          signatureId ? item.id === signatureId : item.isDefault,
        );
  if (!signature) return { text, html };
  const signatureHtml = signatureContentHtml(signature);
  return {
    text: signature.text.trim() ? `${text}\n\n-- \n${signature.text}` : text,
    html: signatureHtml.trim()
      ? `${html}<br><br><div class="nocobase-mail-signature">${signatureHtml}</div>`
      : html,
  };
}

function signatureContentHtml(signature: MailSignature): string {
  return sanitizeMailHtml(
    signature.html ?? escapeHtmlForSignature(signature.text),
  );
}

function stripManagedSignatures(
  html: string,
  signatures: readonly MailSignature[],
): string {
  if (!html.includes('nocobase-mail-signature')) return html;
  const { body } = parseInertHtml(html);
  const known = new Set(signatures.map(signatureContentHtml));
  let removed = false;
  for (const block of body.querySelectorAll('div.nocobase-mail-signature')) {
    // Enter can nest the block in a paragraph or consume a separator.
    // Keep signatures the author edited, even if the marker remains.
    if (!known.has(block.innerHTML)) continue;
    for (let i = 0; i < 2 && block.previousSibling?.nodeName === 'BR'; i++) {
      block.previousSibling.remove();
    }
    block.remove();
    removed = true;
  }
  return removed ? body.innerHTML : html;
}

function stripKnownSuffix(value: string, suffixes: readonly string[]): string {
  const suffix = suffixes.find((candidate) => value.endsWith(candidate));
  return suffix ? value.slice(0, -suffix.length) : value;
}

function escapeHtmlForSignature(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
    .replaceAll('\n', '<br>');
}
