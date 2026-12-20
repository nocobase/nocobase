/**
 * Approval management's entry (ui.md 2): it renders no tabs of its own and opens the approvals tab for whoever may
 * view approvals (`documents/view`), otherwise the flows tab. Its tabs and the designer render below it.
 */
import type { ReactElement } from 'react';
import { Navigate, useLocation, useOutlet } from 'react-router';

import { PageContainer } from '#components/page-container';
import { Skeleton } from '#components/ui/skeleton';
import { useFlowAccess } from '#hooks/use-flow-access';
import { ADMIN_DOCUMENTS_PATH, ADMIN_FLOWS_PATH } from './paths.js';

export default function ApprovalManagementHome(): ReactElement {
  const outlet = useOutlet();
  const access = useFlowAccess();
  const { search } = useLocation();
  if (outlet) return outlet;
  if (access.loading)
    return (
      <PageContainer>
        <Skeleton className='h-12 w-80' />
        <Skeleton className='h-96' />
      </PageContainer>
    );
  return (
    <Navigate
      replace
      to={{
        pathname: access.view ? ADMIN_FLOWS_PATH : ADMIN_DOCUMENTS_PATH,
        search,
      }}
    />
  );
}
