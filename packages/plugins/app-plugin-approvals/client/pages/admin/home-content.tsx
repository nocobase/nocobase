/**
 * Approval management's entry (ui.md 2): it renders no tabs of its own and opens the first tab the person may view:
 * flows (`flows/view`), items (`documents/view`), then the extensions' tabs. The page grant alone opens none of them,
 * so it says what is missing instead. Its tabs and the designer render below it.
 */
import type { ReactElement } from 'react';
import { Navigate, useLocation, useOutlet } from 'react-router';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { ADMIN_DOCUMENTS_PATH, ADMIN_FLOWS_PATH } from './paths.js';
import { VisibleAdminSections } from './sections.js';

function NoSections(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <PageContainer>
      <PageHeader
        title={t('nav.admin')}
        description={t('admin.list.subtitle')}
      />
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{t('admin.home.denied')}</EmptyTitle>
          <EmptyDescription>{t('admin.home.deniedHint')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </PageContainer>
  );
}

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
  const own = access.view
    ? ADMIN_FLOWS_PATH
    : access.documents
      ? ADMIN_DOCUMENTS_PATH
      : undefined;
  if (own) return <Navigate replace to={{ pathname: own, search }} />;
  return (
    <VisibleAdminSections>
      {([first]) =>
        first ? (
          <Navigate replace to={{ pathname: first.path, search }} />
        ) : (
          <NoSections />
        )
      }
    </VisibleAdminSections>
  );
}
