/**
 * Route `/agents`: the agents people give work to, added from reported models or the application’s recommendations
 * (`runner-agents.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { PlusIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { Button } from '../../components/ui/button.js';
import { RunnerAgentsSection } from './runner-agents.js';

export default function AgentsPage(): ReactElement {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  return (
    <PageContainer>
      <PageHeader
        title={t('agents.title')}
        description={t('agents.description')}
        actions={
          <Button
            onClick={() => setAdding(true)}
            data-testid='agents-available-open'
          >
            <PlusIcon data-icon='inline-start' />
            {t('agents.available.open')}
          </Button>
        }
      />
      <RunnerAgentsSection adding={adding} onAddingChange={setAdding} />
    </PageContainer>
  );
}
