// Detail page pattern (independent page): when a record has many fields, sections or actions of its own. Its Status
// card is the record status flow pattern (status-flow.tsx), apart from Edit; its Uploads card shows the files
// uploaded in the form with the template's file components (project-uploads.tsx).
// Uses RouteChildPage (covers the list; the shell shows the parent as breadcrumbs and, on a phone, a named arrow, so
// no BackButton here), PageHeader with one primary (Edit), Loading, FieldList (two-column label–value, "—"),
// StatusBadge, LongText, and the files section: AttachmentList, TaskProgress, PendingButton, ListFeedback. Its Budget
// button opens the master–detail page (master-detail.tsx).
import { ApiClientError, usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  Link,
  Outlet,
  useLocation,
  useParams,
  useResolvedPath,
} from 'react-router';
import { Loading } from '#components/loading';
import { LongText } from '#components/long-text';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RouteChildPage } from '#components/route-child-page';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '#components/ui/card';
import { useListData } from '#hooks/use-list-data';
import { TABLE_URL_KEYS } from '#hooks/use-table-url-state';
import { useAncestorSearch } from '../../routing/route-context.js';
import { FieldList } from './fields.js';
import { API, projectScope, useProjectFormat, type Project } from './model.js';
import { ProjectFiles } from './project-files.js';
import { ProjectUploads } from './project-uploads.js';
import { ProjectStatusFlow } from './status-flow.js';
import { ProjectStatusBadge } from './status-badge.js';

export default function UiReferenceDetailPage(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const { id = '' } = useParams();
  const location = useLocation();
  const owner = useResolvedPath('..').pathname;
  // The list's own keys, so the breadcrumb returns to the list as it was, also after a reload.
  const ownerSearch = useAncestorSearch(owner, TABLE_URL_KEYS);
  const request = useListData<{ data: Project }>(
    `${API}/${encodeURIComponent(id)}`,
    { scopes: [projectScope(id)] },
  );
  const project = request.error ? undefined : request.data?.data;
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  // The parent and the current title exist before the record loads (L6).
  usePageBreadcrumb([
    {
      label: t('uiReference.title'),
      to: { pathname: owner, search: ownerSearch },
    },
    { label: project?.name ?? t('uiReference.detail') },
  ]);
  return (
    <RouteChildPage>
      <PageContainer>
        <PageHeader
          title={project?.name ?? t('uiReference.detail')}
          actions={
            project ? (
              <>
                <Button
                  variant='outline'
                  render={<Link to='print' />}
                  nativeButton={false}
                >
                  {t('uiReference.printAction')}
                </Button>
                {/* The budget lines of this project: the master–detail page. */}
                <Button
                  variant='outline'
                  render={
                    <Link
                      to={{ pathname: 'budget', search: location.search }}
                    />
                  }
                  nativeButton={false}
                >
                  {t('uiReference.budgetTitle')}
                </Button>
                <Button
                  render={
                    <Link to={{ pathname: 'edit', search: location.search }} />
                  }
                  nativeButton={false}
                >
                  {t('uiReference.editAction')}
                </Button>
              </>
            ) : undefined
          }
        />
        {request.error ? (
          <Alert variant='destructive'>
            <AlertDescription className='flex flex-col items-start gap-2'>
              <p>
                {t(
                  status === 404
                    ? 'uiReference.gone'
                    : status === 403
                      ? 'uiReference.denied'
                      : status === 401
                        ? 'uiReference.expired'
                        : 'uiReference.failed',
                )}
              </p>
              {[401, 403, 404].includes(status ?? 0) ? null : (
                <Button variant='outline' onClick={request.reload}>
                  {t('uiReference.retry')}
                </Button>
              )}
            </AlertDescription>
          </Alert>
        ) : project ? (
          <div className='flex flex-col gap-6'>
            {/* A page with many fields groups them in sections, each a Card with a title. */}
            <Card>
              <CardHeader>
                <CardTitle>{t('uiReference.overview')}</CardTitle>
              </CardHeader>
              <CardContent>
                <FieldList
                  items={[
                    {
                      label: t('uiReference.status'),
                      value: <ProjectStatusBadge status={project.status} />,
                    },
                    { label: t('uiReference.owner'), value: project.owner },
                    {
                      label: t('uiReference.dueDate'),
                      value: project.dueDate
                        ? format.date(project.dueDate)
                        : null,
                    },
                    {
                      label: t('uiReference.amount'),
                      value:
                        project.amount === null ? null : (
                          <span className='tabular-nums'>
                            {format.amount(project.amount)}
                          </span>
                        ),
                    },
                    {
                      label: t('uiReference.descriptionField'),
                      // A long text where there is room: a few lines, unfolding in place on a click.
                      value: project.description ? (
                        <LongText lines={4}>{project.description}</LongText>
                      ) : null,
                      wide: true,
                    },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t('uiReference.statusCard')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ProjectStatusFlow project={project} />
              </CardContent>
            </Card>
            <ProjectUploads projectId={project.id} />
            <ProjectFiles projectId={project.id} />
          </div>
        ) : (
          // Loading sits inside the region that waits for the read.
          <Loading label={t('uiReference.loading')} className='min-h-24' />
        )}
        {/* The edit dialog opens over this page; its Cancel returns here. */}
        <Outlet />
      </PageContainer>
    </RouteChildPage>
  );
}
