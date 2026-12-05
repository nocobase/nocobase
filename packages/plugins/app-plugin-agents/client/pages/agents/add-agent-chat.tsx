/**
 * The Chat Agent side of "Add agent": the model services as sources. A service that can answer lists its chat models,
 * those it offers and, for who manages model services, those its provider lists besides; a model added as a Chat Agent
 * is turned on in the service at the same time. A service without an API key or turned off is unavailable, fixed in
 * place (save a key once it connects, or turn it on). `ServiceForm` adds a service in place: a provider, an API key and
 * an optional base URL, saved only once the provider lists its models.
 */
import { useTranslation } from '@nocobase/i18n/client';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import type { AgentView } from '../../../shared/agents.js';
import type {
  ModelOption,
  ModelProviderOption,
  ModelServiceView,
  ProviderModel,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { SecretInput } from '../../components/secret-input.js';
import { Button } from '../../components/ui/button.js';
import { Field, FieldDescription, FieldError, FieldLabel } from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { errorText } from '../../hooks/use-notify.js';
import {
  baseUrlOf,
  hostOf,
  newServiceTitle,
  serviceStatus,
  validBaseUrl,
} from '../../online/model.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import { stateOf } from './agent-state.js';
import type {
  AddedAgent,
  AddOutcome,
  AvailableSource,
  KindSources,
  SourceEvents,
  SourceModel,
  UnavailableSource,
} from './add-agent-sources.js';

const keyOf = (service: string, model: string) => `${service}\u0000${model}`;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** The chat models a service could add: those it offers, then those its provider lists that it does not offer. */
function chatModelsOf(
  service: ModelServiceView,
  listed: readonly ProviderModel[] | undefined,
): ModelOption[] {
  const offered = service.models.filter((model) => model.kind === 'chat');
  const known = new Set(service.models.map((model) => model.value));
  const more = (listed ?? [])
    .filter((model) => model.kind === 'chat' && !known.has(model.id))
    .map(
      (model): ModelOption => ({
        value: model.id,
        label: model.id,
        kind: 'chat',
        dimensions: null,
      }),
    );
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
  readonly services: readonly ModelServiceView[];
  readonly add: (keys: readonly string[]) => Promise<AddOutcome>;
} {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const canManage = useSetting('agents.services', 'manage');
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
    enabled: active,
  });
  const list = services.data ?? [];
  const usable = list.filter((service) =>
    ['on', 'noModels'].includes(serviceStatus(service)),
  );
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
    subtitle: hostOf(service) ?? '',
    models: chatModelsOf(service, listed[index]?.data)
      .filter((model) => !taken.has(keyOf(service.name, model.value)))
      .map(
        (model): SourceModel => ({
          key: keyOf(service.name, model.value),
          label: model.label || model.value,
          id: model.label && model.label !== model.value ? model.value : '',
          goodAt: '',
          tags: model.capabilities?.webSearch
            ? [t('agents.add.tags.webSearch')]
            : [],
        }),
      ),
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
      const service = list.find((item) => item.name === name);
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
    loading: active && !services.data && !services.isError,
    error: services.isError && !services.data ? services.error : null,
    retry: () => void services.refetch(),
    available,
    unavailable,
    added,
    canAddSource: canManage,
    services: list,
    add,
  };
}

/** A service without an API key: paste one, kept only once the provider answers with it. */
function SaveKey({
  service,
  events,
}: {
  readonly service: ModelServiceView;
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const [key, setKey] = useState('');
  const save = useMutation({
    mutationFn: async () => {
      const answer = await api.providerModels({
        service: service.name,
        apiKey: key.trim(),
      });
      if (!answer.ok) throw new Error(answer.message);
      await api.updateService(service.name, { apiKey: key.trim() });
      queryClient.setQueryData(
        agentsKeys.providerModels(service.name),
        answer.items,
      );
      return answer.items.filter((model) => model.kind === 'chat').length;
    },
    onSuccess: async (count) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
      events.onReady(
        service.name,
        t('agents.add.fixed.connected', { title: service.title, count }),
      );
    },
  });
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <SecretInput
        isSet={false}
        className='h-8 min-w-44 flex-1'
        placeholder={t('agents.add.fix.keyPlaceholder', {
          title: service.title,
        })}
        aria-label={t('agents.add.fix.keyPlaceholder', {
          title: service.title,
        })}
        value={key}
        aria-invalid={save.isError || undefined}
        onChange={(event) => setKey(event.target.value)}
        data-testid={`add-agent-fix-key-${service.name}`}
      />
      <Button
        type='button'
        size='sm'
        disabled={!key.trim() || save.isPending}
        onClick={() => save.mutate()}
        data-testid={`add-agent-fix-save-${service.name}`}
      >
        {save.isPending ? <Spinner data-icon='inline-start' /> : null}
        {t('agents.add.fix.saveKey')}
      </Button>
      {save.isError ? (
        <p role='alert' className='w-full text-xs text-destructive'>
          {t('agents.add.fix.connectFailed', {
            message: errorText(t, save.error, messageOf(save.error)),
          })}
        </p>
      ) : null}
    </div>
  );
}

/** A service turned off: turn it on. */
function EnableService({
  service,
  events,
}: {
  readonly service: ModelServiceView;
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const enable = useMutation({
    mutationFn: () => api.updateService(service.name, { enabled: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
      events.onReady(
        service.name,
        t('agents.add.fixed.enabled', { title: service.title }),
      );
    },
  });
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <span className='text-xs text-muted-foreground'>
        {t('agents.add.fix.disabledHint')}
      </span>
      <Button
        type='button'
        size='sm'
        variant='outline'
        disabled={enable.isPending}
        onClick={() => enable.mutate()}
        data-testid={`add-agent-fix-enable-${service.name}`}
      >
        {t('agents.add.fix.enable')}
      </Button>
      {enable.isError ? (
        <p role='alert' className='w-full text-xs text-destructive'>
          {errorText(t, enable.error, messageOf(enable.error))}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Adds a model service in place: choose a provider, paste its API key (and a base URL where it needs one, or to use a
 * proxy), and "Connect and fetch models". Nothing is saved unless the provider lists its models with that key.
 */
export function ServiceForm({
  first,
  services,
  events,
}: {
  readonly first: boolean;
  readonly services: readonly ModelServiceView[];
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  const [providerName, setProviderName] = useState<string | null>(null);
  const provider: ModelProviderOption | null =
    providers.find((option) => option.name === providerName) ??
    providers[0] ??
    null;
  const [key, setKey] = useState('');
  const [url, setUrl] = useState('');
  const [customUrl, setCustomUrl] = useState(false);
  const needsUrl = provider !== null && !provider.defaultBaseUrl;
  const urlInvalid = !validBaseUrl(url) || (needsUrl && !url.trim());
  const connect = useMutation({
    mutationFn: async (chosen: ModelProviderOption) => {
      const baseUrl = baseUrlOf(url, chosen);
      const answer = await api.providerModels({
        provider: chosen.name,
        baseUrl,
        apiKey: key.trim() || null,
      });
      if (!answer.ok) throw new Error(answer.message);
      const saved = await api.createService({
        title: newServiceTitle(chosen, services),
        provider: chosen.name,
        baseUrl,
        ...(key.trim() ? { apiKey: key.trim() } : {}),
        models: [],
        enabled: true,
      });
      queryClient.setQueryData(
        agentsKeys.providerModels(saved.name),
        answer.items,
      );
      return {
        saved,
        count: answer.items.filter((model) => model.kind === 'chat').length,
      };
    },
    onSuccess: async ({ saved, count }) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
      events.onReady(
        saved.name,
        t('agents.add.serviceForm.added', { title: saved.title, count }),
        { fresh: true },
      );
    },
  });
  const canConnect =
    provider !== null &&
    !urlInvalid &&
    (!provider.keyRequired || key.trim() !== '') &&
    !connect.isPending;
  return (
    <form
      className='space-y-4 px-3 py-3.5 sm:pl-9'
      onSubmit={(event) => {
        event.preventDefault();
        if (canConnect && provider) connect.mutate(provider);
      }}
      data-testid='add-agent-service-form'
    >
      {first ? (
        <p className='text-xs text-muted-foreground'>
          {t('agents.add.serviceForm.intro')}
        </p>
      ) : null}
      <Field>
        <FieldLabel>{t('agents.add.serviceForm.provider')}</FieldLabel>
        <div
          className='flex flex-wrap gap-1.5'
          role='radiogroup'
          aria-label={t('agents.add.serviceForm.provider')}
        >
          {providers.map((option) => {
            const on = option.name === provider?.name;
            return (
              <button
                key={option.name}
                type='button'
                role='radio'
                aria-checked={on}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-sm transition-colors',
                  on
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'hover:bg-muted/50',
                )}
                onClick={() => {
                  setProviderName(option.name);
                  connect.reset();
                }}
                data-testid={`add-agent-provider-${option.name}`}
              >
                {option.title}
              </button>
            );
          })}
        </div>
      </Field>
      {needsUrl ? (
        <UrlField url={url} onChange={setUrl} required />
      ) : null}
      <Field data-invalid={connect.isError || undefined}>
        <FieldLabel htmlFor='add-agent-service-key'>
          {t('agents.add.serviceForm.apiKey')}
          {provider?.keyRequired ? (
            <span className='text-destructive'>*</span>
          ) : null}
        </FieldLabel>
        <SecretInput
          id='add-agent-service-key'
          isSet={false}
          placeholder={t('agents.add.serviceForm.keyPlaceholder')}
          value={key}
          aria-invalid={connect.isError || undefined}
          onChange={(event) => {
            setKey(event.target.value);
            connect.reset();
          }}
          data-testid='add-agent-service-key'
        />
        {connect.isError ? (
          <FieldError data-testid='add-agent-service-error'>
            {t('agents.add.serviceForm.failed', {
              message: errorText(t, connect.error, messageOf(connect.error)),
            })}
          </FieldError>
        ) : null}
      </Field>
      {needsUrl ? null : customUrl ? (
        <UrlField
          url={url}
          onChange={setUrl}
          placeholder={provider?.defaultBaseUrl ?? ''}
        />
      ) : (
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto p-0 text-xs'
          onClick={() => setCustomUrl(true)}
        >
          {t('agents.add.serviceForm.customUrl')}
        </Button>
      )}
      <div className='flex flex-wrap items-center gap-3'>
        <Button
          type='submit'
          size='sm'
          disabled={!canConnect}
          data-testid='add-agent-service-connect'
        >
          {connect.isPending ? <Spinner data-icon='inline-start' /> : null}
          {connect.isPending
            ? t('agents.add.serviceForm.connecting')
            : t('agents.add.serviceForm.connect')}
        </Button>
        {provider ? (
          <span className='text-xs text-muted-foreground'>
            {t('agents.add.serviceForm.savedAs', {
              title: newServiceTitle(provider, services),
            })}
          </span>
        ) : null}
      </div>
    </form>
  );
}

function UrlField({
  url,
  onChange,
  required = false,
  placeholder = 'https://',
}: {
  readonly url: string;
  readonly onChange: (url: string) => void;
  readonly required?: boolean;
  readonly placeholder?: string;
}): ReactElement {
  const { t } = useTranslation();
  const invalid = !validBaseUrl(url);
  return (
    <Field data-invalid={invalid || undefined}>
      <FieldLabel htmlFor='add-agent-service-url'>
        {t('agents.add.serviceForm.baseUrl')}
        {required ? <span className='text-destructive'>*</span> : null}
      </FieldLabel>
      <Input
        id='add-agent-service-url'
        className='font-mono'
        value={url}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldDescription>
        {invalid
          ? t('services.connection.baseUrlInvalid')
          : required
            ? t('agents.add.serviceForm.baseUrlRequired')
            : t('agents.add.serviceForm.baseUrlHint', { url: placeholder })}
      </FieldDescription>
    </Field>
  );
}
