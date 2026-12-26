import type { ReactElement } from 'react';

import { formatPeople, formatTime } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalUserRef } from '../../shared/views.js';

export function People({
  people,
}: {
  people: readonly (ApprovalUserRef | null | undefined)[];
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { text, title } = formatPeople(t, people);
  return <span title={title}>{text}</span>;
}

export function Time({
  value,
}: {
  value: string | null | undefined;
}): ReactElement | null {
  const { i18n } = useApprovalFlowsTranslation();
  const { text, title } = formatTime(value, i18n.language);
  if (!text) return null;
  return (
    <time dateTime={value ?? undefined} title={title}>
      {text}
    </time>
  );
}
