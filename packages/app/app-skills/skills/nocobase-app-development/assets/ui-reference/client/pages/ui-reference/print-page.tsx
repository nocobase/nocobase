// Standalone page pattern (no shell): when a page must fill the window on its own, such as a printable summary.
// It is declared with `layout: 'none'`, so the shell's breadcrumb is absent and BackButton is the way back; under
// the shell a page never renders BackButton (page.md section 7). Uses PageContainer, BackButton, PageHeader, FieldList.
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { useParams } from 'react-router';
import { BackButton } from '#components/back-button';
import { Loading } from '#components/loading';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { useListData } from '#hooks/use-list-data';
import { FieldList } from './fields.js';
import { API, useProjectFormat, type Project } from './model.js';

export default function UiReferencePrintPage(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const { id = '' } = useParams();
  const request = useListData<{ data: Project }>(
    `${API}/${encodeURIComponent(id)}`,
  );
  const project = request.error ? undefined : request.data?.data;
  return (
    <PageContainer>
      {/* An explicit destination: this page is declared beside the list, under one parent, the record's page. */}
      <BackButton to={`/ui-reference/${encodeURIComponent(id)}`} />
      <PageHeader
        title={project?.name ?? t('uiReference.printTitle')}
        description={t('uiReference.printTitle')}
        actions={
          project ? (
            <Button onClick={() => window.print()}>
              {t('uiReference.print')}
            </Button>
          ) : undefined
        }
      />
      {request.error ? (
        <Alert variant='destructive'>
          <AlertDescription>{t('uiReference.failed')}</AlertDescription>
        </Alert>
      ) : project ? (
        <FieldList
          items={[
            {
              label: t('uiReference.status'),
              value: format.status(project.status),
            },
            { label: t('uiReference.owner'), value: project.owner },
            {
              label: t('uiReference.dueDate'),
              value: project.dueDate ? format.date(project.dueDate) : null,
            },
            {
              label: t('uiReference.amount'),
              value:
                project.amount === null ? null : format.amount(project.amount),
            },
            {
              label: t('uiReference.descriptionField'),
              value: project.description,
              wide: true,
            },
          ]}
        />
      ) : (
        <Loading label={t('uiReference.loading')} className='min-h-24' />
      )}
    </PageContainer>
  );
}
