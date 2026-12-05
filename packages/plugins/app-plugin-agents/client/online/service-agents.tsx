/**
 * Saving a model service with chat models newly checked: a Chat Agent for each, added once the service is saved, as
 * "Add agent" adds one for a checked model. The toast says which were added, with a link to the agent list, or which
 * could not be and why, with a retry that adds those alone; the service stays saved either way. Adding needs
 * `agents.agents` manage, which `POST agents/chatAgents` checks itself.
 */
import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useNavigate, useResolvedPath } from 'react-router';

import type { ModelServiceView } from '../../shared/models.js';
import { agentsKeys } from '../api/keys.js';
import { Button } from '../components/ui/button.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { errorText } from '../hooks/use-notify.js';
import { newChatAgent } from '../pages/agents/agent-settings.js';

interface Added {
  readonly added: readonly string[];
  readonly failed: readonly {
    readonly model: string;
    readonly error: unknown;
  }[];
}

/** Adds the Chat Agents of a saved service and reports them, with the service's own saved message. */
export function useAddServiceAgents(): (
  service: Pick<ModelServiceView, 'name' | 'title'>,
  models: readonly string[],
) => Promise<void> {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // The agent list beside this page, in either mount.
  const agentsPage = useResolvedPath('../agents', { relative: 'path' });

  const add = async (service: string, models: readonly string[]) => {
    const added: string[] = [];
    const failed: { model: string; error: unknown }[] = [];
    // One model at a time: one that fails leaves the others added, and says which it was.
    for (const model of models) {
      try {
        await api.createChatAgents({
          modelService: service,
          agents: [newChatAgent(model)],
        });
        added.push(model);
      } catch (error) {
        failed.push({ model, error });
      }
    }
    if (added.length > 0) {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
    }
    return { added, failed };
  };

  const report = (
    service: Pick<ModelServiceView, 'name' | 'title'>,
    { added, failed }: Added,
    retried: boolean,
  ) => {
    const id = `ag-service-agents:${service.name}`;
    const view = (label: string) => (
      <Button
        type='button'
        variant='link'
        className='h-auto p-0 text-xs'
        onClick={() => {
          toaster.close(id);
          void navigate(agentsPage);
        }}
      >
        {label}
      </Button>
    );
    const title =
      added.length === 0
        ? retried
          ? t('services.agents.failed', { count: failed.length })
          : t('services.service.saved', { title: service.title })
        : retried
          ? t('services.agents.added', { count: added.length })
          : t('services.agents.saved', {
              title: service.title,
              count: added.length,
            });
    if (failed.length === 0) {
      toaster.show({
        id,
        type: 'success',
        title,
        description: (
          <span className='flex flex-wrap items-center gap-x-2 gap-y-0.5'>
            <ModelIds ids={added} />
            {view(t('services.agents.view'))}
          </span>
        ),
      });
      return;
    }
    let retrying = false;
    toaster.show({
      id,
      type: 'warning',
      title,
      duration: 0,
      description: (
        <span className='flex flex-col gap-1'>
          {added.length > 0 || !retried ? (
            <span className='text-destructive'>
              {t('services.agents.failed', { count: failed.length })}
            </span>
          ) : null}
          <span className='flex flex-col text-destructive'>
            {failed.map(({ model, error }) => (
              <span key={model} className='break-words'>
                {t('services.agents.failedModel', {
                  model,
                  reason: errorText(t, error, t('common.requestFailed')),
                })}
              </span>
            ))}
          </span>
          <span>{view(t('services.agents.viewAgents'))}</span>
        </span>
      ),
      action: {
        label: t('services.agents.retry'),
        onClick: () => {
          if (retrying) return;
          retrying = true;
          void add(
            service.name,
            failed.map(({ model }) => model),
          ).then((next) => report(service, next, true));
        },
      },
    });
  };

  return async (service, models) =>
    report(service, await add(service.name, models), false);
}

function ModelIds({ ids }: { readonly ids: readonly string[] }): ReactElement {
  return (
    <>
      {ids.map((id) => (
        <span key={id} className='font-mono text-xs'>
          {id}
        </span>
      ))}
    </>
  );
}
