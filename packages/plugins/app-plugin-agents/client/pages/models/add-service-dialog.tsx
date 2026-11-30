/**
 * `AddServiceDialog`: adds a model service in three steps on one form: pick the provider from its cards, paste the key
 * (the base URL and name fold away as optional), then "Test and fetch models" lists the provider's models with the
 * common ones ticked. "Add service" saves it with the ticked models, which can be changed later in its sheet.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2Icon,
  ChevronRightIcon,
  RefreshCwIcon,
  SearchIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  ModelOption,
  ModelProviderOption,
  ModelServiceView,
  ProviderModel,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Field,
  FieldDescription,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import {
  baseUrlOf,
  commonModels,
  newServiceTitle,
  validBaseUrl,
} from '../../online/model.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import { ProviderAvatar } from './provider-avatar.js';

export function AddServiceDialog({
  open,
  services,
  onOpenChange,
  onAdded,
}: {
  readonly open: boolean;
  readonly services: readonly ModelServiceView[];
  readonly onOpenChange: (open: boolean) => void;
  /** The service just saved, for a page that picks it next (an agent's model). */
  readonly onAdded?: (service: ModelServiceView) => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>{t('services.add.title')}</DialogTitle>
          <DialogDescription>{t('services.add.description')}</DialogDescription>
        </DialogHeader>
        <AddServiceForm
          key={String(open)}
          services={services}
          onDone={(saved) => {
            onOpenChange(false);
            onAdded?.(saved);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

/** What fetching the provider's models found: its models, or what it said instead. */
type Fetched =
  | { readonly ok: true; readonly items: readonly ProviderModel[] }
  | { readonly ok: false; readonly message: string };

function AddServiceForm({
  services,
  onDone,
}: {
  readonly services: readonly ModelServiceView[];
  readonly onDone: (saved: ModelServiceView) => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  const [provider, setProvider] = useState<ModelProviderOption | null>(
    providers[0] ?? null,
  );
  const [title, setTitle] = useState(() =>
    providers[0] ? newServiceTitle(providers[0], services) : '',
  );
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [fetched, setFetched] = useState<Fetched | null>(null);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const id = (part: string) => `ag-add-service-${part}`;

  const choose = (next: ModelProviderOption) => {
    if (
      !title.trim() ||
      (provider && title === newServiceTitle(provider, services))
    )
      setTitle(newServiceTitle(next, services));
    setProvider(next);
    setFetched(null);
    setPicked(new Set());
  };
  const fetchModels = useMutation({
    mutationFn: (chosen: ModelProviderOption) =>
      api.providerModels({
        provider: chosen.name,
        baseUrl: baseUrlOf(url, chosen),
        apiKey: key.trim() || null,
      }),
    onSuccess: (answer) => {
      setFetched(answer);
      if (answer.ok) setPicked(new Set(commonModels(answer.items)));
    },
    onError: (error) =>
      setFetched({
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      }),
  });
  const create = useMutation({
    mutationFn: (chosen: ModelProviderOption) => {
      const items = fetched?.ok ? fetched.items : [];
      const models: ModelOption[] = items
        .filter((model) => picked.has(model.id))
        .map((model) => ({
          value: model.id,
          label: model.id,
          kind: model.kind,
          dimensions: null,
        }));
      return api.createService({
        title: title.trim() || newServiceTitle(chosen, services),
        provider: chosen.name,
        baseUrl: baseUrlOf(url, chosen),
        apiKey: key.trim() || null,
        models,
        enabled: true,
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(t('services.add.created', { title: saved.title }));
      onDone(saved);
    },
    onError: (error) => notify.error(error),
  });

  const needsUrl = provider !== null && !provider.defaultBaseUrl;
  const urlInvalid = !validBaseUrl(url) || (needsUrl && !url.trim());
  const keyMissing = Boolean(provider?.keyRequired) && !key.trim();
  const canFetch = provider !== null && !keyMissing && !urlInvalid;
  const query = search.trim().toLowerCase();
  const items = fetched?.ok ? fetched.items : [];
  const shown = query
    ? items.filter((model) => model.id.toLowerCase().includes(query))
    : items;
  const canCreate = canFetch && fetched !== null && !create.isPending;

  return (
    <form
      className='flex min-h-0 flex-1 flex-col gap-4'
      onSubmit={(event) => {
        event.preventDefault();
        if (canCreate && provider) create.mutate(provider);
      }}
    >
      <div className='-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4'>
        <fieldset className='flex flex-col gap-2'>
          <legend className='mb-2 text-sm font-medium'>
            {t('services.add.provider')}
          </legend>
          <div
            role='radiogroup'
            aria-label={t('services.add.provider')}
            className='grid grid-cols-2 gap-2 sm:grid-cols-3'
          >
            {providers.map((option) => {
              const selected = option.name === provider?.name;
              return (
                <button
                  key={option.name}
                  type='button'
                  role='radio'
                  aria-checked={selected}
                  className={
                    selected
                      ? 'flex items-center gap-2 rounded-lg border border-primary bg-primary/5 px-3 py-2.5 text-left text-sm ring-1 ring-primary'
                      : 'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm hover:bg-muted/60'
                  }
                  onClick={() => choose(option)}
                >
                  <ProviderAvatar
                    provider={option.title}
                    size='sm'
                    className='size-5 text-[0.625rem]'
                  />
                  <span className='truncate'>{option.title}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field>
          <FieldLabel htmlFor={id('key')}>
            {t('services.connection.apiKey')}
          </FieldLabel>
          <Input
            id={id('key')}
            type='password'
            autoComplete='new-password'
            className='font-mono'
            placeholder={t('services.connection.keyPlaceholder')}
            value={key}
            onChange={(event) => {
              setKey(event.target.value);
              setFetched(null);
            }}
          />
        </Field>

        <Collapsible defaultOpen={needsUrl}>
          <CollapsibleTrigger className='group flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground'>
            <ChevronRightIcon className='size-3.5 transition-transform group-data-[panel-open]:rotate-90' />
            {t('services.add.advanced')}
          </CollapsibleTrigger>
          <CollapsibleContent className='mt-3 grid gap-4 sm:grid-cols-2'>
            <Field data-invalid={urlInvalid || undefined}>
              <FieldLabel htmlFor={id('url')}>
                {t('services.connection.baseUrl')}
              </FieldLabel>
              <Input
                id={id('url')}
                className='font-mono'
                value={url}
                aria-invalid={urlInvalid || undefined}
                placeholder={provider?.defaultBaseUrl ?? 'https://'}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setFetched(null);
                }}
              />
              <FieldDescription>
                {!validBaseUrl(url)
                  ? t('services.connection.baseUrlInvalid')
                  : needsUrl
                    ? t('services.connection.baseUrlRequired')
                    : t('services.connection.baseUrlHint')}
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor={id('title')}>
                {t('services.service.name')}
              </FieldLabel>
              <Input
                id={id('title')}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </CollapsibleContent>
        </Collapsible>

        {fetched?.ok ? (
          <div className='flex flex-col gap-2'>
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <p
                role='status'
                className='flex items-center gap-1.5 text-sm text-[var(--status-success,var(--foreground))]'
              >
                <CheckCircle2Icon className='size-4' />
                {t('services.add.fetched', { count: fetched.items.length })}
              </p>
              <InputGroup className='w-full sm:w-48'>
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  aria-label={t('services.models.search')}
                  placeholder={t('services.models.search')}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </InputGroup>
            </div>
            <ul
              aria-label={t('services.models.section')}
              className='max-h-64 divide-y overflow-y-auto rounded-lg border'
            >
              {shown.map((model) => (
                <li key={model.id} aria-label={model.id}>
                  <label className='flex cursor-pointer items-center gap-2.5 px-3 py-2 hover:bg-muted/50'>
                    <Checkbox
                      checked={picked.has(model.id)}
                      aria-label={model.id}
                      onCheckedChange={(on: boolean) =>
                        setPicked((current) => {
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
                    <AgTag tone='grey'>
                      {t(`services.models.kinds.${model.kind}`)}
                    </AgTag>
                  </label>
                </li>
              ))}
            </ul>
            <p className='text-sm text-muted-foreground'>
              {t('services.add.picked', { count: picked.size })}
            </p>
          </div>
        ) : (
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              disabled={!canFetch || fetchModels.isPending}
              onClick={() => {
                if (provider) fetchModels.mutate(provider);
              }}
            >
              {fetchModels.isPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <RefreshCwIcon data-icon='inline-start' />
              )}
              {t('services.add.fetch')}
            </Button>
            {fetched && !fetched.ok ? (
              <p role='alert' className='text-sm break-words text-destructive'>
                {t('services.models.fetchFailed', { message: fetched.message })}
              </p>
            ) : (
              <p className='text-sm text-muted-foreground'>
                {t('services.add.fetchHint')}
              </p>
            )}
          </div>
        )}
      </div>

      <DialogFooter>
        <DialogClose render={<Button type='button' variant='outline' />}>
          {t('actions.cancel')}
        </DialogClose>
        <Button type='submit' disabled={!canCreate}>
          {create.isPending ? <Spinner data-icon='inline-start' /> : null}
          {picked.size > 0
            ? t('services.add.submitWithModels', { count: picked.size })
            : t('services.add.submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}
