import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RunnerAgentsSection } from '@nocobase/app-plugin-agents/client/page-kit/agents';
import type { PageLayoutProps } from '@nocobase/app-plugin-agents/client/page-scope';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the agents route. */
export function AgentsPage(): ReactElement {
  return <RunnerAgentsSection layout={Layout} />;
}

const Page: ComponentType = withAgents(AgentsPage);
export default Page;

function Layout({ actions, children }: PageLayoutProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader
        title={t('agents.title')}
        description={t('agents.pageDescription')}
        actions={actions}
      />
      {children}
    </PageContainer>
  );
}
