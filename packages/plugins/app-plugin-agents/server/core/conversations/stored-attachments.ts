import {
  isInlineImage,
  type MessageAttachment,
} from '../../../shared/conversations.js';

/** What a message keeps of each file it was sent with (`agConversationMessages.attachments`). */
export interface StoredAttachment {
  readonly id: string;
  readonly filename: string;
  readonly ext: string;
  readonly mimeType: string;
  readonly size: number;
}

/** The content route of a file, with the application's base path. */
export function chatAttachmentUrl(basePath: string, id: string): string {
  return `${basePath.replace(/\/+$/u, '')}/api/agents/chatAttachments/${encodeURIComponent(id)}/content`;
}

/** A file as the API answers it. */
export function attachmentView(
  basePath: string,
  file: StoredAttachment,
): MessageAttachment {
  const contentUrl = chatAttachmentUrl(basePath, file.id);
  return {
    id: file.id,
    filename: file.filename,
    ext: file.ext,
    mimeType: file.mimeType,
    size: Number(file.size),
    contentUrl,
    downloadUrl: `${contentUrl}?download=true`,
    previewable: isInlineImage(file.mimeType, file.ext),
  };
}

/** What a message stored as its files; anything malformed is left out. */
export function storedAttachments(value: unknown): StoredAttachment[] {
  if (typeof value === 'string') {
    try {
      return storedAttachments(JSON.parse(value) as unknown);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown): StoredAttachment[] => {
    if (typeof item !== 'object' || item === null) return [];
    const record = item as Record<string, unknown>;
    return typeof record.id === 'string' && typeof record.filename === 'string'
      ? [
          {
            id: record.id,
            filename: record.filename,
            ext: typeof record.ext === 'string' ? record.ext : '',
            mimeType:
              typeof record.mimeType === 'string'
                ? record.mimeType
                : 'application/octet-stream',
            size: Number(record.size ?? 0),
          },
        ]
      : [];
  });
}
