/**
 * Route `/settings/organization/departments` (`@nocobase/app-plugin-organization:departments`), and the same page in the business menu (`menuDepartments`) when the application mounts it there. The page composes the
 * header and `DepartmentsView`, which loads the tree and carries every change; an application that ejects this file
 * keeps that behavior and rearranges the frame.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { DepartmentsView } from '@nocobase/app-plugin-organization/client/page-kit';

export default function OrganizationDepartmentsPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-organization');
  return (
    <PageContainer>
      <PageHeader
        title={t('departments.title')}
        description={t('departments.description')}
      />
      <DepartmentsView />
    </PageContainer>
  );
}
