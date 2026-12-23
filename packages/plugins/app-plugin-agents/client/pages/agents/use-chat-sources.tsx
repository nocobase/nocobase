/**
 * The Chat Agent side of "Add agent": every model service as a source, in the order the Model services page lists
 * them. A service lists its chat models, those it offers and, for who manages model services, those its provider lists
 * besides; a model with a Chat Agent stays listed as added, its disabled agent enabled again when checked, and a model
 * added as a Chat Agent is turned on in the service at the same time. Who manages model services may also add a model
 * by its id, one the provider does not list: it joins the service only once it is checked and added. A service without an API key or turned off cannot be used until fixed in place
 * (`add-agent-chat.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { newChatAgent, type AgentView } from '../../../shared/agents.js';
import type {
  ModelOption,
  ModelService,
  ModelServiceView,
  ProviderModel,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { ModelAnswerError } from '../../hooks/use-notify.js';
import { hostOf, serviceStatus } from '../../online/model.js';
import { EnableService, SaveKey, TestConnection } from './add-agent-chat.js';
import {
  ServiceManageRequired,
  type AddOutcome,
  type KindSources,
  type Source,
  type SourceEvents,
  type SourceModel,
} from './add-agent-sources.js';

const keyOf = (service: string, model: string) => `${service}\u0000${model}`;

/** The chat models a service could add: those it offers, then those its provider lists that it does not offer. */
function chatModelsOf(
  service: Pick<ModelService, 'models'>,
  listed: readonly ProviderModel[] | undefined,
): ModelOption[] {
  const offered = service.models.filter((model) => model.kind === 'chat');
  const known = new Set(service.models.map((model) => model.value));
  const more = (listed ?? [])
    .filter((model) => model.kind === 'chat' && !known.has(model.id))
    .map((model): ModelOption => ({
      value: model.id,
      label: model.id,
      kind: 'chat',
      dimensions: null,
    }));
  return [...offered, ...more];
}

export function useChatSources({
  agents,
  active,
  events,
}: {
  readonly agents: readonly AgentView[];
  readonly active: boolean;
  readonly events: SourceEvents;
}): KindSources & {
  readonly canAddSource: boolean;
  /** Testing a service's connection needs managing model services. */
  readonly canTest: boolean;
  readonly services: readonly ModelServiceView[];
  readonly add: (keys: readonly string[]) => Promise<AddOutcome>;
  /** Lists a model in a service by its id, as "Add by model ID" does, and answers its key. */
  readonly listById: (service: string, id: string) => string;
} {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const canRead = useSetting('agents.services', 'read');
  const canManage = useSetting('agents.services', 'manage');
  // Who reads model services sees every service, those that cannot answer included; anyone else adds from the
  // model catalog every signed-in person reads: the enabled services and the chat models they offer.
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
    enabled: active && canRead,
  });
  const catalog = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
    enabled: active && !canRead,
  });
  const source = canRead ? services : catalog;
  const list = services.data ?? [];
  const usableOf = (service: ModelService): boolean =>
    !canRead ||
    ['on', 'noModels'].includes(serviceStatus(service as ModelServiceView));
  // In the order the Model services page lists them.
  const all: readonly ModelService[] = canRead
    ? list
    : (catalog.data?.services ?? []);
  const usable = all.filter(usableOf);
  // Who manages model services also sees the chat models a provider lists but the service does not offer yet.
  // Models added by their id in this drawer, by service; nothing changes in the service until one is added.
  const [byId, setById] = useState<Readonly<Record<string, readonly string[]>>>(
    {},
  );
  const listById = (service: string, id: string): string => {
    setById((all) => ({
      ...all,
      [service]: [...(all[service] ?? []), id],
    }));
    return keyOf(service, id);
  };
  const listed = useQueries({
    queries: all.map((service) => ({
      queryKey: agentsKeys.providerModels(service.name),
      queryFn: async () => {
        const answer = await api.providerModels({ service: service.name });
        if (!answer.ok) throw new ModelAnswerError(answer);
        return answer.items;
      },
      enabled: active && canManage && usableOf(service),
      retry: false,
      staleTime: 5 * 60_000,
    })),
  });
  const chatAgents = agents.filter((agent) => agent.chat);
  const sources: Source[] = all.map((service, index) => {
    const usableNow = usableOf(service);
    const options = chatModelsOf(
      service,
      usableNow ? listed[index]?.data : undefined,
    );
    const known = new Set(options.map((model) => model.value));
    const own = chatAgents.filter(
      (agent) => agent.chat!.modelService === service.name,
    );
    // An agent whose model the service no longer offers still shows as added.
    const gone = own
      .filter((agent) => !known.has(agent.chat!.model))
      .map((agent): ModelOption => ({
        value: agent.chat!.model,
        label: agent.chat!.model,
        kind: 'chat',
        dimensions: null,
      }));
    const listedIds = new Set([...known, ...gone.map((model) => model.value)]);
    const typed = (byId[service.name] ?? []).filter((id) => !listedIds.has(id));
    const models = [
      ...options,
      ...gone,
      ...typed.map((value): ModelOption & { byId: true } => ({
        value,
        label: value,
        kind: 'chat',
        dimensions: null,
        byId: true,
      })),
    ].map((model): SourceModel => {
      const agent = own.find((item) => item.chat!.model === model.value);
      return {
        key: keyOf(service.name, model.value),
        label: model.label || model.value,
        id: model.label && model.label !== model.value ? model.value : '',
        goodAt: '',
        tags: model.capabilities?.webSearch
          ? [t('agents.add.tags.webSearch')]
          : [],
        ...('byId' in model ? { byId: true } : {}),
        ...(agent
          ? {
              agent: {
                id: agent.id,
                name: agent.name,
                auto: false,
                enabled: agent.status !== 'disabled',
              },
            }
          : {}),
      };
    });
    const subtitle =
      'baseUrl' in service ? (hostOf(service as ModelServiceView) ?? '') : '';
    if (!usableNow) {
      const view = service as ModelServiceView;
      const off = serviceStatus(view) === 'off';
      const reason = off ? 'disabled' : 'keyMissing';
      return {
        id: service.name,
        title: service.title,
        subtitle,
        models,
        problem: {
          label: t(`agents.add.unavailable.${reason}`),
          why: t(`agents.add.why.${reason}`),
          fix: canManage ? (
            off ? (
              <EnableService service={view} events={events} />
            ) : (
              <SaveKey service={view} events={events} />
            )
          ) : (
            <p className='text-xs text-muted-foreground'>
              {t('agents.add.askAdminFix')}
            </p>
          ),
        },
        pageLink: false,
      };
    }
    const firstChat = service.models.find((model) => model.kind === 'chat');
    return {
      id: service.name,
      title: service.title,
      subtitle,
      models,
      problem: null,
      actions:
        canManage && firstChat ? (
          <TestConnection service={service.name} model={firstChat.value} />
        ) : null,
      pageLink: canRead,
      ...(canManage
        ? {
            byId: {
              add: (id: string) => listById(service.name, id),
              remove: (key: string) => {
                const id = key.split('\u0000')[1];
                setById((all) => ({
                  ...all,
                  [service.name]: (all[service.name] ?? []).filter(
                    (item) => item !== id,
                  ),
                }));
              },
            },
          }
        : {}),
    };
  });

  async function add(keys: readonly string[]): Promise<AddOutcome> {
    const byService = new Map<string, string[]>();
    for (const key of keys) {
      const [service, model] = key.split('\u0000') as [string, string];
      byService.set(service, [...(byService.get(service) ?? []), model]);
    }
    const created: { readonly id: string }[] = [];
    const enabled: { readonly id: string }[] = [];
    const failed = new Map<string, unknown>();
    for (const [name, models] of byService) {
      const service = usable.find((item) => item.name === name);
      // A model whose agent was disabled enables that agent again, its settings kept; the rest become new agents.
      const disabled = new Map(
        chatAgents
          .filter(
            (agent) =>
              agent.chat!.modelService === name &&
              agent.status === 'disabled' &&
              models.includes(agent.chat!.model),
          )
          .map((agent) => [agent.chat!.model, agent] as const),
      );
      if (!service) {
        for (const model of models)
          failed.set(keyOf(name, model), new Error(name));
        continue;
      }
      // The models become chat models the service offers, as the Model services page then shows.
      const offered = new Set(service.models.map((model) => model.value));
      const missing = models.filter((model) => !offered.has(model));
      // Offering another model changes the service, which needs managing model services: without it, only the
      // models the service already offers go ahead, and the others fail on their own with that reason.
      if (!canManage) {
        for (const model of missing) {
          failed.set(keyOf(name, model), new ServiceManageRequired(model));
          disabled.delete(model);
        }
      }
      const fresh = models.filter(
        (model) => !disabled.has(model) && !failed.has(keyOf(name, model)),
      );
      try {
        // Only the missing ones are sent, merged by the server into what the service offers then: another drawer
        // may have added a model since this one opened, and sending the whole list would drop it.
        if (canManage && missing.length > 0)
          await api.updateService(name, {
            addModels: missing.map((value) => ({
              value,
              label: value,
              kind: 'chat' as const,
              dimensions: null,
            })),
          });
      } catch (error) {
        for (const model of models) failed.set(keyOf(name, model), error);
        continue;
      }
      await Promise.all(
        [...disabled].map(async ([model, agent]) => {
          try {
            await api.updateAgent(agent.id, {
              enabled: true,
              expectedRevision: agent.revision,
            });
            enabled.push({ id: agent.id });
          } catch (error) {
            failed.set(keyOf(name, model), error);
          }
        }),
      );
      if (fresh.length === 0) continue;
      try {
        const agentsAdded = await api.createChatAgents({
          modelService: name,
          agents: fresh.map(newChatAgent),
        });
        created.push(...agentsAdded);
      } catch (error) {
        for (const model of fresh) failed.set(keyOf(name, model), error);
      }
    }
    await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
    return { created, enabled, failed };
  }

  return {
    loading: active && !source.data && !source.isError,
    error: source.isError && !source.data ? source.error : null,
    retry: () => void source.refetch(),
    sources,
    canAddSource: canManage,
    canTest: canManage,
    services: list,
    add,
    listById,
  };
}
