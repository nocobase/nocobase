import { useSubmission, useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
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

/** Only rendered for server-provided copies. The task and its current status scope a retry to one intent. */
export function CopyStatus({
  copy,
  documentId,
}: {
  copy: ApprovalCopy;
  documentId: string;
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
      {/* Keep the second click above the card's stretched link even while disabled. */}
      <Button
        type='button'
        className='relative z-10 disabled:pointer-events-auto'
        variant='outline'
        size='sm'
        disabled={submission.submitting}
        onClick={(event) => {
          if (event.detail < 2) void mark();
        }}
      >
        {t(unread ? 'center.copy.markRead' : 'center.copy.markUnread')}
      </Button>
    </div>
  );
}
