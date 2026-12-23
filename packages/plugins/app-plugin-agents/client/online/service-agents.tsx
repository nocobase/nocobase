/**
 * What saving a model service did about Chat Agents (`addChatAgents`, `ServiceChatAgents`), as a toast: the agents
 * added, with a link to the agent list, or the models whose agent could not be added and why, with a retry that adds
 * those alone. The service is saved either way. A retry goes through `POST agents/chatAgents`, which needs
 * `agents.agents` manage itself; a model that has an agent by then (its earlier request was written but its answer
 * lost) counts as added, its agent left as it is.
 */
import { ApiClientError, useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useResolvedPath } from 'react-router';

import { newChatAgent } from '../../shared/agents.js';
import type {
  ModelServiceView,
  ServiceChatAgents,
} from '../../shared/models.js';
import { agentsKeys } from '../api/keys.js';
import { Button } from '../components/ui/button.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { errorText, TRANSLATED_DETAILS } from '../hooks/use-notify.js';

interface Outcome {
  readonly added: readonly string[];
  readonly existing: readonly string[];
  readonly failed: readonly {
    readonly model: string;
    readonly reason: string;
  }[];
}

/** The reason of a refused request's details (`metadata.reason`), such as `AGENT_EXISTS`. */
function detailReason(error: unknown): string | null {
  if (!(error instanceof ApiClientError)) return null;
  const reason = (
    error.payload as { error?: { metadata?: { reason?: unknown } } } | undefined
  )?.error?.metadata?.reason;
  return typeof reason === 'string' ? reason : null;
}

/** Reports the Chat Agents a saved service added, with the service's own saved message. */
export function useServiceAgentsReport(): (
  service: Pick<ModelServiceView, 'name' | 'title'>,
  chatAgents: ServiceChatAgents,
) => void {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const toaster = useToaster();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // The agent list beside this page, in either mount.
  const agentsPage = useResolvedPath('../agents', { relative: 'path' });

  const retry = async (
    service: string,
    models: readonly string[],
  ): Promise<Outcome> => {
    const added: string[] = [];
    const failed: { model: string; reason: string }[] = [];
    // One model at a time: one that fails leaves the others added, and says which it was.
    for (const model of models) {
      try {
        await api.createChatAgents({
          modelService: service,
          agents: [newChatAgent(model)],
        });
        added.push(model);
      } catch (error) {
        if (detailReason(error) === 'AGENT_EXISTS') added.push(model);
        else
          failed.push({
            model,
            reason: errorText(t, error, t('common.requestFailed')),
          });
      }
    }
    if (added.length > 0) {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
    }
    return { added, existing: [], failed };
  };

  const report = (
    service: Pick<ModelServiceView, 'name' | 'title'>,
    { added, existing, failed }: Outcome,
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
    const ids = (models: readonly string[]) =>
      models.map((model) => (
        <span key={model} className='font-mono text-xs'>
          {model}
        </span>
      ));
    const title = retried
      ? added.length > 0
        ? t('services.agents.added', { count: added.length })
        : t('services.agents.failed', { count: failed.length })
      : t('services.agents.saved', {
          title: service.title,
          count: added.length,
        });
    const already =
      existing.length > 0 ? (
        <span className='flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground'>
          {t('services.agents.existing')}
          {ids(existing)}
        </span>
      ) : null;
    if (failed.length === 0) {
      toaster.show({
        id,
        type: 'success',
        title,
        description: (
          <span className='flex flex-col gap-1'>
            <span className='flex flex-wrap items-center gap-x-2 gap-y-0.5'>
              {ids(added)}
              {view(t('services.agents.view'))}
            </span>
            {already}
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
          {already}
          {!retried || added.length > 0 ? (
            <span className='text-destructive'>
              {t('services.agents.failed', { count: failed.length })}
            </span>
          ) : null}
          <span className='flex flex-col text-destructive'>
            {failed.map(({ model, reason }) => (
              <span key={model} className='break-words'>
                {t('services.agents.failedModel', { model, reason })}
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
          void retry(
            service.name,
            failed.map(({ model }) => model),
          ).then((next) => report(service, next, true));
        },
      },
    });
  };

  return (service, chatAgents) => {
    if (chatAgents.added.length > 0) {
      void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
    }
    report(
      service,
      {
        added: chatAgents.added,
        existing: chatAgents.existing,
        // A refusal reads as its reason's wording where there is one; anything else as a failure to retry.
        failed: chatAgents.failed.map(({ model, reason }) => ({
          model,
          reason:
            reason === 'UNEXPECTED' || !reason
              ? t('common.requestFailed')
              : TRANSLATED_DETAILS.has(reason)
                ? t(`errors.details.${reason}`)
                : t(`errors.${reason}`, {
                    defaultValue: t('common.requestFailed'),
                  }),
        })),
      },
      false,
    );
  };
}
