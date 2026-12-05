/**
 * Route `/agents`: the Chat Agents (a model service's chat models) and the Coding Agents (coding tools runtimes report)
 * in one list (`runner-agents.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { RunnerAgentsSection } from './runner-agents.js';

export default function AgentsPage(): ReactElement {
  const { t } = useTranslation();
  return (
    <PageContainer>
      <PageHeader
        title={t('agents.title')}
        description={t('agents.pageDescription')}
      />
      <RunnerAgentsSection />
    </PageContainer>
  );
}
