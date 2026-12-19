import { useTranslation } from '@nocobase/i18n/client';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { AgentPreferenceSections } from '@nocobase/app-plugin-agents/client/page-kit/agentPreferences';
import { withAgents } from '@nocobase/app-plugin-agents/client/page-scope';
import type { ComponentType, ReactElement } from 'react';

/** Compose the agentPreferences route. */
export function AgentPreferencesPage(): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <PageContainer>
      <PageHeader title={t('me.title')} description={t('me.description')} />
      <AgentPreferenceSections />
    </PageContainer>
  );
}

const Page: ComponentType = withAgents(AgentPreferencesPage);
export default Page;
