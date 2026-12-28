import {
  resolveListState,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement } from 'react';
import {
  AttachmentList,
  type AttachmentFile,
  type AttachmentLabels,
} from '#components/attachment-list';
import { ListFeedback } from '#components/list-feedback';
import { PendingButton } from '#components/pending-button';
import { TaskProgress } from '#components/task-progress';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { useListData } from '#hooks/use-list-data';
import {
  API,
  exportsScope,
  fileUrl,
  filesScope,
  type ProjectExport,
  type ProjectFile,
} from './model.js';

/**
 * A project's files, read-only in an AttachmentList, with an Export action that starts a server task: its progress
 * shows from the task's record in TaskProgress, and the finished CSV joins the files. The file list has its own
 * states, so they render through ListFeedback.
 */
export function ProjectFiles({
  projectId,
}: {
  readonly projectId: string;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const base = `${API}/${encodeURIComponent(projectId)}`;
  const files = useListData<{ data: ProjectFile[] }>(`${base}/attachments`, {
    scopes: [filesScope(projectId)],
  });
  const exports = useListData<{ data: ProjectExport[] }>(`${base}/exports`, {
    scopes: [exportsScope(projectId)],
  });
  const latest = exports.data?.data[0];
  const working = latest?.status === 'queued' || latest?.status === 'running';
  // The task runs on the server: read its record again until it is done, then read the files once.
  const wasWorking = useRef(false);
  const reloadExports = exports.reload;
  const reloadFiles = files.reload;
  useEffect(() => {
    if (working) {
      wasWorking.current = true;
      const timer = setTimeout(reloadExports, 1000);
      return () => clearTimeout(timer);
    }
    if (wasWorking.current) {
      wasWorking.current = false;
      reloadFiles();
    }
  }, [working, exports.data, reloadExports, reloadFiles]);
  const submission = useSubmission({
    scope: `${session?.user.id}:uiReference:${projectId}:export`,
  });
  const start = async () => {
    try {
      const started = await submission.run({ projectId }, (key, signal) =>
        api.request<{ data: ProjectExport }>({
          path: `${base}/exports`,
          method: 'POST',
          headers: { 'Idempotency-Key': key },
          signal,
        }),
      );
      if (!started) return;
      toaster.show({ type: 'success', title: t('uiReference.exportStarted') });
      // Expect a finished task: read the files once it is done, even if it finishes before the next read.
      wasWorking.current = true;
      exports.reload();
    } catch {
      // An unknown outcome keeps the same operation key, so trying again never starts a second export.
      toaster.show({
        type: 'error',
        title: t('uiReference.exportStartFailed'),
      });
    }
  };
  const state = resolveListState(
    {
      data: files.data,
      error: files.error,
      isPending: files.loading && !files.data,
    },
    files.data?.data.length ?? 0,
  );
  const attachments: AttachmentFile[] = (files.data?.data ?? []).map((file) => {
    const url = fileUrl(projectId, file.id);
    return {
      id: file.id,
      name: file.name,
      size: file.size,
      url,
      downloadUrl: url,
      image: false,
    };
  });
  // A read-only list uses only these words; the upload and removal ones never show.
  const labels: AttachmentLabels = {
    title: t('uiReference.files'),
    images: t('uiReference.files'),
    files: t('uiReference.files'),
    preview: t('uiReference.downloadFile'),
    download: t('uiReference.downloadFile'),
    pending: '',
    upload: '',
    remove: '',
    uploading: '',
    removeTitle: '',
    removeDescription: '',
    removeConfirm: '',
    cancel: '',
    previous: '',
    next: '',
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('uiReference.files')}</CardTitle>
        <CardDescription>{t('uiReference.filesDescription')}</CardDescription>
        <CardAction>
          {/* A page action that waits on the server: PendingButton. Outline, because Edit is the page's primary. */}
          <PendingButton
            variant='outline'
            busy={submission.submitting}
            pendingLabel={t('uiReference.exporting')}
            onClick={() => void start()}
          >
            {t('uiReference.exportAction')}
          </PendingButton>
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        {latest && latest.status !== 'completed' ? (
          <TaskProgress
            status={latest.status}
            label={t('uiReference.exportLabel')}
            processed={latest.processed}
            // Unknown until the job starts: an indeterminate bar, never a placeholder 0%.
            total={latest.total}
            continuesInBackground
            message={
              latest.status === 'failed'
                ? t('uiReference.exportRunFailed')
                : undefined
            }
          />
        ) : null}
        <ListFeedback
          state={state}
          identity={`${base}/attachments`}
          empty={t('uiReference.noFiles')}
          // Inside a card, so the short density.
          placeholder={{ density: 'inline' }}
          onRetry={files.reload}
          busy={files.loading}
        >
          <AttachmentList files={attachments} labels={labels} locale={locale} />
        </ListFeedback>
      </CardContent>
    </Card>
  );
}
