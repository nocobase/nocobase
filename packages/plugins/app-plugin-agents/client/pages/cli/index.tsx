import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import {
  CliSettingsContent,
  type CliPageLayoutProps,
} from '@nocobase/app-plugin-agents/client/page-kit/cli';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the CLI access settings route. */
export function CliPage(): ReactElement {
  return <CliSettingsContent layout={Layout} />;
}

const Page: ComponentType = withAgents(CliPage);
export default Page;

function Layout({ status, children }: CliPageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={
          <span className='flex flex-wrap items-center gap-2'>
            {t('cliSettings.title')}
            {status}
          </span>
        }
        description={t('cliSettings.description')}
      />
      {children}
    </PageContainer>
  );
}
