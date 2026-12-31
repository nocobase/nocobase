import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import type { MailAddress } from '../../../shared/mail.js';
import type {
  MailProviderSendInput,
  NormalizedMailMessage,
} from '../../contracts/provider.js';

export function normalizedDraft(
  input: MailProviderSendInput,
  providerMessageId: string,
): NormalizedMailMessage {
  return {
    providerMessageId,
    providerConversationId: input.message.providerConversationId,
    providerFolderIds: ['DRAFT'],
    from: input.identity,
    to: input.message.to,
    cc: input.message.cc,
    bcc: input.message.bcc,
    replyTo: [],
    inReplyTo: input.message.inReplyTo,
    references: input.message.references,
    subject: input.message.subject,
    text: input.message.text,
    html: input.message.html,
    read: true,
    starred: false,
    draft: true,
    attachments: [],
  };
}

export async function buildMime(input: MailProviderSendInput): Promise<string> {
  const { message } = input;
  const address = ({ name, address }: MailAddress) => ({
    name: name ?? '',
    address,
  });
  const attachments = [];
  for (const attachment of message.attachments) {
    attachments.push({
      filename: cleanHeader(attachment.fileName),
      contentType: cleanHeader(attachment.contentType),
      contentDisposition: attachment.inline
        ? ('inline' as const)
        : ('attachment' as const),
      cid: attachment.contentId,
      content: await readAttachment(attachment.open(), attachment.size),
    });
  }
  const composer = new MailComposer({
    from: address(input.identity),
    to: message.to.map(address),
    cc: message.cc.map(address),
    bcc: message.bcc.map(address),
    subject: message.subject,
    inReplyTo: message.inReplyTo,
    references: [...message.references],
    text: message.text,
    html: message.html,
    attachments,
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  composer.keepBcc = true;
  return (await composer.build()).toString('base64url');
}

async function readAttachment(
  streamPromise: Promise<ReadableStream<Uint8Array>>,
  expectedSize: number,
): Promise<Buffer> {
  const stream = await streamPromise;
  const bytes = Buffer.from(await new Response(stream).arrayBuffer());
  if (bytes.byteLength !== expectedSize) {
    throw new Error('Mail attachment size changed before submission.');
  }
  return bytes;
}

function formatAddress(value: MailAddress): string {
  const address = cleanHeader(value.address);
  return value.name
    ? `${encodeHeader(cleanHeader(value.name))} <${address}>`
    : address;
}

function encodeHeader(value: string): string {
  const clean = cleanHeader(value);
  return /^[\x20-\x7e]*$/.test(clean)
    ? clean
    : `=?UTF-8?B?${Buffer.from(clean).toString('base64')}?=`;
}

function cleanHeader(value: string): string {
  return value.replace(/[\r\n]/g, ' ');
}

export function htmlToText(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  return value
    .replace(/<br\s*\/?>/giu, '\n')
    .replace(/<\/p\s*>/giu, '\n')
    .replace(/<[^>]+>/gu, '')
    .replace(/&nbsp;/giu, ' ')
    .replace(/&amp;/giu, '&')
    .replace(/&lt;/giu, '<')
    .replace(/&gt;/giu, '>')
    .trim();
}

export function forwardedText(
  comment: string,
  source: NormalizedMailMessage,
): string {
  const headers = [
    '---------- Forwarded message ---------',
    source.from ? `From: ${formatAddress(source.from)}` : undefined,
    (source.sentAt ?? source.receivedAt)
      ? `Date: ${source.sentAt ?? source.receivedAt}`
      : undefined,
    `Subject: ${source.subject}`,
    source.to.length
      ? `To: ${source.to.map(formatAddress).join(', ')}`
      : undefined,
  ].filter((value): value is string => Boolean(value));
  const body = source.text ?? htmlToText(source.html) ?? source.preview ?? '';
  return [comment.trimEnd(), '', ...headers, '', body].join('\n');
}

export function forwardedHtml(
  commentHtml: string | undefined,
  commentText: string,
  source: NormalizedMailMessage,
): string {
  const comment = commentHtml ?? escapeHtmlBody(commentText);
  const sourceBody =
    source.html ?? escapeHtmlBody(source.text ?? source.preview ?? '');
  const metadata = [
    source.from
      ? `<b>From:</b> ${escapeHtmlBody(formatAddress(source.from))}`
      : undefined,
    (source.sentAt ?? source.receivedAt)
      ? `<b>Date:</b> ${escapeHtmlBody(source.sentAt ?? source.receivedAt ?? '')}`
      : undefined,
    `<b>Subject:</b> ${escapeHtmlBody(source.subject)}`,
    source.to.length
      ? `<b>To:</b> ${escapeHtmlBody(source.to.map(formatAddress).join(', '))}`
      : undefined,
  ].filter((value): value is string => Boolean(value));
  return `${comment}<br><br><div class="gmail_quote"><div>---------- Forwarded message ---------</div>${metadata.join('<br>')}<br><br>${sourceBody}</div>`;
}

function escapeHtmlBody(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&#39;')
    .replace(/\n/gu, '<br>');
}
