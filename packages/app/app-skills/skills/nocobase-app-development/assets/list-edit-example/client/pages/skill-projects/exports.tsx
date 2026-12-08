import {
  resolveAppUrl,
  resolveListState,
  useApiClient,
  useSubmission,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, type ReactElement } from 'react';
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
import { projectExportsScope } from './scopes.js';

export interface ProjectExport {
  id: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  processed: number;
  total: number | null;
  fileName: string | null;
  createdAt: string;
}

/**
 * A project's exports: an action that starts one on the server, the latest task's progress from its record while it
 * is not done, and the completed files to download. The list of exports has its own states, so they render through
 * ListFeedback.
 */
export function ProjectExports({
  projectId,
}: {
  readonly projectId: string;
}): ReactElement {
  const { t } = useTranslation();
  const api = useApiClient();
  const toaster = useToaster();
  const { session } = useAuthentication();
  const path = `skillProjects/${encodeURIComponent(projectId)}/exports`;
  const request = useListData<{ data: ProjectExport[] }>(path, {
    scopes: [projectExportsScope(projectId)],
  });
  const exports = request.data?.data;
  const latest = exports?.[0];
  const working = latest?.status === 'queued' || latest?.status === 'running';
  // The task runs on the server: read its record again until it is done.
  useEffect(() => {
    if (!working) return;
    const timer = setTimeout(request.reload, 1000);
    return () => clearTimeout(timer);
  }, [working, request.data, request.reload]);
  const submission = useSubmission({
    scope: `${session?.user.id}:skillProjects:${projectId}:export`,
  });
  const start = async () => {
    try {
      const started = await submission.run({ projectId }, (key, signal) =>
        api.request<{ data: ProjectExport }>({
          path,
          method: 'POST',
          headers: { 'Idempotency-Key': key },
          signal,
        }),
      );
      if (!started) return;
      toaster.show({
        type: 'success',
        title: t('skillProjects.exportStarted'),
      });
      request.reload();
    } catch {
      // An unknown outcome keeps the same operation key, so trying again never starts a second export.
      toaster.show({
        type: 'error',
        title: t('skillProjects.exportStartFailed'),
      });
    }
  };
  const state = resolveListState(
    {
      data: request.data,
      error: request.error,
      isPending: request.loading && !request.data,
    },
    exports?.length ?? 0,
  );
  const files: AttachmentFile[] = (exports ?? [])
    .filter((item) => item.status === 'completed' && item.fileName)
    .map((item) => {
      // Same-origin and signed in, so a plain link downloads the file.
      const url = resolveAppUrl(`api/${path}/${item.id}/file`);
      return {
        id: item.id,
        name: item.fileName!,
        url,
        downloadUrl: url,
        image: false,
      };
    });
  // A read-only list uses only these words; the upload and removal ones never show.
  const labels: AttachmentLabels = {
    title: t('skillProjects.exportedFiles'),
    images: t('skillProjects.exportedFiles'),
    files: t('skillProjects.exportedFiles'),
    preview: t('skillProjects.downloadFile'),
    download: t('skillProjects.downloadFile'),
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
        <CardTitle>{t('skillProjects.exportsTitle')}</CardTitle>
        <CardDescription>
          {t('skillProjects.exportsDescription')}
        </CardDescription>
        <CardAction>
          {/* A page action with a real busy state: PendingButton, outline because Edit is the page's primary. */}
          <PendingButton
            variant='outline'
            busy={submission.submitting}
            pendingLabel={t('skillProjects.exporting')}
            onClick={() => void start()}
          >
            {t('skillProjects.exportAction')}
          </PendingButton>
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-col gap-4'>
        <ListFeedback
          state={state}
          identity={path}
          empty={t('skillProjects.noExports')}
        >
          {latest && latest.status !== 'completed' ? (
            <TaskProgress
              status={latest.status}
              label={t('skillProjects.exportLabel')}
              processed={latest.processed}
              // Unknown until the job starts: an indeterminate bar, never a placeholder 0%.
              total={latest.total}
              continuesInBackground
              message={
                latest.status === 'failed'
                  ? t('skillProjects.exportRunFailed')
                  : undefined
              }
            />
          ) : null}
          <AttachmentList files={files} labels={labels} />
        </ListFeedback>
      </CardContent>
    </Card>
  );
}
