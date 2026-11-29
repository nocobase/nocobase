/**
 * `ServiceSheet`: one model service in a side sheet, saved at once. From the top: the service and its on/off switch;
 * "Connection" (provider, name, the write-only key with "Replace", the optional base URL, "Test connection" and its
 * result, or the last check's failure); "Models" (filtered by kind, each with its kind, whether it answered, a test and
 * removal, and "Add model" to pick from the provider's list or type an id); "Usage" (the agents that use it and the last
 * 30 days' cost); and the footer (delete, cancel, save). Who only reads services sees the same sheet, unchangeable.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  LockIcon,
  RefreshCwIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import {
  isOpenCodeUrl,
  type ModelCheck,
  type ModelConnectionRequest,
  type ModelKind,
  type ModelOption,
  type ModelServiceView,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import { SecretInput } from '../../components/secret-input.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldDescription,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Separator } from '../../components/ui/separator.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { Spinner } from '../../components/ui/spinner.js';
import { Switch } from '../../components/ui/switch.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useFormatters } from '../../lib/format.js';
import { useLocale } from '@nocobase/i18n/client';
import {
  baseUrlOf,
  hostOf,
  providerIn,
  setModelDimensions,
  setModelKind,
  validBaseUrl,
} from '../../online/model.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import type { ServiceUsage } from '../../online/use-service-usage.js';
import { formatCost } from '../usage/model.js';
import { AddModelPopover } from './add-model-popover.js';
import { DeleteServiceDialog } from './delete-service-dialog.js';
import { ProviderAvatar } from './provider-avatar.js';

/** How long a call took, in whole milliseconds. */
async function timed<T>(
  call: () => Promise<T>,
): Promise<{ readonly value: T; readonly ms: number }> {
  const started = performance.now();
  const value = await call();
  return { value, ms: Math.round(performance.now() - started) };
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** A model's own test: running, or what it answered when checked as `kind`. */
type ModelTest =
  | { readonly state: 'running' }
  | {
      readonly state: 'done';
      readonly kind: ModelKind;
      readonly check: ModelCheck;
    };

/** The connection test: how many models the provider listed and how fast, or what it said instead. */
type ConnectionTest =
  | { readonly ok: true; readonly count: number; readonly ms: number }
  | { readonly ok: false; readonly message: string };

export function ServiceSheet({
  open,
  service,
  replaceKey,
  usage,
  canManage,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly service: ModelServiceView | null;
  /** Open with the key ready to be replaced, from the failure alert. */
  readonly replaceKey: boolean;
  readonly usage: ServiceUsage;
  readonly canManage: boolean;
  readonly onOpenChange: (open: boolean) => void;
}): ReactElement {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[600px]'>
        {service ? (
          <ServiceForm
            key={`${String(open)}:${service.name}`}
            service={service}
            replaceKey={replaceKey}
            usage={usage}
            canManage={canManage}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ServiceForm({
  service,
  replaceKey,
  usage,
  canManage,
  onDone,
}: {
  readonly service: ModelServiceView;
  readonly replaceKey: boolean;
  readonly usage: ServiceUsage;
  readonly canManage: boolean;
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const notify = useNotify();
  const format = useFormatters();
  const queryClient = useQueryClient();
  const providers = useModelProviders();
  const provider = providerIn(providers, service.provider);
  const [title, setTitle] = useState(service.title);
  const [url, setUrl] = useState(service.baseUrl ?? '');
  const [replacing, setReplacing] = useState(replaceKey);
  const [key, setKey] = useState('');
  const [enabled, setEnabled] = useState(service.enabled);
  const [models, setModels] = useState<readonly ModelOption[]>(service.models);
  const [kind, setKind] = useState<ModelKind | 'all'>('all');
  const [tests, setTests] = useState<Readonly<Record<string, ModelTest>>>({});
  const [connectionTest, setConnectionTest] = useState<ConnectionTest | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
  });
  const id = (part: string) => `ag-service-${part}`;

  // What is typed over the saved service: an empty key tries the saved one.
  const connection = (): ModelConnectionRequest => ({
    service: service.name,
    provider: service.provider,
    baseUrl: baseUrlOf(url, provider),
    ...(key.trim() ? { apiKey: key.trim() } : {}),
  });
  const listed = useQuery({
    queryKey: agentsKeys.providerModels(service.name),
    queryFn: async () => {
      const answer = await api.providerModels(connection());
      if (!answer.ok) throw new Error(answer.message);
      return answer.items;
    },
    enabled:
      canManage && (service.apiKeySet || provider?.keyRequired === false),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const test = useMutation({
    mutationFn: async (): Promise<ConnectionTest> => {
      const { value: answer, ms } = await timed(() =>
        api.providerModels(connection()),
      );
      return answer.ok
        ? { ok: true, count: answer.items.length, ms }
        : { ok: false, message: answer.message };
    },
    onSuccess: async (result) => {
      setConnectionTest(result);
      // A test of the saved connection is the service's last check.
      await queryClient.invalidateQueries({ queryKey: agentsKeys.services });
    },
    onError: (error) =>
      setConnectionTest({ ok: false, message: messageOf(error) }),
  });
  // One model, checked as the kind it is given: a mismatch says which kind it answers as instead.
  const testModel = async (model: ModelOption) => {
    setTests((current) => ({
      ...current,
      [model.value]: { state: 'running' },
    }));
    let check: ModelCheck;
    try {
      check = await api.checkConnection({
        ...connection(),
        model: model.value,
        kind: model.kind,
        dimensions: model.kind === 'embedding' ? model.dimensions : null,
      });
    } catch (error) {
      check = { ok: false, message: messageOf(error) };
    }
    setTests((current) => ({
      ...current,
      [model.value]: { state: 'done', kind: model.kind, check },
    }));
  };
  const save = useMutation({
    mutationFn: () =>
      api.updateService(service.name, {
        title: title.trim(),
        baseUrl: baseUrlOf(url, provider),
        models: models.map(({ value, label, kind: of, dimensions }) => ({
          value,
          label,
          kind: of,
          dimensions,
        })),
        enabled,
        ...(key.trim() ? { apiKey: key.trim() } : {}),
      }),
    onSuccess: async (saved) => {
      // Its models are the catalog's: the default chat model and the agents' state follow from them.
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(t('services.service.saved', { title: saved.title }));
      onDone();
    },
    onError: (error) => notify.error(error),
  });

  const urlInvalid =
    !validBaseUrl(url) || (!provider?.defaultBaseUrl && !url.trim());
  const canSave = canManage && Boolean(title.trim()) && !urlInvalid;
  const kinds = provider?.kinds ?? ['chat'];
  const shown =
    kind === 'all' ? models : models.filter((model) => model.kind === kind);
  const defaultChat = defaults.data?.effectiveChat;
  const agents = usage.agentsOf(service.name);
  const cost = usage.costOf(service);
  const host = hostOf(service, providers);
  const lastFailure =
    connectionTest === null && service.lastCheckError
      ? t('services.connection.lastFailed', {
          message: service.lastCheckError,
          time: format.relative(service.lastCheckedAt),
        })
      : null;
  const failure =
    connectionTest && !connectionTest.ok ? connectionTest.message : lastFailure;
  const kindItems = kinds.map((value) => ({
    value,
    label: t(`services.models.kinds.${value}`),
  }));

  return (
    <form
      className='flex min-h-0 flex-1 flex-col'
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave && !save.isPending) save.mutate();
      }}
    >
      <SheetHeader className='flex-row items-center gap-3 border-b px-5 py-4 pr-12'>
        <ProviderAvatar
          provider={provider?.title ?? service.provider}
          size='lg'
        />
        <div className='min-w-0 flex-1'>
          <SheetTitle className='truncate text-lg'>{service.title}</SheetTitle>
          <SheetDescription className='truncate font-mono text-xs'>
            {host ?? provider?.title ?? service.provider}
          </SheetDescription>
        </div>
        <label className='flex shrink-0 items-center gap-2 text-sm'>
          <Switch
            checked={enabled}
            disabled={!canManage}
            onCheckedChange={setEnabled}
          />
          {t('services.service.enable')}
        </label>
      </SheetHeader>

      <div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-5'>
        <section
          className='flex flex-col gap-4'
          aria-labelledby={id('connection')}
        >
          <h3 id={id('connection')} className='text-sm font-semibold'>
            {t('services.connection.section')}
          </h3>
          <div className='grid gap-4 sm:grid-cols-2'>
            <Field>
              <FieldLabel htmlFor={id('provider')}>
                {t('services.connection.provider')}
              </FieldLabel>
              <div
                id={id('provider')}
                className='flex h-8 items-center gap-2 rounded-lg border bg-muted/40 px-2.5 text-sm'
              >
                <ProviderAvatar
                  provider={provider?.title ?? service.provider}
                  size='sm'
                  className='size-5 text-[0.625rem]'
                />
                {provider?.title ?? service.provider}
              </div>
            </Field>
            <Field>
              <FieldLabel htmlFor={id('title')}>
                {t('services.service.name')}
              </FieldLabel>
              <Input
                id={id('title')}
                value={title}
                disabled={!canManage}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor={id('key')}>
              {t('services.connection.apiKey')}
            </FieldLabel>
            {replacing || !service.apiKeySet ? (
              <SecretInput
                id={id('key')}
                isSet={service.apiKeySet}
                autoFocus={replaceKey}
                placeholder={t('services.connection.keyPlaceholder')}
                value={key}
                disabled={!canManage}
                aria-invalid={Boolean(failure) || undefined}
                onChange={(event) => setKey(event.target.value)}
              />
            ) : (
              <div className='flex gap-2'>
                <div
                  id={id('key')}
                  className={
                    failure
                      ? 'flex h-8 flex-1 items-center justify-between rounded-lg border border-destructive px-2.5 font-mono text-xs text-muted-foreground'
                      : 'flex h-8 flex-1 items-center justify-between rounded-lg border bg-muted/40 px-2.5 font-mono text-xs text-muted-foreground'
                  }
                >
                  {t('services.connection.keySaved')}
                  <LockIcon className='size-3.5' />
                </div>
                {canManage ? (
                  <Button
                    type='button'
                    variant='outline'
                    onClick={() => setReplacing(true)}
                  >
                    {t('services.connection.replace')}
                  </Button>
                ) : null}
              </div>
            )}
            <FieldDescription>
              {t('services.connection.keyHint')}
            </FieldDescription>
          </Field>

          <Field data-invalid={!validBaseUrl(url) || undefined}>
            <FieldLabel htmlFor={id('url')}>
              {t('services.connection.baseUrl')}
              {provider?.defaultBaseUrl ? (
                <span className='font-normal text-muted-foreground'>
                  {t('services.connection.optional')}
                </span>
              ) : null}
            </FieldLabel>
            <Input
              id={id('url')}
              className='font-mono'
              value={url}
              disabled={!canManage}
              aria-invalid={!validBaseUrl(url) || undefined}
              placeholder={provider?.defaultBaseUrl ?? 'https://'}
              onChange={(event) => setUrl(event.target.value)}
            />
            <FieldDescription>
              {!validBaseUrl(url)
                ? t('services.connection.baseUrlInvalid')
                : provider?.defaultBaseUrl
                  ? t('services.connection.baseUrlHint')
                  : t('services.connection.baseUrlRequired')}
            </FieldDescription>
          </Field>

          {isOpenCodeUrl(url.trim()) ? (
            <p role='note' className='text-sm text-muted-foreground'>
              {t('services.connection.openCodeHint')}
            </p>
          ) : null}

          {failure ? (
            <div
              role='alert'
              className='flex gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive'
            >
              <AlertCircleIcon className='mt-0.5 size-4 shrink-0' />
              <div className='min-w-0 space-y-2'>
                <p className='font-medium'>
                  {t('services.connection.testFailed')}
                </p>
                <p className='break-words'>{failure}</p>
                {canManage ? (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='border-destructive/40 text-destructive'
                    disabled={test.isPending}
                    onClick={() => test.mutate()}
                  >
                    {test.isPending ? (
                      <Spinner data-icon='inline-start' />
                    ) : (
                      <RefreshCwIcon data-icon='inline-start' />
                    )}
                    {t('services.connection.retest')}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : canManage ? (
            <div className='flex flex-wrap items-center gap-3'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                disabled={test.isPending || urlInvalid}
                onClick={() => test.mutate()}
              >
                {test.isPending ? (
                  <Spinner data-icon='inline-start' />
                ) : (
                  <RefreshCwIcon data-icon='inline-start' />
                )}
                {test.isPending
                  ? t('services.connection.testing')
                  : t('services.connection.test')}
              </Button>
              {connectionTest?.ok ? (
                <p
                  role='status'
                  className='flex items-center gap-1.5 text-sm text-[var(--status-success,var(--foreground))]'
                >
                  <CheckCircle2Icon className='size-4' />
                  {t('services.connection.testOk', {
                    count: connectionTest.count,
                    ms: connectionTest.ms,
                  })}
                </p>
              ) : null}
            </div>
          ) : null}
          {canManage ? (
            <p className='text-sm text-muted-foreground'>
              {t('services.connection.testHint')}
            </p>
          ) : null}
        </section>

        <Separator />

        <section className='flex flex-col gap-3' aria-labelledby={id('models')}>
          <div>
            <h3 id={id('models')} className='text-sm font-semibold'>
              {t('services.models.section')}
            </h3>
            <p className='text-sm text-muted-foreground'>
              {t('services.models.description')}
            </p>
          </div>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <Tabs
              value={kind}
              onValueChange={(value: ModelKind | 'all') => setKind(value)}
            >
              <TabsList>
                {(['all', ...kinds] as const).map((value) => (
                  <TabsTrigger key={value} value={value}>
                    {value === 'all'
                      ? t('services.models.all')
                      : t(`services.models.kinds.${value}`)}
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      {value === 'all'
                        ? models.length
                        : models.filter((model) => model.kind === value).length}
                    </span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {canManage ? (
              <AddModelPopover
                models={models}
                provider={provider}
                listed={listed.data ?? []}
                fetching={listed.isFetching}
                fetchError={listed.isError ? messageOf(listed.error) : null}
                onAdd={setModels}
              />
            ) : null}
          </div>
          {shown.length === 0 ? (
            <p className='rounded-lg border border-dashed p-4 text-sm text-muted-foreground'>
              {t('services.models.empty')}
            </p>
          ) : (
            <ul
              aria-label={t('services.models.section')}
              className='divide-y rounded-lg border'
            >
              {shown.map((model) => {
                const tested = tests[model.value];
                const isDefault =
                  defaultChat?.modelService === service.name &&
                  defaultChat.model === model.value;
                return (
                  <li
                    key={model.value}
                    aria-label={model.value}
                    className='flex flex-col gap-1 px-3 py-2.5'
                  >
                    {/* On a phone the id takes its own line and the controls wrap beneath it. */}
                    <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
                      <span className='min-w-0 flex-1 truncate font-mono text-sm max-sm:basis-full'>
                        {model.value}
                      </span>
                      {isDefault ? (
                        <AgTag tone='blue'>
                          {t('services.models.default')}
                        </AgTag>
                      ) : null}
                      {model.kind === 'embedding' ? (
                        <Input
                          type='number'
                          min={1}
                          max={8192}
                          inputMode='numeric'
                          className='h-7 w-20 shrink-0'
                          aria-label={t('services.models.dimensions', {
                            model: model.value,
                          })}
                          placeholder={t(
                            'services.models.dimensionsPlaceholder',
                          )}
                          disabled={!canManage}
                          value={model.dimensions ?? ''}
                          onChange={(event) =>
                            setModels(
                              setModelDimensions(
                                models,
                                model.value,
                                event.target.value,
                              ),
                            )
                          }
                        />
                      ) : null}
                      {kinds.length > 1 && canManage ? (
                        <Select
                          items={kindItems}
                          value={model.kind}
                          onValueChange={(value: string | null) => {
                            if (!value) return;
                            setModels(
                              setModelKind(
                                models,
                                model.value,
                                value as ModelKind,
                              ),
                            );
                            setTests(
                              ({ [model.value]: _dropped, ...rest }) => rest,
                            );
                          }}
                        >
                          <SelectTrigger
                            size='sm'
                            className='h-6 shrink-0 rounded-full px-2 text-xs'
                            aria-label={t('services.models.kind', {
                              model: model.value,
                            })}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className='w-auto min-w-(--anchor-width)'>
                            {kindItems.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <AgTag tone='grey'>
                          {t(`services.models.kinds.${model.kind}`)}
                        </AgTag>
                      )}
                      <ModelState test={tested} />
                      {canManage ? (
                        <>
                          <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            aria-label={t('services.models.testLabel', {
                              model: model.value,
                            })}
                            disabled={tested?.state === 'running'}
                            onClick={() => void testModel(model)}
                          >
                            {t('services.models.test')}
                          </Button>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            aria-label={t('services.models.remove', {
                              model: model.value,
                            })}
                            onClick={() =>
                              setModels(
                                models.filter(
                                  (item) => item.value !== model.value,
                                ),
                              )
                            }
                          >
                            <XIcon />
                          </Button>
                        </>
                      ) : null}
                    </div>
                    {tested?.state === 'done' && !tested.check.ok ? (
                      <ModelTestFailure
                        kind={tested.kind}
                        check={tested.check}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Separator />

        <section className='flex flex-col gap-1' aria-labelledby={id('usage')}>
          <h3 id={id('usage')} className='text-sm font-semibold'>
            {t('services.usage.section')}
          </h3>
          <p className='text-sm'>
            {agents.length > 0
              ? `${t('services.usage.agents', { count: agents.length })} ${agents
                  .map((agent) => agent.name)
                  .join('、')}`
              : t('services.usage.none')}
            {cost
              ? ` · ${t('services.usage.cost', {
                  cost: formatCost(cost, locale),
                })}`
              : null}
          </p>
        </section>
      </div>

      <SheetFooter className='flex-row items-center justify-between border-t px-5 py-3'>
        {canManage ? (
          <Button
            type='button'
            variant='ghost'
            className='text-destructive hover:text-destructive'
            onClick={() => setDeleting(true)}
          >
            <Trash2Icon data-icon='inline-start' />
            {t('services.service.delete')}
          </Button>
        ) : (
          <span />
        )}
        <div className='flex gap-2'>
          <Button type='button' variant='outline' onClick={onDone}>
            {t(canManage ? 'actions.cancel' : 'actions.close')}
          </Button>
          {canManage ? (
            <Button type='submit' disabled={!canSave || save.isPending}>
              {save.isPending ? <Spinner data-icon='inline-start' /> : null}
              {t('actions.save')}
            </Button>
          ) : null}
        </div>
      </SheetFooter>
      <DeleteServiceDialog
        open={deleting}
        service={service}
        agents={agents}
        onOpenChange={setDeleting}
        onDeleted={onDone}
      />
    </form>
  );
}

/** Whether a model answered its last test in this sheet: available, failed, running, or not tested. */
function ModelState({
  test,
}: {
  readonly test: ModelTest | undefined;
}): ReactElement {
  const { t } = useTranslation();
  if (test?.state === 'running') return <Spinner className='size-3.5' />;
  if (test?.state === 'done' && test.check.ok)
    return (
      <span className='flex shrink-0 items-center gap-1 text-xs text-[var(--status-success,var(--foreground))]'>
        <CheckCircle2Icon className='size-3.5' />
        {t('services.models.available')}
      </span>
    );
  if (test?.state === 'done')
    return (
      <span className='flex shrink-0 items-center gap-1 text-xs text-destructive'>
        <AlertCircleIcon className='size-3.5' />
        {t('services.status.failed')}
      </span>
    );
  return <AgTag tone='grey'>{t('services.models.untested')}</AgTag>;
}

/** Why a model's test failed: it looks like another kind, or what the provider said. */
function ModelTestFailure({
  kind,
  check,
}: {
  readonly kind: ModelKind;
  readonly check: ModelCheck;
}): ReactElement {
  const { t } = useTranslation();
  const noun = (of: ModelKind) => t(`services.models.kindNouns.${of}`);
  return (
    <p role='status' className='text-xs break-words text-destructive'>
      {check.looksLike
        ? t('services.models.looksLike', {
            notKind: t(`services.models.notKind.${kind}`),
            kind: noun(check.looksLike),
          })
        : t('services.models.testFailed', { message: check.message ?? '' })}
    </p>
  );
}
