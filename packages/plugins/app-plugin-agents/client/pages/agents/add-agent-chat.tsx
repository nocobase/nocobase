/**
 * The fixes and forms of the Chat Agent side of "Add agent" (`use-chat-sources.tsx` lists the services). A service
 * without an API key or turned off is fixed in place: save a key once it connects, or turn it on. `ServiceForm` adds a service in place: a provider, an API key and
 * an optional base URL, saved only once the provider lists its models.
 */
import { useUnsavedChanges } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TriangleAlertIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import type {
  ModelConnectionFailure,
  ModelProviderOption,
  ModelServiceView,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { SecretInput } from '../../components/secret-input.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import {
  errorText,
  failureReason,
  ModelAnswerError,
  modelFailureText,
  useNotify,
} from '../../hooks/use-notify.js';
import {
  baseUrlOf,
  newServiceTitle,
  validBaseUrl,
} from '../../online/model.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import type { SourceEvents } from './add-agent-sources.js';

/** Whether the provider refused the key or was never reached; null when neither is known. */
const reasonOf = (error: unknown): ModelConnectionFailure | null =>
  error instanceof ModelAnswerError ? (error.answer.reason ?? null) : null;

/** The failure of a connection whose provider did not answer at all. */
const unreachableOf = (error: unknown): ModelAnswerError | null =>
  error instanceof ModelAnswerError && error.answer.reason === 'network'
    ? error
    : null;

/** The server got no answer from the provider: says so, and what to check, without blaming what was typed. */
function Unreachable({
  title,
  error,
  testId,
}: {
  readonly title: string;
  readonly error: ModelAnswerError;
  readonly testId: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <Alert variant='destructive' data-testid={testId}>
      <TriangleAlertIcon aria-hidden />
      <AlertTitle>{t('agents.add.unreachable.title', { title })}</AlertTitle>
      <AlertDescription>
        <p>{t('agents.add.unreachable.hint')}</p>
        <p className='text-xs break-words'>
          {t('agents.add.unreachable.detail', {
            // The code of a refused or lost connection helps whoever checks it; a timeout is said in words.
            message:
              error.answer.failure?.reason === 'unreachable'
                ? error.message
                : failureReason(t, error),
          })}
        </p>
      </AlertDescription>
    </Alert>
  );
}

/** A service without an API key: paste one, kept only once the provider answers with it. */
export function SaveKey({
  service,
  events,
}: {
  readonly service: ModelServiceView;
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const [key, setKey] = useState('');
  useUnsavedChanges(key.trim() !== '');
  const save = useMutation({
    mutationFn: async () => {
      const answer = await api.providerModels({
        service: service.name,
        apiKey: key.trim(),
      });
      if (!answer.ok) throw new ModelAnswerError(answer);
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
  const saveUnreachable = unreachableOf(save.error);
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
        aria-invalid={reasonOf(save.error) === 'auth' || undefined}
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
      {saveUnreachable ? (
        <Unreachable
          title={service.title}
          error={saveUnreachable}
          testId={`add-agent-fix-unreachable-${service.name}`}
        />
      ) : save.isError ? (
        <p role='alert' className='w-full text-xs text-destructive'>
          {t('agents.add.fix.connectFailed', {
            message: failureReason(t, save.error),
          })}
        </p>
      ) : null}
    </div>
  );
}

/** A service turned off: turn it on. */
export function EnableService({
  service,
  events,
}: {
  readonly service: ModelServiceView;
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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
      <Button
        type='button'
        size='sm'
        disabled={enable.isPending}
        onClick={() => enable.mutate()}
        data-testid={`add-agent-fix-enable-${service.name}`}
      >
        {t('agents.add.fix.enable')}
      </Button>
      {enable.isError ? (
        <p role='alert' className='w-full text-xs text-destructive'>
          {errorText(t, enable.error, t('common.requestFailed'))}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Adds a model service in place: choose a provider, paste its API key (and a base URL where it needs one, or to use a
 * proxy), and "Connect and fetch models". Nothing is saved unless the provider lists its models with that key. A
 * provider that does not list its models can instead be connected through one model id: saved only once that model
 * answers with the key, and the model is then listed checked, to be added like any other.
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
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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
      if (!answer.ok) {
        // An answer without a list, unlike no answer, is what connecting through a model id is for.
        if (answer.reason !== 'network') setByIdOffered(true);
        throw new ModelAnswerError(answer);
      }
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
        count === 0
          ? t('agents.add.serviceForm.addedNoModels', { title: saved.title })
          : t('agents.add.serviceForm.added', { title: saved.title, count }),
        { fresh: true },
      );
    },
  });
  const [modelId, setModelId] = useState('');
  // Offered until another provider is chosen, so correcting the key or the URL keeps the way in and the id typed.
  const [byIdOffered, setByIdOffered] = useState(false);
  // Typed connection details are lost when the drawer closes, so closing asks first.
  useUnsavedChanges(
    key.trim() !== '' || url.trim() !== '' || modelId.trim() !== '',
  );
  const connectById = useMutation({
    mutationFn: async (chosen: ModelProviderOption) => {
      const baseUrl = baseUrlOf(url, chosen);
      const id = modelId.trim();
      const check = await api.checkConnection({
        provider: chosen.name,
        baseUrl,
        apiKey: key.trim() || null,
        model: id,
        kind: 'chat',
        dimensions: null,
      });
      if (!check.ok) throw new ModelAnswerError(check);
      const saved = await api.createService({
        title: newServiceTitle(chosen, services),
        provider: chosen.name,
        baseUrl,
        ...(key.trim() ? { apiKey: key.trim() } : {}),
        models: [],
        enabled: true,
      });
      queryClient.setQueryData(agentsKeys.providerModels(saved.name), []);
      return { saved, id };
    },
    onSuccess: async ({ saved, id }) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
      events.onReady(
        saved.name,
        t('agents.add.serviceForm.addedById', { title: saved.title, id }),
        { fresh: true, byId: id },
      );
    },
  });
  const busy = connect.isPending || connectById.isPending;
  const reset = () => {
    connect.reset();
    connectById.reset();
  };
  // Either way of connecting forgets what the other answered, so only the latest attempt's failure shows.
  const connectListing = (chosen: ModelProviderOption) => {
    reset();
    connect.mutate(chosen);
  };
  const connectModel = (chosen: ModelProviderOption) => {
    reset();
    connectById.mutate(chosen);
  };
  const changeUrl = (value: string) => {
    setUrl(value);
    reset();
  };
  const failure = connect.error ?? connectById.error;
  // Only an answer refusing the key puts the error on the key; no answer at all says nothing of it.
  const keyRefused = reasonOf(failure) === 'auth';
  const unreachable = unreachableOf(failure);
  const modelRefused =
    connectById.isError && reasonOf(connectById.error) === null;
  const connectError =
    connect.error && reasonOf(connect.error) !== 'network' ? (
      <FieldError data-testid='add-agent-service-error'>
        {t('agents.add.serviceForm.failed', {
          message: failureReason(t, connect.error),
        })}
      </FieldError>
    ) : null;
  const canConnect =
    provider !== null &&
    !urlInvalid &&
    (!provider.keyRequired || key.trim() !== '') &&
    !busy;
  return (
    <form
      className='space-y-4 px-3 py-3.5 sm:pl-9'
      onSubmit={(event) => {
        event.preventDefault();
        if (canConnect && provider) connectListing(provider);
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
                  setByIdOffered(false);
                  reset();
                }}
                data-testid={`add-agent-provider-${option.name}`}
              >
                {option.title}
              </button>
            );
          })}
        </div>
      </Field>
      {needsUrl ? <UrlField url={url} onChange={changeUrl} required /> : null}
      <Field data-invalid={keyRefused || undefined}>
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
          aria-invalid={keyRefused || undefined}
          onChange={(event) => {
            setKey(event.target.value);
            reset();
          }}
          data-testid='add-agent-service-key'
        />
        {keyRefused ? connectError : null}
      </Field>
      {keyRefused ? null : connectError}
      {unreachable && provider ? (
        <Unreachable
          title={provider.title}
          error={unreachable}
          testId='add-agent-service-unreachable'
        />
      ) : null}
      {byIdOffered ? (
        <Field data-invalid={modelRefused || undefined}>
          <FieldLabel htmlFor='add-agent-service-model-id'>
            {t('agents.add.serviceForm.byIdLabel')}
          </FieldLabel>
          <div className='flex flex-wrap gap-2'>
            <Input
              id='add-agent-service-model-id'
              className='h-8 min-w-0 flex-1 font-mono'
              value={modelId}
              placeholder={t('agents.add.byId.placeholder')}
              aria-invalid={modelRefused || undefined}
              onChange={(event) => {
                setModelId(event.target.value);
                connectById.reset();
              }}
              data-testid='add-agent-service-model-id'
            />
            <Button
              type='button'
              size='sm'
              disabled={!canConnect || modelId.trim() === ''}
              onClick={() => {
                if (provider) connectModel(provider);
              }}
              data-testid='add-agent-service-connect-by-id'
            >
              {connectById.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : null}
              {t('agents.add.serviceForm.connectById')}
            </Button>
          </div>
          {connectById.isError && !unreachable ? (
            <FieldError data-testid='add-agent-service-by-id-error'>
              {t('agents.add.serviceForm.failed', {
                message: failureReason(t, connectById.error),
              })}
            </FieldError>
          ) : (
            <FieldDescription>
              {t('agents.add.serviceForm.byIdHint')}
            </FieldDescription>
          )}
        </Field>
      ) : null}
      {needsUrl ? null : customUrl ? (
        <UrlField
          url={url}
          onChange={changeUrl}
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
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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

/** Tries a service's first chat model and says whether it answered; managing model services needs it. */
export function TestConnection({
  service,
  model,
}: {
  readonly service: string;
  readonly model: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const test = useMutation({
    mutationFn: () =>
      api.checkConnection({ service, model, kind: 'chat', dimensions: null }),
    onSuccess: (check) => {
      if (check.ok) notify.success(t('agents.add.connectionOk'));
      else
        notify.error(
          undefined,
          t('agents.add.connectionFailed', {
            message: modelFailureText(t, check),
          }),
        );
    },
    onError: (error) => notify.error(error),
  });
  return (
    <button
      type='button'
      className='text-primary hover:underline disabled:opacity-50'
      disabled={test.isPending}
      onClick={() => test.mutate()}
      data-testid={`add-agent-test-${service}`}
    >
      {t('agents.add.testConnection')}
    </button>
  );
}
