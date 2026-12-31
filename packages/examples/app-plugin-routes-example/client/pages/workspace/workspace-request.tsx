import {
  useNavigationSelection,
  usePageBreadcrumb,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { useParams, useSearchParams } from 'react-router';

import { BOX_TITLES, isWorkspaceBox, WORKSPACE_REQUESTS } from './data.js';

/**
 * A request's detail. Its route has no menu entry, so it names the box it was opened from with
 * `useNavigationSelection`, and that box stays highlighted in the desk's sidebar.
 */
export default function WorkspaceRequest(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-routes-example');
  const { requestId } = useParams();
  const [search] = useSearchParams();
  const request = WORKSPACE_REQUESTS.find(
    (entry) => String(entry.id) === requestId,
  );
  const from = search.get('from');
  const box = isWorkspaceBox(from) ? from : request?.box;
  useNavigationSelection(box ? `workspace-${box}` : undefined);
  usePageBreadcrumb(
    box
      ? [
          { label: t('workspaceTitle'), to: '/routes-workspace' },
          { label: t(BOX_TITLES[box]), to: `/routes-workspace/${box}` },
          { label: t('workspaceRequest', { id: requestId ?? '' }) },
        ]
      : undefined,
  );
  return (
    <section className='mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-8'>
      <h1 className='text-2xl font-semibold'>
        {t('workspaceRequest', { id: requestId ?? '' })}
      </h1>
      <p className='text-sm text-muted-foreground'>
        {request
          ? t('workspaceRequestDescription')
          : t('workspaceRequestMissing')}
      </p>
    </section>
  );
}
