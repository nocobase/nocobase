/** An approval's state in approval management (ui.md 5.1, 5.3): enabled or disabled. */
import type { ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalFlowOverview } from '../../../shared/management-views.js';

export function ApprovalStatusBadge({
  overview,
}: {
  overview: ApprovalFlowOverview;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return overview.enabled ? (
    <Badge>{t('admin.status.enabled')}</Badge>
  ) : (
    <Badge variant='secondary'>{t('admin.status.disabled')}</Badge>
  );
}
