/**
 * Route `/agents`: the agents people chat with and give work to. Agents answering through a model service come first
 * (`api-agents.tsx`), then those running on machines, added from reported models or the application’s recommendations
 * (`runner-agents.tsx`). "Add agent" asks which kind to add.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { BotIcon, MonitorIcon, PlusIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { useSetting } from '../../hooks/use-access.js';
import { ApiAgentsSection } from './api-agents.js';
import { RunnerAgentsSection } from './runner-agents.js';

export default function AgentsPage(): ReactElement {
  const { t } = useTranslation();
  const canManage = useSetting('agents.agents', 'manage');
  const [choosing, setChoosing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const choose = (kind: 'api' | 'machine') => {
    setChoosing(false);
    if (kind === 'api') setCreating(true);
    else setAdding(true);
  };
  return (
    <PageContainer>
      <PageHeader
        title={t('agents.title')}
        description={t('agents.description')}
        actions={
          canManage ? (
            <Button
              onClick={() => setChoosing(true)}
              data-testid='agents-available-open'
            >
              <PlusIcon data-icon='inline-start' />
              {t('agents.add.open')}
            </Button>
          ) : null
        }
      />
      <ApiAgentsSection creating={creating} onCreatingChange={setCreating} />
      <RunnerAgentsSection adding={adding} onAddingChange={setAdding} />
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>{t('agents.add.title')}</DialogTitle>
            <DialogDescription>{t('agents.add.description')}</DialogDescription>
          </DialogHeader>
          <div className='grid gap-3 sm:grid-cols-2'>
            {(
              [
                ['api', BotIcon],
                ['machine', MonitorIcon],
              ] as const
            ).map(([kind, Icon]) => (
              <button
                key={kind}
                type='button'
                data-testid={`agents-add-${kind}`}
                onClick={() => choose(kind)}
                className='flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring'
              >
                <Icon className='size-5' aria-hidden='true' />
                <span className='font-medium'>
                  {t(`agents.add.${kind}.title`)}
                </span>
                <span className='text-sm text-muted-foreground'>
                  {t(`agents.add.${kind}.description`)}
                </span>
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
