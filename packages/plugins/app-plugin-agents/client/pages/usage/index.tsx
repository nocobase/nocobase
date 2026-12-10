import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { UsageDashboard } from '@nocobase/app-plugin-agents/client/page-kit/usage';
import type { PageLayoutProps } from '@nocobase/app-plugin-agents/client/page-scope';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the usage route. */
export function UsagePage(): ReactElement {
  return <UsageDashboard layout={Layout} />;
}

const Page: ComponentType = withAgents(UsagePage);
export default Page;

function Layout({ actions, children }: PageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={t('usage.title')}
        description={t('usage.description')}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}
