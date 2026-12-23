/**
 * Documents management (ui.md 5.15): the second tab of approval management, every document across approvals for whoever
 * holds `documents/view`. Commercial extensions inject admin actions (handover, unassigned queue, etc.) via slots.
 */
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { useMemo, type ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RefreshButton } from '#components/refresh-button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { useApprovalSlots } from '#extensions/slots';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import { DocumentsTable } from './documents-table.js';
import { adminPath } from './paths.js';
import { AdminSections } from './sections.js';

export default function ApprovalDocumentsPage(): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const { t } = useApprovalFlowsTranslation();
  const access = useFlowAccess();
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: ['approvalFlows'] }) > 0;
  const onRefresh = (): void => {
    void queryClient.refetchQueries({
      queryKey: ['approvalFlows'],
      type: 'active',
    });
  };
  usePageBreadcrumb(
    useMemo(
      () => [
        { label: t('nav.admin'), to: adminPath() },
        { label: t('admin.sections.documents') },
      ],
      [t],
    ),
  );
  const documentActions =
    access.documents && approvalClientSlots.adminDocumentsActions.length > 0 ? (
      <>
        {approvalClientSlots.adminDocumentsActions.map((Action) => (
          <Action
            key={Action.displayName || Action.name || 'admin-doc-action'}
            onRefresh={onRefresh}
          />
        ))}
      </>
    ) : undefined;
  return (
    <PageContainer>
      <PageHeader
        title={t('nav.admin')}
        description={t('admin.list.subtitle')}
        actions={
          access.documents ? (
            <RefreshButton
              label={t('center.detail.refresh')}
              refreshing={fetching}
              onRefresh={onRefresh}
            />
          ) : undefined
        }
      />
      <AdminSections value='documents' />
      {access.loading ? (
        <Skeleton className='h-12' />
      ) : access.documents ? (
        <DocumentsTable actions={documentActions} />
      ) : (
        <Empty className='border'>
          <EmptyHeader>
            <EmptyTitle>{t('admin.documents.denied')}</EmptyTitle>
            <EmptyDescription>
              {t('admin.documents.deniedHint')}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </PageContainer>
  );
}
