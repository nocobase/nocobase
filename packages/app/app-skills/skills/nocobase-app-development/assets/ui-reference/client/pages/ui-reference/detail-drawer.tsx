// Detail drawer pattern: when a record has few fields and people read it without leaving the list.
// Uses RouteDrawer (a child route: the URL reopens it, browser back closes it), Loading, FieldList with StatusBadge
// and "—" for empty values, the status flow (status-flow.tsx: actions, confirmation, diagram, history), thumbnails of
// the uploaded files opening their preview, and one outline footer action to the independent page for everything else. The list and
// the overview (dashboard.tsx) both open it.
import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import { Loading } from '#components/loading';
import { RouteDrawer } from '#components/route-drawer';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { useListData } from '#hooks/use-list-data';
import { FieldList } from './fields.js';
import { API, projectScope, useProjectFormat, type Project } from './model.js';
import { ProjectUploadThumbnails } from './project-uploads.js';
import { ProjectStatusFlow } from './status-flow.js';

export default function UiReferenceDetailDrawer(): ReactElement {
  const { t } = useTranslation();
  const format = useProjectFormat();
  const { id = '' } = useParams();
  const request = useListData<{ data: Project }>(
    `${API}/${encodeURIComponent(id)}`,
    { scopes: [projectScope(id)] },
  );
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  const project = request.error ? undefined : request.data?.data;
  return (
    <RouteDrawer
      title={project?.name ?? t('uiReference.detail')}
      footer={
        project ? (
          <Button
            variant='outline'
            // An absolute path: the same drawer also opens over the overview page.
            render={
              <Link to={`/ui-reference/${encodeURIComponent(project.id)}`} />
            }
            nativeButton={false}
          >
            {t('uiReference.openPage')}
          </Button>
        ) : undefined
      }
    >
      {request.error ? (
        <Alert variant='destructive'>
          <AlertDescription>
            {t(
              status === 404
                ? 'uiReference.gone'
                : status === 403
                  ? 'uiReference.denied'
                  : status === 401
                    ? 'uiReference.expired'
                    : 'uiReference.failed',
            )}
          </AlertDescription>
        </Alert>
      ) : project ? (
        <div className='flex flex-col gap-6'>
          <FieldList
            items={[
              { label: t('uiReference.owner'), value: project.owner },
              {
                label: t('uiReference.dueDate'),
                value: project.dueDate ? format.date(project.dueDate) : null,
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
            ]}
          />
          <ProjectUploadThumbnails projectId={project.id} />
          {/* The status, its actions and history; separate from the fields and from Edit. */}
          <section className='flex flex-col gap-2 border-t pt-4'>
            <h3 className='text-sm text-muted-foreground'>
              {t('uiReference.status')}
            </h3>
            <ProjectStatusFlow project={project} />
          </section>
        </div>
      ) : (
        <Loading label={t('uiReference.loading')} className='min-h-24' />
      )}
    </RouteDrawer>
  );
}
