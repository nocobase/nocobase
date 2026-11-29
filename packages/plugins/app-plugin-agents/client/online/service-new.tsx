/**
 * Adding a model service, in a dialog: the provider as a card, its API key, then "Test and fetch models" asks the
 * provider for its models over that connection and ticks its plainest two chat models and first embedding model
 * (`commonModels`), which people may change before adding. The name and base URL wait, folded away, with their
 * defaults. A provider that refuses says why under the key.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2Icon, RefreshCwIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  ModelProviderOption,
  ModelServiceView,
  ProviderModel,
} from '../../shared/models.js';
import { agentsKeys } from '../api/keys.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import { DialogClose, DialogFooter } from '../components/ui/dialog.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../components/ui/field.js';
import { Input } from '../components/ui/input.js';
import { Spinner } from '../components/ui/spinner.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useNotify } from '../hooks/use-notify.js';
import { cn } from 'cn';
import {
  baseUrlOf,
  commonModels,
  newServiceTitle,
  validBaseUrl,
} from './model.js';
import { useModelProviders } from './use-model-providers.js';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export function NewServiceForm({
  services,
  onDone,
}: {
  readonly services: readonly ModelServiceView[];
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  const [provider, setProvider] = useState<ModelProviderOption | null>(
    () => providers[0] ?? null,
  );
  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set());
  const id = (part: string) => `ag-new-service-${part}`;

  const fetchModels = useMutation({
    mutationFn: async (): Promise<readonly ProviderModel[]> => {
      const answer = await api.providerModels({
        ...(provider ? { provider: provider.name } : {}),
        baseUrl: baseUrlOf(url, provider),
        apiKey: key.trim() || null,
      });
      if (!answer.ok) throw new Error(answer.message);
      return answer.items;
    },
    onSuccess: (items) => setChosen(new Set(commonModels(items))),
  });
  const listed = fetchModels.data ?? null;
  const save = useMutation({
    mutationFn: (target: ModelProviderOption) =>
      api.createService({
        provider: target.name,
        title: title.trim() || newServiceTitle(target, services),
        baseUrl: baseUrlOf(url, target),
        ...(key.trim() ? { apiKey: key.trim() } : {}),
        enabled: true,
        models: (listed ?? [])
          .filter((model) => chosen.has(model.id))
          .map((model) => ({
            value: model.id,
            label: model.id,
            kind: model.kind,
            dimensions: null,
          })),
      }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(t('services.add.created', { title: saved.title }));
      onDone();
    },
    onError: (error) => notify.error(error),
  });

  const choose = (next: ModelProviderOption) => {
    setProvider(next);
    fetchModels.reset();
    setChosen(new Set());
  };
  const keyMissing = Boolean(provider?.keyRequired) && !key.trim();
  const urlInvalid =
    !validBaseUrl(url) ||
    (provider !== null && !provider.defaultBaseUrl && !url.trim());
  const query = search.trim().toLowerCase();
  const shown = (listed ?? []).filter(
    (model) => !query || model.id.toLowerCase().includes(query),
  );

  return (
    <form
      className='flex min-h-0 flex-1 flex-col gap-4'
      onSubmit={(event) => {
        event.preventDefault();
        if (provider && listed && !save.isPending) save.mutate(provider);
      }}
    >
      <div className='-mx-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4'>
        <Field>
          <FieldLabel id={id('provider')}>
            {t('services.add.provider')}
          </FieldLabel>
          <div
            role='radiogroup'
            aria-labelledby={id('provider')}
            className='grid grid-cols-2 gap-2 sm:grid-cols-3'
          >
            {providers.map((option) => {
              const on = option.name === provider?.name;
              return (
                <button
                  key={option.name}
                  type='button'
                  role='radio'
                  aria-checked={on}
                  data-testid={`new-service-provider-${option.name}`}
                  onClick={() => choose(option)}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                    on && 'border-primary bg-primary/5',
                  )}
                >
                  {option.title}
                </button>
              );
            })}
          </div>
        </Field>

        <Field data-invalid={fetchModels.isError || undefined}>
          <FieldLabel htmlFor={id('key')}>
            {t('services.connection.apiKey')}
          </FieldLabel>
          <Input
            id={id('key')}
            type='password'
            autoComplete='off'
            className='font-mono'
            placeholder={t('services.connection.keyPlaceholder')}
            value={key}
            aria-invalid={fetchModels.isError || undefined}
            onChange={(event) => {
              setKey(event.target.value);
              if (fetchModels.isError) fetchModels.reset();
            }}
          />
          {fetchModels.isError ? (
            <FieldError data-testid='new-service-refused'>
              {t('services.add.refused', {
                message: messageOf(fetchModels.error),
              })}
            </FieldError>
          ) : (
            <FieldDescription>{t('services.add.keyHint')}</FieldDescription>
          )}
        </Field>

        <details className='text-sm'>
          <summary className='cursor-pointer text-muted-foreground'>
            {t('services.add.more')}
          </summary>
          <div className='mt-3 flex flex-col gap-4'>
            <Field>
              <FieldLabel htmlFor={id('title')}>
                {t('services.service.name')}
              </FieldLabel>
              <Input
                id={id('title')}
                value={title}
                placeholder={
                  provider ? newServiceTitle(provider, services) : undefined
                }
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field data-invalid={!validBaseUrl(url) || undefined}>
              <FieldLabel htmlFor={id('url')}>
                {t('services.connection.baseUrl')}
              </FieldLabel>
              <Input
                id={id('url')}
                className='font-mono'
                value={url}
                aria-invalid={!validBaseUrl(url) || undefined}
                placeholder={provider?.defaultBaseUrl ?? 'https://'}
                onChange={(event) => setUrl(event.target.value)}
              />
              <FieldDescription>
                {provider?.defaultBaseUrl
                  ? t('services.connection.baseUrlHint', {
                      url: provider.defaultBaseUrl,
                    })
                  : t('services.connection.baseUrlRequired')}
              </FieldDescription>
            </Field>
          </div>
        </details>

        {listed ? (
          <section
            className='flex flex-col gap-2'
            aria-label={t('services.models.title')}
            data-testid='new-service-models'
          >
            <div className='flex flex-wrap items-center gap-2'>
              <p
                role='status'
                className='flex flex-1 items-center gap-1.5 text-sm text-[color:var(--status-success)]'
              >
                <CheckCircle2Icon className='size-4' aria-hidden='true' />
                {t('services.add.fetched', { count: listed.length })}
              </p>
              <Input
                type='search'
                className='h-7 w-44'
                aria-label={t('services.models.search')}
                placeholder={t('services.models.search')}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <ul className='flex max-h-56 flex-col overflow-y-auto rounded-lg border p-1'>
              {shown.map((model) => (
                <li key={model.id}>
                  <label className='flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-muted/50'>
                    <Checkbox
                      checked={chosen.has(model.id)}
                      aria-label={model.id}
                      onCheckedChange={(on: boolean) =>
                        setChosen((current) => {
                          const next = new Set(current);
                          if (on) next.add(model.id);
                          else next.delete(model.id);
                          return next;
                        })
                      }
                    />
                    <span className='min-w-0 flex-1 truncate font-mono text-sm'>
                      {model.id}
                    </span>
                    <Badge variant='outline'>
                      {t(`services.models.kinds.${model.kind}`)}
                    </Badge>
                  </label>
                </li>
              ))}
            </ul>
            <p className='text-xs text-muted-foreground'>
              {t('services.add.chosenHint', { count: chosen.size })}
            </p>
          </section>
        ) : (
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              disabled={
                !provider || keyMissing || urlInvalid || fetchModels.isPending
              }
              onClick={() => fetchModels.mutate()}
              data-testid='new-service-fetch'
            >
              {fetchModels.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <RefreshCwIcon data-icon='inline-start' />
              )}
              {t('services.add.fetch')}
            </Button>
            <span className='text-sm text-muted-foreground'>
              {t('services.add.fetchHint')}
            </span>
          </div>
        )}
      </div>

      <DialogFooter>
        <DialogClose render={<Button type='button' variant='outline' />}>
          {t('actions.cancel')}
        </DialogClose>
        <Button
          type='submit'
          disabled={!provider || !listed || save.isPending}
          data-testid='new-service-save'
        >
          {save.isPending ? <Spinner data-icon='inline-start' /> : null}
          {listed
            ? t('services.add.saveWith', { count: chosen.size })
            : t('services.add.save')}
        </Button>
      </DialogFooter>
    </form>
  );
}
