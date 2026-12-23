import type { ReactElement, ReactNode } from 'react';

import { People, Time } from '#components/person-name';
import { TaskSummaryFields } from '#extensions/nocobase-task-center-ui/index';
import { formatShownValue, formatValue } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalDocumentSummary } from '../../../shared/views.js';

/** What a card says of its document: its applicant or submission time, current step, number and first fields. */
export function DocumentSummary({
  document,
  badges,
  applicant = true,
}: {
  document: ApprovalDocumentSummary;
  badges?: ReactNode;
  applicant?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const items: [string, ReactNode][] = [];
  if (applicant && document.initiator)
    items.push([
      t('center.list.applicant'),
      <People key='applicant' people={[document.initiator]} />,
    ]);
  // A task's card already says when it arrived; a document of one's own says when it was submitted.
  if (!applicant && document.startedAt)
    items.push([
      t('center.list.submitted'),
      <Time key='submitted' value={document.startedAt} />,
    ]);
  if (document.status === 'running' && document.currentNodeName)
    items.push([t('center.info.current'), document.currentNodeName]);
  if (document.refKey) items.push([t('center.list.number'), document.refKey]);
  for (const [name, value] of Object.entries(document.summary).slice(0, 3)) {
    const display = document.summaryDisplay?.[name];
    items.push([
      document.summaryTitles[name] ?? name,
      display ? formatShownValue(t, display, value) : formatValue(t, value),
    ]);
  }
  return (
    <>
      {badges ? <div className='flex flex-wrap gap-1.5'>{badges}</div> : null}
      {items.length ? <TaskSummaryFields items={items} /> : null}
    </>
  );
}
