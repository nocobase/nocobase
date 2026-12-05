/**
 * The Chat Agent side of "Add agent": the model services as sources. A service that can answer lists its chat models,
 * those it offers and, for who manages model services, those its provider lists besides; a model added as a Chat Agent
 * is turned on in the service at the same time. A service without an API key or turned off is unavailable, fixed in
 * place (`add-agent-chat.tsx`).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import type { AgentView } from '../../../shared/agents.js';
import type {
  ModelOption,
  ModelService,
  ModelServiceView,
  ProviderModel,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { hostOf, serviceStatus } from '../../online/model.js';
import { EnableService, SaveKey, TestConnection } from './add-agent-chat.js';
import type {
  AddedAgent,
  AddOutcome,
  AvailableSource,
  KindSources,
  SourceEvents,
  SourceModel,
  UnavailableSource,
} from './add-agent-sources.js';
import { stateOf } from './agent-state.js';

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
} {
  const { t } = useTranslation();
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
  const usable: readonly ModelService[] = canRead
    ? list.filter((service) =>
        ['on', 'noModels'].includes(serviceStatus(service)),
      )
    : (catalog.data?.services ?? []);
  // Who manages model services also sees the chat models a provider lists but the service does not offer yet.
  const listed = useQueries({
    queries: usable.map((service) => ({
      queryKey: agentsKeys.providerModels(service.name),
      queryFn: async () => {
        const answer = await api.providerModels({ service: service.name });
        if (!answer.ok) throw new Error(answer.message);
        return answer.items;
      },
      enabled: active && canManage,
      retry: false,
      staleTime: 5 * 60_000,
    })),
  });
  const taken = new Set(
    agents
      .filter((agent) => agent.chat)
      .map((agent) => keyOf(agent.chat!.modelService, agent.chat!.model)),
  );
  const available: AvailableSource[] = usable.map((service, index) => ({
    id: service.name,
    title: service.title,
    subtitle:
      'baseUrl' in service ? (hostOf(service as ModelServiceView) ?? '') : '',
    models: chatModelsOf(service, listed[index]?.data)
      .filter((model) => !taken.has(keyOf(service.name, model.value)))
      .map((model): SourceModel => ({
        key: keyOf(service.name, model.value),
        label: model.label || model.value,
        id: model.label && model.label !== model.value ? model.value : '',
        goodAt: '',
        tags: model.capabilities?.webSearch
          ? [t('agents.add.tags.webSearch')]
          : [],
      })),

    actions:
      canManage && service.models.some((model) => model.kind === 'chat') ? (
        <TestConnection
          service={service.name}
          model={service.models.find((model) => model.kind === 'chat')!.value}
        />
      ) : null,
    pageLink: canRead,
  }));
  const unavailable: UnavailableSource[] = list
    .filter((service) => ['off', 'noKey'].includes(serviceStatus(service)))
    .map((service) => {
      const status = serviceStatus(service);
      return {
        id: service.name,
        title: service.title,
        subtitle: hostOf(service) ?? '',
        reason: t(
          status === 'off'
            ? 'agents.add.unavailable.disabled'
            : 'agents.add.unavailable.keyMissing',
        ),
        models: service.models
          .filter((model) => model.kind === 'chat')
          .map((model) => model.label || model.value),
        fix: canManage ? (
          status === 'off' ? (
            <EnableService service={service} events={events} />
          ) : (
            <SaveKey service={service} events={events} />
          )
        ) : (
          <p className='text-xs text-muted-foreground'>
            {t('agents.add.askAdminFix')}
          </p>
        ),
      };
    });
  const added: AddedAgent[] = agents
    .filter((agent) => agent.chat)
    .map((agent) => ({
      id: agent.id,
      name: agent.name,
      state: stateOf(agent),
      modelId: agent.chat!.model,
      auto: false,
    }));

  async function add(keys: readonly string[]): Promise<AddOutcome> {
    const byService = new Map<string, string[]>();
    for (const key of keys) {
      const [service, model] = key.split('\u0000') as [string, string];
      byService.set(service, [...(byService.get(service) ?? []), model]);
    }
    const created: { readonly id: string }[] = [];
    const failed = new Map<string, unknown>();
    for (const [name, models] of byService) {
      const service = usable.find((item) => item.name === name);
      try {
        if (!service) throw new Error(name);
        // The models become chat models the service offers, as the Model services page then shows.
        const offered = new Set(service.models.map((model) => model.value));
        const missing = models.filter((model) => !offered.has(model));
        if (missing.length > 0)
          await api.updateService(name, {
            models: [
              ...service.models.map(({ value, label, kind, dimensions }) => ({
                value,
                label,
                kind,
                dimensions,
              })),
              ...missing.map((value) => ({
                value,
                label: value,
                kind: 'chat' as const,
                dimensions: null,
              })),
            ],
          });
        const agentsAdded = await api.createChatAgents({
          modelService: name,
          agents: models.map((model) => ({
            model,
            description: null,
            effort: null,
            chatRoles: null,
            enabled: true,
          })),
        });
        created.push(...agentsAdded);
      } catch (error) {
        for (const model of models) failed.set(keyOf(name, model), error);
      }
    }
    await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
    return { created, failed };
  }

  return {
    loading: active && !source.data && !source.isError,
    error: source.isError && !source.data ? source.error : null,
    retry: () => void source.refetch(),
    available,
    unavailable,
    added,
    canAddSource: canManage,
    canTest: canManage,
    services: list,
    add,
  };
}
