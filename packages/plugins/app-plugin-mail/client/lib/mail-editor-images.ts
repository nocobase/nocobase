import { resolveAppUrl } from '@nocobase/app-client';
import type {
  MailMessage,
  MailOutboundAttachmentView,
} from '../mail-client.js';
import { uploadedImageContentId } from '../../shared/inline-images.js';
import { sanitizeMailHtml } from './mail-template.js';

/** Preview URLs stay in the editor DOM; persisted HTML keeps portable CID references. */
export function editorImageHtml(
  html: string,
  sources: Readonly<Record<string, string>>,
): string {
  const document = new DOMParser().parseFromString(
    sanitizeMailHtml(html),
    'text/html',
  );
  for (const image of document.querySelectorAll('img')) {
    const cid = image.getAttribute('src');
    if (!cid || !/^cid:/iu.test(cid)) continue;
    image.setAttribute('data-mail-cid', cid);
    const normalize = (value: string): string => {
      try {
        return decodeURIComponent(value)
          .replace(/^cid:/iu, '')
          .replace(/^<|>$/gu, '')
          .toLowerCase();
      } catch {
        return value;
      }
    };
    const source = Object.entries(sources).find(
      ([key]) => normalize(key) === normalize(cid),
    )?.[1];
    if (source) image.setAttribute('src', source);
    else image.removeAttribute('src');
  }
  return document.body.innerHTML;
}

export function serializeEditorImages(editor: HTMLElement): string {
  const copy = editor.cloneNode(true) as HTMLElement;
  for (const image of copy.querySelectorAll('img[data-mail-cid]')) {
    const cid = image.getAttribute('data-mail-cid');
    if (cid && /^cid:/iu.test(cid)) image.setAttribute('src', cid);
    image.removeAttribute('data-mail-cid');
  }
  return sanitizeMailHtml(copy.innerHTML);
}

export function composerImageSources(
  accountId: string,
  messageId: string | undefined,
  uploads: readonly MailOutboundAttachmentView[],
  retained: MailMessage['attachments'],
): Readonly<Record<string, string>> {
  const sources: Record<string, string> = {};
  for (const attachment of uploads)
    sources[`cid:${uploadedImageContentId(attachment.id)}`] = resolveAppUrl(
      `/api/mail/attachments/${encodeURIComponent(attachment.id)}`,
    );
  if (messageId)
    for (const attachment of retained) {
      if (!attachment.inline || !attachment.contentId) continue;
      sources[`cid:${attachment.contentId.replace(/^<|>$/gu, '')}`] =
        resolveAppUrl(
          `/api/mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachment.id)}`,
        );
    }
  return sources;
}

export function removeEditorImage(
  html: string,
  contentId: string | undefined,
): string {
  if (!contentId) return html;
  const document = new DOMParser().parseFromString(html, 'text/html');
  for (const image of document.querySelectorAll('img')) {
    if (image.getAttribute('src') === `cid:${contentId.replace(/^<|>$/gu, '')}`)
      image.remove();
  }
  return document.body.innerHTML;
}

/** Match actual body images, including quoted content, rather than text containing a CID. */
export function referencedImageIds(html: string): ReadonlySet<string> {
  const document = new DOMParser().parseFromString(html, 'text/html');
  return new Set(
    [...document.querySelectorAll('img[src]')].flatMap((image) => {
      const source = image.getAttribute('src') ?? '';
      return /^cid:/iu.test(source) ? [normalizeImageId(source)] : [];
    }),
  );
}

export function normalizeImageId(value: string): string {
  let id = value.replace(/^cid:/iu, '');
  try {
    id = decodeURIComponent(id);
  } catch {
    /* Preserve malformed provider IDs. */
  }
  return id.replace(/^<|>$/gu, '').trim().toLowerCase();
}

/** The largest local image a signature or a template keeps in its body, which travels with every message using it. */
export const MAIL_EMBEDDED_IMAGE_MAX_BYTES: number = 512 * 1024;

/** The image types a body may embed, as `sanitizeMailHtml` keeps them. */
const EMBEDDED_IMAGE_TYPES: ReadonlySet<string> = new Set([
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

/**
 * A local image a signature or template keeps in its body as a `data:` address, for an editor that has no message to
 * attach it to. Rejects an image of another type or larger than `MAIL_EMBEDDED_IMAGE_MAX_BYTES` with
 * `MailEmbeddedImageError`.
 */
export function embedEditorImage(
  file: File,
): Promise<{ readonly src: string }> {
  if (!EMBEDDED_IMAGE_TYPES.has(file.type))
    return Promise.reject(new MailEmbeddedImageError('type'));
  if (file.size > MAIL_EMBEDDED_IMAGE_MAX_BYTES)
    return Promise.reject(new MailEmbeddedImageError('size'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') resolve({ src: reader.result });
      else reject(new MailEmbeddedImageError('read'));
    });
    reader.addEventListener('error', () =>
      reject(new MailEmbeddedImageError('read')),
    );
    reader.readAsDataURL(file);
  });
}

/** Why `embedEditorImage` refused a file. */
export class MailEmbeddedImageError extends Error {
  public readonly reason: 'type' | 'size' | 'read';

  public constructor(reason: 'type' | 'size' | 'read') {
    super(`The image could not be embedded (${reason}).`);
    this.name = 'MailEmbeddedImageError';
    this.reason = reason;
  }
}

/** Whether `html` has an image kept in the body as a `data:` address, as a signature's or a template's local image. */
export function hasDataImages(html: string): boolean {
  return /<img\b[^>]*\bsrc\s*=\s*["']?\s*data:/iu.test(html);
}

/**
 * Uploads each `data:` image of `html` with `upload` and points it at the `cid:` the upload answers, so mail apps that
 * do not show `data:` images, such as Gmail on the web, show it as an inline attachment. The same image appearing twice
 * is uploaded once. An image that cannot be read or uploaded keeps its `data:` source and is counted in `failed`.
 */
export async function inlineDataImages(
  html: string,
  upload: (file: File) => Promise<{ readonly cid?: string }>,
): Promise<{ readonly html: string; readonly failed: number }> {
  if (!hasDataImages(html)) return { html, failed: 0 };
  const document = new DOMParser().parseFromString(html, 'text/html');
  const uploads = new Map<string, Promise<string | undefined>>();
  const images = [...document.querySelectorAll('img')].filter((image) =>
    /^\s*data:/iu.test(image.getAttribute('src') ?? ''),
  );
  let failed = 0;
  // One upload at a time: the composer marks itself busy for each, and a body rarely holds more than a few images.
  for (const image of images) {
    const source = (image.getAttribute('src') ?? '').trim();
    let cid = uploads.get(source);
    if (!cid) {
      const file = dataImageFile(source, uploads.size + 1);
      cid = file
        ? upload(file).then(
            (result) => result.cid,
            () => undefined,
          )
        : Promise.resolve(undefined);
      uploads.set(source, cid);
    }
    const reference = await cid;
    if (reference) image.setAttribute('src', reference);
    else failed += 1;
  }
  return { html: document.body.innerHTML, failed };
}

/** The file a `data:image/…` address holds, or `undefined` when it is not one or cannot be decoded. */
function dataImageFile(source: string, index: number): File | undefined {
  const match =
    /^data:(image\/[\w.+-]+)((?:;[^,;]*)*?)(;base64)?,(.*)$/isu.exec(source);
  if (!match) return undefined;
  const [, type = '', , base64, data = ''] = match;
  try {
    const bytes = base64
      ? Uint8Array.from(atob(data.replace(/\s/gu, '')), (character) =>
          character.charCodeAt(0),
        )
      : new TextEncoder().encode(decodeURIComponent(data));
    const mime = type.toLowerCase();
    const extension = mime.slice('image/'.length).replace(/\+.*$/u, '');
    return new File([bytes], `image-${index}.${extension}`, { type: mime });
  } catch {
    return undefined;
  }
}
