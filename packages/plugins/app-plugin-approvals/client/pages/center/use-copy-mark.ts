import { SubmissionController, useToaster } from '@nocobase/app-client';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import type { ApprovalCopy } from '../../../shared/views.js';
import { useApprovalApi } from '../../hooks/use-approval-api.js';
import { errorMessage, throwSubmissionError } from '../../lib/errors.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import {
  COUNTS_QUERY_KEY,
  DOCUMENT_QUERY_KEY,
  TASKS_QUERY_KEY,
} from '../../lib/query-keys.js';

/**
 * Changes whether a copy is read, one request at a time. A retry of the same change sends the original request id;
 * a copy whose status moved on meanwhile starts a change of its own.
 */
export function useCopyMark(documentId: string): {
  readonly marking: boolean;
  /** Turns an unread copy read and a read one unread. */
  readonly mark: (copy: ApprovalCopy) => Promise<void>;
} {
  const api = useApprovalApi();
  const queryClient = useQueryClient();
  const { t } = useApprovalFlowsTranslation();
  const toaster = useToaster();
  const [marking, setMarking] = useState(false);
  const active = useRef(false);
  const attempt = useRef<{
    readonly change: string;
    readonly submission: SubmissionController;
  }>(undefined);
  const mark = async (copy: ApprovalCopy): Promise<void> => {
    if (active.current) return;
    active.current = true;
    setMarking(true);
    const change = `${copy.taskId}|${copy.status}`;
    if (attempt.current?.change !== change)
      attempt.current = { change, submission: new SubmissionController() };
    try {
      await attempt.current.submission.run(
        { taskId: copy.taskId, read: copy.status === 'unread' },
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
    } finally {
      active.current = false;
      setMarking(false);
    }
  };
  return { marking, mark };
}
