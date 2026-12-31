import { useSubmission, useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { Mail, MailOpen } from 'lucide-react';
import type { ReactElement } from 'react';

import { Time } from '#components/person-name';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import { useApprovalApi } from '#hooks/use-approval-api';
import { COUNTS_QUERY_KEY } from '#hooks/use-task-counts';
import { errorMessage, throwSubmissionError } from '#lib/errors';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalCopy } from '../../../shared/views.js';
import { DOCUMENT_QUERY_KEY, TASKS_QUERY_KEY } from './shared.js';

/** Marks one copy read or unread; opening the document never does. The task and its status scope a retry to one intent. */
export function CopyToggle({
  copy,
  documentId,
  variant = 'outline',
}: {
  copy: ApprovalCopy;
  documentId: string;
  variant?: 'default' | 'outline';
}): ReactElement {
  const api = useApprovalApi();
  const queryClient = useQueryClient();
  const { t } = useApprovalFlowsTranslation();
  const toaster = useToaster();
  const submission = useSubmission();
  const unread = copy.status === 'unread';
  const mark = async () => {
    try {
      await submission.run(
        { taskId: copy.taskId, read: unread },
        async (requestId, signal, { taskId, read }) => {
          await api
            .markCopy(taskId, { requestId, read }, signal)
            .catch(throwSubmissionError);
          // The response may be a replay or another window may already have changed the same copy.
          await Promise.all(
            [
              COUNTS_QUERY_KEY,
              TASKS_QUERY_KEY,
              [...DOCUMENT_QUERY_KEY, documentId],
            ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
          );
        },
      );
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
    }
  };
  return (
    <Button
      type='button'
      variant={variant}
      size='sm'
      disabled={submission.submitting}
      onClick={(event) => {
        if (event.detail < 2) void mark();
      }}
    >
      {unread ? <MailOpen aria-hidden /> : <Mail aria-hidden />}
      {t(unread ? 'center.copy.markRead' : 'center.copy.markUnread')}
    </Button>
  );
}

/** One of several copies of a document: which step sent it in which submission, and whether it is read. */
export function CopyStatus({
  copy,
  documentId,
}: {
  copy: ApprovalCopy;
  documentId: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='flex flex-wrap items-center justify-between gap-2 py-2'>
      <div className='flex min-w-0 flex-1 flex-col gap-1'>
        <div className='flex flex-wrap items-center gap-2 text-sm'>
          <StatusBadge status={copy.status} />
          <span className='wrap-anywhere font-medium'>{copy.nodeName}</span>
        </div>
        <div className='flex flex-wrap gap-x-2 text-xs text-muted-foreground'>
          <span>{t('center.copy.round', { seq: copy.runSeq })}</span>
          <Time value={copy.createdAt} />
        </div>
      </div>
      <CopyToggle copy={copy} documentId={documentId} />
    </div>
  );
}
