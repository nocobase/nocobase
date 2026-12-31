import { useCallback, useRef, useState, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Input } from '#components/ui/input';
import { useApprovalApi } from '#hooks/use-approval-api';
import type { AttachmentTarget } from '#lib/api';
import { asRecord } from '#lib/document-history';
import { download } from '#lib/download';
import { errorMessage } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalAttachmentRef } from '../../shared/views.js';

const PREVIEW_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
]);

function attachmentRefs(value: unknown): ApprovalAttachmentRef[] {
  return (
    Array.isArray(value) ? (value as readonly unknown[]) : [value]
  ).flatMap((value) => {
    const ref = asRecord(value);
    const fileId = ref?.['fileId'];
    const filename = ref?.['filename'];
    const mimeType = ref?.['mimeType'];
    const size = ref?.['size'];
    return typeof fileId === 'string' &&
      typeof filename === 'string' &&
      typeof mimeType === 'string' &&
      typeof size === 'number'
      ? [{ fileId, filename, mimeType, size }]
      : [];
  });
}

export function AttachmentField({
  id,
  value,
  target,
  multiple = false,
  onChange,
}: {
  id?: string | undefined;
  value: unknown;
  target: AttachmentTarget | undefined;
  multiple?: boolean;
  onChange?: ((value: unknown) => void) | undefined;
}): ReactElement {
  const api = useApprovalApi();
  const { t } = useApprovalFlowsTranslation();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{ blob: Blob; filename: string }>();
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const refs = attachmentRefs(value);
  const documentId =
    target && 'documentId' in target ? target.documentId : undefined;
  const run = async (work: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await work();
    } catch (error) {
      setError(errorMessage(t, error));
    } finally {
      setBusy(false);
    }
  };
  const update = (files: readonly ApprovalAttachmentRef[]) =>
    onChange?.(multiple ? files : (files[0] ?? null));

  return (
    <div className='grid gap-2'>
      {refs.length ? (
        <ul className='grid gap-1'>
          {refs.map((file) => (
            <li
              key={file.fileId}
              className='flex flex-wrap items-center gap-x-2 break-all'
            >
              <span>{file.filename}</span>
              {documentId &&
              !file.fileId.startsWith('source:') &&
              !pending.has(file.fileId) ? (
                <>
                  {PREVIEW_TYPES.has(file.mimeType) ? (
                    <Button
                      size='xs'
                      variant='link'
                      disabled={busy}
                      aria-label={t('center.files.previewName', {
                        name: file.filename,
                      })}
                      onClick={() =>
                        void run(async () => {
                          const bytes = await api.downloadAttachment(
                            documentId,
                            file.fileId,
                          );
                          setPreview({
                            blob: bytes.slice(0, bytes.size, file.mimeType),
                            filename: file.filename,
                          });
                        })
                      }
                    >
                      {t('center.files.preview')}
                    </Button>
                  ) : null}
                  <Button
                    size='xs'
                    variant='link'
                    disabled={busy}
                    aria-label={t('center.files.downloadName', {
                      name: file.filename,
                    })}
                    onClick={() =>
                      void run(async () => {
                        download(
                          await api.downloadAttachment(documentId, file.fileId),
                          file.filename,
                        );
                      })
                    }
                  >
                    {t('center.files.download')}
                  </Button>
                </>
              ) : null}
              {onChange ? (
                <Button
                  size='xs'
                  variant='ghost'
                  disabled={busy}
                  aria-label={t('center.files.removeName', {
                    name: file.filename,
                  })}
                  onClick={() =>
                    update(refs.filter((item) => item.fileId !== file.fileId))
                  }
                >
                  {t('center.files.remove')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : !onChange ? (
        <span>—</span>
      ) : null}
      {onChange ? (
        <>
          <Button
            id={id}
            variant='outline'
            className='justify-self-start'
            disabled={busy || !target}
            onClick={() => picker.current?.click()}
          >
            {t('admin.fieldDesigner.chooseFile')}
          </Button>
          <Input
            ref={picker}
            hidden
            type='file'
            multiple={multiple}
            disabled={busy || !target}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (!target || files.length === 0) return;
              void run(async () => {
                const added: ApprovalAttachmentRef[] = [];
                for (const file of files)
                  added.push(await api.uploadAttachment(file, target));
                setPending(
                  (current) =>
                    new Set([...current, ...added.map((item) => item.fileId)]),
                );
                update(multiple ? [...refs, ...added] : added);
              });
            }}
          />
        </>
      ) : null}
      {error ? (
        <p role='alert' className='text-xs text-destructive'>
          {error}
        </p>
      ) : null}
      {preview ? (
        <AttachmentPreview
          preview={preview}
          onClose={() => setPreview(undefined)}
        />
      ) : null}
    </div>
  );
}

function AttachmentPreview({
  preview,
  onClose,
}: {
  preview: { blob: Blob; filename: string };
  onClose: () => void;
}): ReactElement {
  const showImage = useCallback(
    (image: HTMLImageElement | null) => {
      if (!image) return;
      const url = URL.createObjectURL(preview.blob);
      image.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [preview.blob],
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle className='break-all'>{preview.filename}</DialogTitle>
          <DialogDescription className='sr-only'>
            {preview.filename}
          </DialogDescription>
        </DialogHeader>
        <img
          ref={showImage}
          alt={preview.filename}
          className='max-h-[70dvh] w-full object-contain'
        />
      </DialogContent>
    </Dialog>
  );
}
