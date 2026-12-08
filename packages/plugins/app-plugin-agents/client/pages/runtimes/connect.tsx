import { useTranslation } from '@nocobase/i18n/client';
import { RouteDialog } from '#components/route-dialog';
import { AddRunnerSteps } from '@nocobase/app-plugin-agents/client/page-kit/runtimes-connect';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the runtimes-connect route. */
export function ConnectRuntimePage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <RouteDialog
      title={t('connect.title')}
      description={t('connect.description')}
      className='sm:max-w-3xl'
    >
      <AddRunnerSteps />
    </RouteDialog>
  );
}

const Page: ComponentType = withAgents(ConnectRuntimePage);
export default Page;
