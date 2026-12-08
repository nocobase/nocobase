import { ApiClientError } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { Loading } from '#components/loading';
import { RouteDrawer } from '#components/route-drawer';
import { Alert, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import { useListData } from '#hooks/use-list-data';
import type { SkillProject } from './index.js';
import { ProjectFields } from './project-fields.js';
import { projectScope } from './scopes.js';

/**
 * The drawer detail pattern: a record with few fields, read without leaving the list. RouteDrawer is a child route,
 * so the URL opens it again after a reload and browser back closes it. Anything longer, or with actions of its own
 * such as the exports, belongs on the independent detail page the footer opens.
 */
export default function SkillProjectPreview(): ReactElement {
  const { t } = useTranslation();
  const { projectId = '' } = useParams();
  const location = useLocation();
  const request = useListData<{ data: SkillProject }>(
    `skillProjects/${encodeURIComponent(projectId)}`,
    { scopes: [projectScope(projectId)] },
  );
  const status =
    request.error instanceof ApiClientError ? request.error.status : undefined;
  const project = request.error ? undefined : request.data?.data;
  return (
    <RouteDrawer
      title={project?.name ?? t('skillProjects.detail')}
      footer={
        project ? (
          <Button
            variant='outline'
            render={
              <Link
                to={{
                  pathname: `../${encodeURIComponent(project.id)}/details`,
                  search: location.search,
                }}
              />
            }
            nativeButton={false}
          >
            {t('skillProjects.openPage')}
          </Button>
        ) : undefined
      }
    >
      {request.error ? (
        <Alert variant='destructive'>
          <AlertDescription>
            {t(
              status === 404
                ? 'skillProjects.gone'
                : status === 403
                  ? 'skillProjects.denied'
                  : status === 401
                    ? 'skillProjects.expired'
                    : 'skillProjects.failed',
            )}
          </AlertDescription>
        </Alert>
      ) : project ? (
        <ProjectFields project={project} />
      ) : (
        <Loading label={t('skillProjects.loading')} className='min-h-24' />
      )}
    </RouteDrawer>
  );
}
