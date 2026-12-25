import type { ReactNode } from 'react';

import { approvalIcon } from '#lib/approval-icons';
import type { Translate } from '#lib/i18n';
import { OPEN_DOCUMENT_STATES } from '../../../shared/document-status.js';
import type { ApprovalDocumentSummary } from '../../../shared/views.js';
import { DocumentSummary } from './document-summary.js';
import { documentStatus, type ListCard } from './task-list-data.js';

/** A document of one's own as a card. */
export function documentCard(
  t: Translate,
  document: ApprovalDocumentSummary,
  /** When it came to wait for its applicant; "Started by me" shows none, as its summary has the submission time. */
  time = '',
  badges?: ReactNode,
): ListCard {
  const open = (OPEN_DOCUMENT_STATES as readonly string[]).includes(
    document.status,
  );
  return {
    documentId: document.id,
    card: {
      // Tasks are numbered separately, and a list that shows both looks its cards up by id.
      id: `document-${document.id}`,
      title: document.title,
      status: open ? 'pending' : 'completed',
      ...documentStatus(t, document),
      time,
      subject: document.approvalKey,
      subjectLabel: document.name,
      icon: approvalIcon(document.icon),
      summary: (
        <DocumentSummary
          document={document}
          badges={badges}
          applicant={false}
        />
      ),
    },
  };
}
