import { Mail, MailOpen } from 'lucide-react';
import type { ReactElement } from 'react';

import { Time } from '#components/person-name';
import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalCopy } from '../../../shared/views.js';
import { useCopyMark } from './use-copy-mark.js';

/** What marking a copy does next, as its button and its menu item say it. */
export function CopyMarkLabel({ copy }: { copy: ApprovalCopy }): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const unread = copy.status === 'unread';
  return (
    <>
      {unread ? <MailOpen aria-hidden /> : <Mail aria-hidden />}
      <span>
        {t(unread ? 'center.copy.markRead' : 'center.copy.markUnread')}
      </span>
    </>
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
  const { marking, mark } = useCopyMark(documentId);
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
      <Button
        type='button'
        variant='outline'
        size='sm'
        disabled={marking}
        onClick={(event) => {
          if (event.detail < 2) void mark(copy);
        }}
      >
        <CopyMarkLabel copy={copy} />
      </Button>
    </div>
  );
}
