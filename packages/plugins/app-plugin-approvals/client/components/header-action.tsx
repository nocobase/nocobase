import { ClipboardCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { useLocation } from 'react-router';

import { todoCount, useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { CENTER_PATH, tasksPath } from '../paths.js';
import { ButtonLink } from './button-link.js';

/**
 * The header's approval center button (ui.md section 2): the count is everything waiting on the viewer, as its badge
 * shows it (`useApprovalTodoBadge`); selected on the center's pages.
 */
export function ApprovalTodoHeaderAction(): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const total = todoCount(useTaskCounts());
  const location = useLocation();
  const active = location.pathname.startsWith(CENTER_PATH);
  const title =
    total === undefined
      ? t('nav.center')
      : `${t('nav.center')} (${new Intl.NumberFormat(i18n.language).format(total)})`;
  return (
    <ButtonLink
      variant={active ? 'secondary' : 'ghost'}
      size='icon'
      aria-label={title}
      aria-current={active ? 'page' : undefined}
      title={title}
      to={tasksPath('pending')}
    >
      <ClipboardCheck aria-hidden />
    </ButtonLink>
  );
}
