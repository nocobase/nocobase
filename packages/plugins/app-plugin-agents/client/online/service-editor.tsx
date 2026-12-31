/**
 * `ServiceDialog`: one model service in a dialog, added or edited in a single form saved at once: the provider type
 * (when adding), name, base URL, the write-only API key (`SecretInput`: empty keeps the saved key), a connection test,
 * the models (fetched from the provider or added by ID, each checked or not, each a chat, embedding or rerank model of
 * the kinds the provider serves, an embedding model with an optional vector size) and the on/off switch. A model's kind
 * is guessed from its id only as a default: it can be changed on any row, before the model is checked too, and each
 * row's Test checks the model as its kind, saying when it looks like a model of another kind instead. The form scrolls
 * between a fixed header and footer. Who only reads services sees the same form, unchangeable.
 *
 * For an OpenCode base URL the form says which provider type serves which of its model families; the session
 * header is sent automatically.
 */
import {
  useGuardedClose,
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { FlaskConicalIcon, PlusIcon, RefreshCwIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import {
  isOpenCodeUrl,
  type ModelCheck,
  type ModelConnectionRequest,
  type ModelKind,
  type ModelOption,
  type ModelProviderOption,
  type ModelServiceView,
} from '../../shared/models.js';
import { agentsKeys } from '../api/keys.js';
import { SecretInput } from '../components/secret-input.js';
import { UnsavedChangesBoundary } from '../components/unsaved-changes.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../components/ui/field.js';
import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Spinner } from '../components/ui/spinner.js';
import { Switch } from '../components/ui/switch.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useSetting } from '../hooks/use-access.js';
import {
  errorText,
  failureReason,
  ModelAnswerError,
  modelFailureText,
  useNotify,
} from '../hooks/use-notify.js';
import {
  baseUrlOf,
  chatModelsToAdd,
  modelAgentsOf,
  modelRows,
  newServiceTitle,
  providerIn,
  setModelDimensions,
  setModelKind,
  testModelOf,
  toggleModel,
  validBaseUrl,
  validDimensions,
} from './model.js';
import { useServiceAgentsReport } from './service-agents.js';
import { useModelProviders } from './use-model-providers.js';

/** Counts the editor's openings, so each keeps its own draft lists. */
let editorSessions = 0;

/** Saving the service, so its dialog stays open until the answer arrives. */
const SAVE_KEY = ['agents', 'services', 'save'] as const;

/** A model's own test: running, or what it answered when checked as `kind`. */
type ModelTest =
  | { readonly state: 'running' }
  | {
      readonly state: 'done';
      readonly kind: ModelKind;
      readonly check: ModelCheck;
    };

/** The model list shows a search box past this many models. */
const SEARCH_FROM = 8;

export function ServiceDialog({
  open,
  service,
  services,
  canManage,
  onOpenChange,
}: {
  readonly open: boolean;
  /** The service edited; null adds one. */
  readonly service: ModelServiceView | null;
  readonly services: readonly ModelServiceView[];
  readonly canManage: boolean;
  readonly onOpenChange: (open: boolean) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const guard = useUnsavedChangesGuard();
  const close = useGuardedClose(guard, () => onOpenChange(false));
  // While the save runs the dialog stays: closing it would hide whether it worked.
  const saving = useIsMutating({ mutationKey: SAVE_KEY }) > 0;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else if (!saving) close();
      }}
    >
      <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {service ? service.title : t('services.add.title')}
          </DialogTitle>
        </DialogHeader>
        <UnsavedChangesBoundary guard={guard}>
          <ServiceForm
            key={`${String(open)}:${service?.name ?? ''}`}
            service={service}
            services={services}
            canManage={canManage}
            onDone={() => onOpenChange(false)}
          />
        </UnsavedChangesBoundary>
      </DialogContent>
    </Dialog>
  );
}

function ServiceForm({
  service,
  services,
  canManage,
  onDone,
}: {
  readonly service: ModelServiceView | null;
  readonly services: readonly ModelServiceView[];
  readonly canManage: boolean;
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  // By name, resolved on every render: a provider another plugin registers arrives with the server's list, after the
  // built-in ones, and a service of it must not stay without one.
  const [providerName, setProviderName] = useState<string | null>(
    service?.provider ?? null,
  );
  const provider = providerName ? providerIn(providers, providerName) : null;
  const [title, setTitle] = useState(service?.title ?? '');
  const [url, setUrl] = useState(service?.baseUrl ?? '');
  const [key, setKey] = useState('');
  // Bumped when the provider, base URL or key changes: what was fetched or tested over the old connection is dropped.
  const [connectionRevision, setConnectionRevision] = useState(0);
  // Read when an answer arrives, so one asked over an earlier connection is dropped.
  const revisionRef = useRef(0);
  // This opening of the editor: drafts typed in an earlier opening are never read back from the cache.
  // oxlint-disable-next-line react/hook-use-state -- Keep this opening's number.
  const [session] = useState(() => ++editorSessions);
  // What is typed into each embedding model's vector size, kept as typed so a value out of range can be corrected.
  const [dimensionsText, setDimensionsText] = useState<
    Readonly<Record<string, string>>
  >({});
  const [enabled, setEnabled] = useState(service?.enabled ?? true);
  const [models, setModels] = useState<readonly ModelOption[]>(
    service?.models ?? [],
  );
  const [search, setSearch] = useState('');
  // The kinds people chose for models the provider lists before they are checked; a checked model keeps its own.
  const [kindOf, setKindOf] = useState<Readonly<Record<string, ModelKind>>>({});
  const [tests, setTests] = useState<Readonly<Record<string, ModelTest>>>({});
  const [added, setAdded] = useState('');
  const [addAgents, setAddAgents] = useState(true);
  const id = (part: string) => `ag-service-${part}`;
  const canAddAgents = useSetting('agents.agents', 'manage');
  const canReadAgents = useSetting('agents.agents', 'read') || canAddAgents;
  const agentList = useQuery({
    queryKey: agentsKeys.agents,
    queryFn: () => api.agents(),
    enabled: canReadAgents && service !== null,
  });
  const reportAgents = useServiceAgentsReport();

  // What is typed over the saved service: an empty key tries the saved one, or none when adding.
  const connection = (): ModelConnectionRequest => ({
    ...(service ? { service: service.name } : {}),
    ...(provider ? { provider: provider.name } : {}),
    baseUrl: baseUrlOf(url, provider),
    ...(key.trim() ? { apiKey: key.trim() } : service ? {} : { apiKey: null }),
  });
  const listed = useQuery({
    queryKey:
      connectionRevision === 0
        ? agentsKeys.providerModels(service?.name ?? '')
        : [
            ...agentsKeys.providerModels(service?.name ?? ''),
            'draft',
            session,
            connectionRevision,
          ],
    queryFn: async () => {
      const answer = await api.providerModels(connection());
      if (!answer.ok) throw new ModelAnswerError(answer);
      return answer.items;
    },
    enabled:
      canManage &&
      service !== null &&
      connectionRevision === 0 &&
      (service.apiKeySet || !provider?.keyRequired),
    retry: false,
    staleTime: 5 * 60_000,
    // A draft connection's list, and a new service's, are not kept once the editor closes.
    gcTime: service && connectionRevision === 0 ? undefined : 0,
  });
  // One model, checked as the kind it is given: a mismatch says which kind it answers as instead.
  const testModel = async (id: string, kind: ModelKind) => {
    const asked = revisionRef.current;
    setTests((current) => ({ ...current, [id]: { state: 'running' } }));
    const dimensions = offered.get(id)?.dimensions ?? null;
    let check: ModelCheck;
    try {
      check = await api.checkConnection({
        ...connection(),
        model: id,
        kind,
        dimensions: kind === 'embedding' ? dimensions : null,
      });
    } catch (error) {
      check = { ok: false, message: failureReason(t, error) };
    }
    // The connection changed while it ran: its answer is about another one.
    if (revisionRef.current !== asked) return;
    setTests((current) => ({
      ...current,
      [id]: { state: 'done', kind, check },
    }));
  };
  // Asked with the connection's revision: an answer about a connection since changed is not shown.
  const test = useMutation({
    mutationFn: ({
      model,
    }: {
      readonly model: ModelOption;
      readonly revision: number;
    }) =>
      api.checkConnection({
        ...connection(),
        model: model.value,
        kind: model.kind,
        dimensions: model.dimensions,
      }),
  });
  const testCurrent = test.variables?.revision === connectionRevision;
  const testing = test.isPending && testCurrent;
  const save = useMutation({
    mutationKey: SAVE_KEY,
    // `addChatAgents`: the server adds a Chat Agent for each chat model the save makes the service offer.
    mutationFn: ({
      chosen,
      addChatAgents,
    }: {
      readonly chosen: ModelProviderOption;
      readonly addChatAgents: boolean;
    }) => {
      const fields = {
        title: title.trim(),
        baseUrl: baseUrlOf(url, chosen),
        models: models.map(({ value, label, kind, dimensions }) => ({
          value,
          label,
          kind,
          dimensions,
        })),
        enabled,
        ...(key.trim() ? { apiKey: key.trim() } : {}),
        ...(addChatAgents ? { addChatAgents } : {}),
      };
      return service
        ? api.updateService(service.name, fields)
        : api.createService({ ...fields, provider: chosen.name });
    },
    onSuccess: async (saved) => {
      markSaved();
      // Its models are the catalog's: the default chat model and the agents' state follow from them.
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      // The service is saved whatever happened to its agents; the toast says which were added.
      if (saved.chatAgents?.status === 'done') {
        reportAgents(saved, saved.chatAgents);
        onDone();
        return;
      }
      notify.success(
        t(service ? 'services.service.saved' : 'services.add.created', {
          title: saved.title,
        }),
      );
      onDone();
    },
  });

  /** Forgets what was fetched and tested over the connection as it was. */
  const connectionChanged = () => {
    revisionRef.current += 1;
    setConnectionRevision(revisionRef.current);
    setKindOf({});
    setTests({});
    test.reset();
  };
  const choose = (name: string | null) => {
    const next = providers.find((option) => option.name === name);
    if (!next || next.name === providerName) return;
    if (
      !title.trim() ||
      (provider && title === newServiceTitle(provider, services))
    )
      setTitle(newServiceTitle(next, services));
    if (!url.trim() || url === provider?.defaultBaseUrl)
      setUrl(next.defaultBaseUrl ?? '');
    setProviderName(next.name);
    connectionChanged();
  };
  const addModel = () => {
    const value = added.trim();
    if (!value) return;
    setModels(toggleModel(models, value, true, provider));
    setAdded('');
  };

  const urlMalformed = !validBaseUrl(url);
  const urlRequired = provider !== null && !provider.defaultBaseUrl;
  const urlMissing = urlRequired && !url.trim();
  const urlInvalid = urlMalformed || urlMissing;
  const dimensionsInvalid = (id: string): boolean =>
    dimensionsText[id] !== undefined && !validDimensions(dimensionsText[id]);
  const anyDimensionsInvalid = models.some(
    (model) => model.kind === 'embedding' && dimensionsInvalid(model.value),
  );
  const canSave =
    canManage &&
    provider !== null &&
    Boolean(title.trim()) &&
    !urlInvalid &&
    !anyDimensionsInvalid;
  const initialModels = JSON.stringify(service?.models ?? []);
  const dirty =
    canManage &&
    (title !== (service?.title ?? '') ||
      url !== (service?.baseUrl ?? '') ||
      key !== '' ||
      enabled !== (service?.enabled ?? true) ||
      (service === null && providerName !== null) ||
      JSON.stringify(models) !== initialModels ||
      anyDimensionsInvalid);
  const markSaved = useUnsavedChanges(dirty);
  const connectionModel = testModelOf(models);
  const kinds = provider?.kinds ?? ['chat'];
  const kindItems = kinds.map((kind) => ({
    value: kind,
    label: t(`services.models.kinds.${kind}`),
  }));
  const offered = new Map(models.map((model) => [model.value, model]));
  // Which models already have a Chat Agent of this service; a service being added has none.
  const modelAgents = modelAgentsOf(agentList.data ?? [], service?.name ?? '');
  // The chat models checked in this save that a Chat Agent may be added for: only while the service is saved on, for
  // who manages agents. Until the existing agents are known, or when they cannot be read, every newly checked chat
  // model is listed and saving still asks: the server skips one that has an agent.
  const agentsKnown = service === null || agentList.data !== undefined;
  const toAdd =
    canManage && canAddAgents && enabled
      ? chatModelsToAdd(models, service?.models ?? [], modelAgents)
      : [];
  const agentsNote = agentsKnown
    ? null
    : agentList.isError
      ? t('services.agents.checkFailed')
      : t('services.agents.checking');
  const rows = modelRows(models, listed.data ?? []).map((row) =>
    row.on ? row : { ...row, kind: kindOf[row.id] ?? row.kind },
  );
  /** Forgets a vector size typed for `id`: the model's own value shows and is saved again. */
  const dropDimensionsText = (id: string) =>
    setDimensionsText(({ [id]: _dropped, ...rest }) => rest);
  const changeKind = (id: string, kind: ModelKind) => {
    if (offered.has(id)) setModels(setModelKind(models, id, kind));
    else setKindOf((current) => ({ ...current, [id]: kind }));
    // Only an embedding model keeps a vector size; what was typed goes with it.
    dropDimensionsText(id);
    setTests(({ [id]: _dropped, ...rest }) => rest);
  };
  const query = search.trim().toLowerCase();
  const shown = query
    ? rows.filter((row) => row.id.toLowerCase().includes(query))
    : rows;
  const providerItems = providers.map((option) => ({
    value: option.name,
    label: option.title,
  }));

  return (
    <form
      className='flex min-h-0 flex-1 flex-col gap-4'
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave && provider && !save.isPending)
          save.mutate({
            chosen: provider,
            addChatAgents: addAgents && toAdd.length > 0,
          });
      }}
    >
      {/* Above the fields and outside their scrolling, so it shows wherever the form is scrolled to. */}
      {save.isError ? (
        <Alert variant='destructive'>
          <AlertDescription>
            {errorText(t, save.error, t('common.requestFailed'))}
          </AlertDescription>
        </Alert>
      ) : null}
      <FieldGroup className='-mx-4 min-h-0 flex-1 gap-5 overflow-y-auto px-4'>
        {service ? null : (
          <Field>
            <FieldLabel htmlFor={id('provider')} required>
              {t('services.add.provider')}
            </FieldLabel>
            <Select
              items={providerItems}
              value={provider?.name ?? null}
              onValueChange={(value: string | null) => choose(value)}
              disabled={save.isPending}
            >
              <SelectTrigger
                id={id('provider')}
                aria-required='true'
                className='w-full'
              >
                <SelectValue placeholder={t('services.add.provider')} />
              </SelectTrigger>
              <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                {providerItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor={id('title')} required>
            {t('services.service.name')}
          </FieldLabel>
          <Input
            id={id('title')}
            aria-required='true'
            value={title}
            disabled={!canManage}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>

        <Field data-invalid={urlInvalid || undefined}>
          <FieldLabel htmlFor={id('url')} required={urlRequired}>
            {t('services.connection.baseUrl')}
          </FieldLabel>
          <Input
            id={id('url')}
            className='font-mono'
            value={url}
            disabled={!canManage}
            aria-required={urlRequired || undefined}
            aria-invalid={urlInvalid || undefined}
            aria-describedby={id('url-hint')}
            placeholder={provider?.defaultBaseUrl ?? 'https://'}
            onChange={(event) => {
              setUrl(event.target.value);
              connectionChanged();
            }}
          />
          {urlInvalid ? (
            <FieldError id={id('url-hint')}>
              {urlMalformed
                ? t('services.connection.baseUrlInvalid')
                : t('services.connection.baseUrlMissing')}
            </FieldError>
          ) : (
            <FieldDescription id={id('url-hint')}>
              {provider?.defaultBaseUrl
                ? t('services.connection.baseUrlHint', {
                    url: provider.defaultBaseUrl,
                  })
                : t('services.connection.baseUrlRequired')}
            </FieldDescription>
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor={id('key')}>
            {t('services.connection.apiKey')}
          </FieldLabel>
          <SecretInput
            id={id('key')}
            isSet={service?.apiKeySet ?? false}
            placeholder={t('services.connection.keyPlaceholder')}
            value={key}
            disabled={!canManage}
            onChange={(event) => {
              setKey(event.target.value);
              connectionChanged();
            }}
          />
        </Field>

        {isOpenCodeUrl(url.trim()) ? (
          <p role='note' className='text-sm text-muted-foreground'>
            {t('services.connection.openCodeHint')}
          </p>
        ) : null}

        {canManage ? (
          <div className='flex flex-wrap items-center gap-3'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={!connectionModel || !provider || urlInvalid || testing}
              onClick={() => {
                if (connectionModel)
                  test.mutate({
                    model: connectionModel,
                    revision: revisionRef.current,
                  });
              }}
            >
              {testing ? <Spinner data-icon='inline-start' /> : null}
              {testing
                ? t('services.connection.testing')
                : t('services.connection.test')}
            </Button>
            <p role='status' className='text-sm'>
              {!connectionModel ? (
                <span className='text-muted-foreground'>
                  {t('services.connection.testNeedsModel')}
                </span>
              ) : !testCurrent ? null : test.isError ||
                (test.data && !test.data.ok) ? (
                <span className='text-destructive'>
                  {t('services.connection.testFailed', {
                    model: test.variables?.model.value,
                    message: test.data
                      ? modelFailureText(t, test.data)
                      : failureReason(t, test.error),
                  })}
                </span>
              ) : test.data ? (
                <span className='text-foreground'>
                  {t('services.connection.testOk', {
                    model: test.variables?.model.value,
                  })}
                </span>
              ) : null}
            </p>
          </div>
        ) : null}

        <section className='flex flex-col gap-3' aria-labelledby={id('models')}>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='min-w-0'>
              <h3 id={id('models')} className='text-sm font-medium'>
                {t('services.models.title')}
              </h3>
              <p className='text-sm text-muted-foreground'>
                {t('services.models.description')}
              </p>
            </div>
            {canManage ? (
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={!provider || urlInvalid || listed.isFetching}
                onClick={() => void listed.refetch()}
              >
                <RefreshCwIcon data-icon='inline-start' />
                {t('services.models.fetch')}
              </Button>
            ) : null}
          </div>
          {listed.isFetching ? (
            <p
              role='status'
              className='flex items-center gap-2 text-sm text-muted-foreground'
            >
              <Spinner />
              {t('services.models.fetching')}
            </p>
          ) : listed.isError ? (
            <p role='alert' className='text-sm text-destructive'>
              {t('services.models.fetchFailed', {
                message: failureReason(t, listed.error),
              })}
            </p>
          ) : null}
          {rows.length > SEARCH_FROM ? (
            <Input
              type='search'
              aria-label={t('services.models.search')}
              placeholder={t('services.models.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          ) : null}
          {rows.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              {t('services.models.empty')}
            </p>
          ) : shown.length === 0 ? (
            <p className='text-sm text-muted-foreground'>
              {t('services.models.noMatch')}
            </p>
          ) : (
            <ul
              className='flex max-h-72 flex-col overflow-y-auto rounded-lg border p-1'
              aria-label={t('services.models.title')}
            >
              {shown.map((row) => {
                const model = offered.get(row.id);
                const tested = tests[row.id];
                return (
                  <li
                    key={row.id}
                    aria-label={row.id}
                    className='flex min-w-0 flex-col rounded-md pr-1 hover:bg-muted/50'
                  >
                    <div className='flex min-w-0 items-center gap-2'>
                      <label className='flex min-w-0 flex-1 items-center gap-2.5 px-2 py-1.5'>
                        <Checkbox
                          checked={row.on}
                          aria-label={row.id}
                          disabled={!canManage}
                          onCheckedChange={(on: boolean) => {
                            dropDimensionsText(row.id);
                            setModels(
                              toggleModel(
                                models,
                                row.id,
                                on,
                                provider,
                                row.kind,
                              ),
                            );
                          }}
                        />
                        <span className='truncate font-mono text-sm'>
                          {row.id}
                        </span>
                        {modelAgents.has(row.id) ? (
                          <span className='ml-auto shrink-0 text-xs text-muted-foreground'>
                            {t(
                              modelAgents.get(row.id) === 'off'
                                ? 'services.agents.hasOff'
                                : 'services.agents.has',
                            )}
                          </span>
                        ) : null}
                      </label>
                      {model && model.kind === 'embedding' ? (
                        <Input
                          type='number'
                          min={1}
                          max={8192}
                          inputMode='numeric'
                          className='h-7 w-24 shrink-0'
                          aria-label={t('services.models.dimensions', {
                            model: row.id,
                          })}
                          aria-invalid={dimensionsInvalid(row.id) || undefined}
                          aria-describedby={
                            dimensionsInvalid(row.id)
                              ? id(`dimensions-${row.id}`)
                              : undefined
                          }
                          placeholder={t(
                            'services.models.dimensionsPlaceholder',
                          )}
                          disabled={!canManage}
                          value={
                            dimensionsText[row.id] ?? model.dimensions ?? ''
                          }
                          onChange={(event) => {
                            const text = event.target.value;
                            setDimensionsText((current) => ({
                              ...current,
                              [row.id]: text,
                            }));
                            if (validDimensions(text))
                              setModels(
                                setModelDimensions(models, row.id, text),
                              );
                          }}
                        />
                      ) : null}
                      {kinds.length > 1 && canManage ? (
                        <Select
                          items={kindItems}
                          value={row.kind}
                          onValueChange={(value: string | null) => {
                            if (value) changeKind(row.id, value as ModelKind);
                          }}
                        >
                          <SelectTrigger
                            size='sm'
                            className='w-28 shrink-0'
                            aria-label={t('services.models.kind', {
                              model: row.id,
                            })}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width) [&_[data-slot=select-item]>:first-child]:whitespace-normal'>
                            {kindItems.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant={row.on ? 'secondary' : 'outline'}
                          className='shrink-0'
                          data-testid='ag-model-kind'
                        >
                          {t(`services.models.kinds.${row.kind}`)}
                        </Badge>
                      )}
                      {canManage ? (
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon-sm'
                          className='shrink-0'
                          aria-label={t('services.models.test', {
                            model: row.id,
                          })}
                          title={t('services.models.test', { model: row.id })}
                          disabled={
                            !provider ||
                            urlInvalid ||
                            tested?.state === 'running' ||
                            // A vector size being corrected would be tested as the one saved before.
                            (model?.kind === 'embedding' &&
                              dimensionsInvalid(row.id))
                          }
                          onClick={() => void testModel(row.id, row.kind)}
                        >
                          {tested?.state === 'running' ? (
                            <Spinner />
                          ) : (
                            <FlaskConicalIcon />
                          )}
                        </Button>
                      ) : null}
                    </div>
                    {model?.kind === 'embedding' &&
                    dimensionsInvalid(row.id) ? (
                      <p
                        id={id(`dimensions-${row.id}`)}
                        role='alert'
                        className='px-2 pb-1.5 text-xs text-destructive'
                      >
                        {t('services.models.dimensionsInvalid')}
                      </p>
                    ) : null}
                    {tested?.state === 'done' ? (
                      <ModelTestResult
                        kind={tested.kind}
                        check={tested.check}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          {canManage ? (
            <div className='flex gap-2'>
              <Input
                className='font-mono'
                aria-label={t('services.models.addPlaceholder')}
                placeholder={t('services.models.addPlaceholder')}
                value={added}
                onChange={(event) => setAdded(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  addModel();
                }}
              />
              <Button
                type='button'
                variant='outline'
                disabled={!added.trim()}
                onClick={addModel}
              >
                <PlusIcon data-icon='inline-start' />
                {t('services.models.add')}
              </Button>
            </div>
          ) : null}
        </section>

        {toAdd.length > 0 ? (
          <Field
            orientation='horizontal'
            className='rounded-lg border border-primary/30 bg-primary/5 p-3'
          >
            <Checkbox
              id={id('add-agents')}
              checked={addAgents}
              onCheckedChange={(on: boolean) => setAddAgents(on)}
            />
            <FieldContent>
              <FieldLabel htmlFor={id('add-agents')}>
                {t('services.agents.option', { count: toAdd.length })}
              </FieldLabel>
              <FieldDescription>
                <span className='font-mono text-xs break-all text-foreground/80'>
                  {toAdd.join(', ')}
                </span>
                {' · '}
                {t('services.agents.optionHint')}
              </FieldDescription>
              {agentsNote ? (
                <FieldDescription role='status'>{agentsNote}</FieldDescription>
              ) : null}
            </FieldContent>
          </Field>
        ) : null}

        <Field orientation='horizontal'>
          <FieldContent>
            <FieldLabel htmlFor={id('enabled')}>
              {t('services.service.enabled')}
            </FieldLabel>
            <FieldDescription>
              {t('services.service.enabledHint')}
            </FieldDescription>
          </FieldContent>
          <Switch
            id={id('enabled')}
            checked={enabled}
            disabled={!canManage}
            onCheckedChange={setEnabled}
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <DialogClose
          disabled={save.isPending}
          render={<Button type='button' variant='outline' />}
        >
          {t(canManage ? 'actions.cancel' : 'actions.close')}
        </DialogClose>
        {canManage ? (
          <Button type='submit' disabled={!canSave || save.isPending}>
            {save.isPending ? <Spinner data-icon='inline-start' /> : null}
            {t('actions.save')}
          </Button>
        ) : null}
      </DialogFooter>
    </form>
  );
}

/** What a model's own test found: that it answered as its kind, that it looks like another kind, or why it failed. */
function ModelTestResult({
  kind,
  check,
}: {
  readonly kind: ModelKind;
  readonly check: ModelCheck;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const noun = (of: ModelKind) => t(`services.models.kindNouns.${of}`);
  return (
    <p
      role='status'
      className={
        check.ok
          ? 'px-2 pb-1.5 text-xs text-muted-foreground'
          : 'px-2 pb-1.5 text-xs break-words text-destructive'
      }
    >
      {check.ok
        ? t('services.models.testOk', { kind: noun(kind) })
        : check.looksLike
          ? t('services.models.looksLike', {
              notKind: t(`services.models.notKind.${kind}`),
              kind: noun(check.looksLike),
            })
          : t('services.models.testFailed', {
              message: modelFailureText(t, check),
            })}
    </p>
  );
}
