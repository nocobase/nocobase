/**
 * Route `/settings/organization/members` (`@nocobase/app-plugin-organization:members`), and the same page in the business menu (`menuMembers`) when the application mounts it there. The page composes the header
 * and `MembersView`, which loads the tree and the member list and carries every change; an application that ejects
 * this file keeps that behavior and rearranges the frame.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { MembersView } from '@nocobase/app-plugin-organization/client/page-kit';

export default function OrganizationMembersPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-organization');
  return (
    <PageContainer>
      <PageHeader
        title={t('members.title')}
        description={t('members.description')}
      />
      <MembersView />
    </PageContainer>
  );
}
