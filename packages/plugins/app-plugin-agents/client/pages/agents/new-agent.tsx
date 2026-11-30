import { usePageBreadcrumb } from '@nocobase/app-client';
/**
 * Route `/agents/new`: a new agent reached over a model API, written in the same form as an existing one's settings
 * beside the preview. "Create" saves it enabled and opens its page.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router';

import { agentsKeys } from '../../api/keys.js';
import { chatKeys } from '../../chat/keys.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { RouteChildPage } from '../../components/route-child-page.js';
import { Button } from '../../components/ui/button.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { AgentPreview } from './agent-preview.js';
import { EditorLayout, SaveBar } from './agent-page.js';
import { useAgentsListPath } from './hooks.js';
import { createInputOf, draftOf, problemsOf } from './drafts.js';
import { OnlineAgentForm } from './online-agent-form.js';

export default function NewAgentPage(): ReactElement {
  return (
    <RouteChildPage>
      <NewAgent />
    </RouteChildPage>
  );
}

function NewAgent(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listPath = useAgentsListPath();
  const [draft, setDraft] = useState(() => draftOf(null, '', ''));
  const [submitted, setSubmitted] = useState(false);
  usePageBreadcrumb([
    { label: t('agentPage.title'), to: listPath },
    { label: t('agentPage.detail.newTitle') },
  ]);
  const create = useMutation({
    mutationFn: () => api.createOnlineAgent(createInputOf(draft)),
    onSuccess: async (agent) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
      notify.success(t('agentPage.form.created', { name: agent.name }));
      void navigate(`${listPath}/${encodeURIComponent(agent.id)}`, {
        replace: true,
      });
    },
    onError: (error) => notify.error(error),
  });
  return (
    <PageContainer className='pb-0'>
      <PageHeader
        title={t('agentPage.detail.newTitle')}
        description={t('agentPage.addDialog.online.description')}
      />
      <EditorLayout
        aside={<AgentPreview draft={draft} />}
        bar={
          <SaveBar agentId={null}>
            <Button
              variant='outline'
              disabled={create.isPending}
              onClick={() => void navigate(listPath)}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              disabled={create.isPending}
              onClick={() => {
                setSubmitted(true);
                if (Object.keys(problemsOf(draft)).length === 0)
                  create.mutate();
              }}
              data-testid='agent-create'
            >
              {t('agentPage.form.create')}
            </Button>
          </SaveBar>
        }
      >
        <OnlineAgentForm
          draft={draft}
          onChange={setDraft}
          disabled={create.isPending}
          submitted={submitted}
        />
      </EditorLayout>
    </PageContainer>
  );
}
