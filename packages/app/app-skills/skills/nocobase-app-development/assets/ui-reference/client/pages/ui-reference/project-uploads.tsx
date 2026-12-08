// The files people upload in the project form, shown on the detail page and in the drawer.
// Uses the template's file components (#extensions/nocobase-file-component-ui): FilePreviewField for image
// thumbnails that open a preview, FileList for every file with preview and download, and, in the drawer, FileThumbnail
// buttons opening FilePreviewDialog. They take file records with a `contentUrl`, which the server adds. Files the
// system attaches itself, such as an export's CSV, show in AttachmentList instead (project-files.tsx).
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import {
  FileList,
  FilePreviewDialog,
  FilePreviewField,
  FileThumbnail,
  type FileRecord,
} from '#extensions/nocobase-file-component-ui/index';
import { Loading } from '#components/loading';
import { Button } from '#components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { useListData } from '#hooks/use-list-data';
import { API, uploadsScope } from './model.js';

/** Reads the project's uploaded files; each view below shows them its own way. */
function useProjectUploads(projectId: string) {
  return useListData<{ data: FileRecord[] }>(
    `${API}/${encodeURIComponent(projectId)}/files`,
    { scopes: [uploadsScope(projectId)] },
  );
}

/** The detail page's Card: thumbnails of the images first, then every file as a row. */
export function ProjectUploads({
  projectId,
}: {
  readonly projectId: string;
}): ReactElement {
  const { t } = useTranslation();
  const request = useProjectUploads(projectId);
  const files = request.error ? undefined : request.data?.data;
  const images = files?.filter((file) => file.mimeType.startsWith('image/'));
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('uiReference.uploads')}</CardTitle>
        <CardDescription>{t('uiReference.uploadsHint')}</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        {request.error ? (
          <div className='flex flex-wrap items-center gap-2 text-sm'>
            <p className='text-destructive'>{t('uiReference.uploadsFailed')}</p>
            <Button variant='outline' size='sm' onClick={request.reload}>
              {t('uiReference.retry')}
            </Button>
          </div>
        ) : files ? (
          <>
            {images?.length ? <FilePreviewField files={images} /> : null}
            <FileList
              files={files}
              emptyState={
                <p className='text-sm text-muted-foreground'>
                  {t('uiReference.noUploads')}
                </p>
              }
            />
          </>
        ) : (
          <Loading label={t('uiReference.loading')} className='min-h-12' />
        )}
      </CardContent>
    </Card>
  );
}

/** The drawer's compact row: one thumbnail button per file, opening the preview at that file. */
export function ProjectUploadThumbnails({
  projectId,
}: {
  readonly projectId: string;
}): ReactElement | null {
  const { t } = useTranslation();
  const request = useProjectUploads(projectId);
  const [preview, setPreview] = useState<number>();
  const files = request.error ? undefined : request.data?.data;
  if (!files?.length) return null;
  return (
    <section className='flex flex-col gap-2'>
      <h3 className='text-sm text-muted-foreground'>
        {t('uiReference.uploads')}
      </h3>
      <div className='flex flex-wrap gap-2'>
        {files.map((file, index) => (
          <Button
            key={file.id}
            variant='ghost'
            className='size-16 p-0'
            aria-label={t('uiReference.previewFile', { name: file.filename })}
            onClick={() => setPreview(index)}
          >
            <FileThumbnail file={file} alt='' />
          </Button>
        ))}
      </div>
      <FilePreviewDialog
        files={files}
        initialIndex={preview ?? 0}
        open={preview !== undefined}
        onOpenChange={(open) => {
          if (!open) setPreview(undefined);
        }}
      />
    </section>
  );
}
