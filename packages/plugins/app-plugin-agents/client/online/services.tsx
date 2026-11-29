/**
 * `ModelServicesPage`: the Models page, laid out like the Apps page: a page header with "Add service", then a table of
 * the model services the application calls models of (a knowledge base's embeddings, reranking and context), one row
 * per service with its name, base URL host, provider type with how many chat, embedding and rerank models it offers,
 * and status.
 * Several services of one provider are normal (two OpenAI-compatible endpoints, two keys of one provider). Clicking a
 * row, or Edit in its menu, opens its editor in a dialog (`service-editor.tsx`); "Add service" opens the same dialog
 * empty. The menu also turns a service on or off or deletes it. It reads and manages behind `agents.services`: who
 * only reads sees the same rows and forms, unchangeable.
 */
import { Switch } from '../components/ui/switch.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { PHONE_CARD_TABLE } from '../lib/table-cards.js';
import { useFormatters } from '../lib/format.js';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert.js';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BrainCircuitIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import type {
  ModelProviderOption,
  ModelServiceView,
} from '../../shared/models.js';
import { useModelProviders } from './use-model-providers.js';
import { agentsKeys } from '../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../components/ag-states.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog.js';
import { AgTag, type Tone } from '../components/ag-tag.js';
import { Button } from '../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useNotify } from '../hooks/use-notify.js';
import {
  hostOf,
  kindCounts,
  serviceStatus,
  sortServices,
  type ServiceStatus,
} from './model.js';
import { ServiceDialog } from './service-editor.js';

const STATUS_TONE: Readonly<Record<ServiceStatus, Tone>> = {
  on: 'success',
  off: 'neutral',
  noKey: 'danger',
  noModels: 'danger',
};

export function ModelServicesPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canManage = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const providers = useModelProviders();
  // Which model API agents call each service, for its "Used by" column; the agents list is read once.
  const apiAgents = useQuery({
    queryKey: ['agents', 'onlineAgents'],
    queryFn: () => api.onlineAgents(),
  });
  const defaults = useQuery({
    queryKey: [...agentsKeys.services, 'defaults'],
    queryFn: () => api.modelDefaults(),
  });
  const usedBy = (name: string): readonly string[] =>
    (apiAgents.data ?? [])
      .filter((agent) =>
        agent.modelService
          ? agent.modelService === name
          : defaults.data?.effectiveChat?.modelService === name,
      )
      .map((agent) => agent.name);
  const [params] = useSearchParams();
  // The dialog's service (null adds one), kept while it closes so its content does not change as it fades out.
  const [editor, setEditor] = useState<{
    readonly open: boolean;
    readonly name: string | null;
  }>(() => {
    // `?edit=<service>` (an agent's "Replace key") opens that service; `?new=1` the add dialog.
    const edit = params.get('edit');
    return edit
      ? { open: true, name: edit }
      : { open: params.get('new') === '1', name: null };
  });
  const openEditor = (name: string | null) => setEditor({ open: true, name });
  const addButton = canManage ? (
    <Button onClick={() => openEditor(null)}>
      <PlusIcon data-icon='inline-start' />
      {t('services.add.open')}
    </Button>
  ) : null;

  let content: ReactElement;
  if (services.isError && !services.data)
    content = (
      <AgLoadError
        title={t('services.loadFailed')}
        error={services.error}
        onRetry={() => void services.refetch()}
      />
    );
  else if (!services.data) content = <AgListSkeleton rows={2} />;
  else if (services.data.length === 0)
    content = (
      <AgEmpty
        icon={<BrainCircuitIcon />}
        title={t('services.empty.title')}
        description={
          canManage
            ? t('services.empty.description')
            : t('services.empty.readOnly')
        }
        action={addButton}
      />
    );
  else
    content = (
      <div className='space-y-3'>
        {services.data.some((service) => service.lastCheckError) ? (
          <Alert variant='destructive'>
            <AlertTitle>{t('services.check.alertTitle')}</AlertTitle>
            <AlertDescription>
              <ul className='space-y-1'>
                {services.data
                  .filter((service) => service.lastCheckError)
                  .map((service) => (
                    <li key={service.name}>
                      <span className='font-medium'>{service.title}</span>
                      {': '}
                      {service.lastCheckError}
                      {canManage ? (
                        <Button
                          variant='link'
                          size='sm'
                          className='ml-1 h-auto px-0'
                          onClick={() => openEditor(service.name)}
                        >
                          {t('services.check.replaceKey')}
                        </Button>
                      ) : null}
                    </li>
                  ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : null}
        <div className='rounded-lg border'>
          <Table aria-label={t('services.list')} className={PHONE_CARD_TABLE}>
            <TableHeader>
              <TableRow>
                <TableHead>{t('services.columns.name')}</TableHead>
                <TableHead className='w-48'>
                  {t('services.columns.provider')}
                </TableHead>
                <TableHead className='hidden md:table-cell'>
                  {t('services.usedBy.column')}
                </TableHead>
                <TableHead className='w-32'>
                  {t('services.columns.status')}
                </TableHead>
                <TableHead className='w-16'>
                  {t('services.enabled.column')}
                </TableHead>
                <TableHead className='w-12' />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortServices(services.data, providers).map((service) => (
                <ServiceRow
                  key={service.name}
                  usedBy={usedBy(service.name)}
                  service={service}
                  providers={providers}
                  canManage={canManage}
                  onEdit={() => openEditor(service.name)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('models.title')}
        description={t('models.description')}
        actions={services.data && services.data.length > 0 ? addButton : null}
      />
      {services.data && services.data.length > 0 ? (
        <DefaultChatModelCard services={services.data} canManage={canManage} />
      ) : null}
      {content}
      {services.data ? (
        <ServiceDialog
          open={editor.open}
          service={
            services.data.find((service) => service.name === editor.name) ??
            null
          }
          services={services.data}
          canManage={canManage}
          onOpenChange={(open) =>
            setEditor((current) => ({ ...current, open }))
          }
        />
      ) : null}
    </PageContainer>
  );
}

/** One service: its name, host, provider and status, and its actions; clicking it opens its editor. */
function ServiceRow({
  service,
  usedBy,
  providers,
  canManage,
  onEdit,
}: {
  readonly usedBy: readonly string[];
  readonly service: ModelServiceView;
  readonly providers: readonly ModelProviderOption[];
  readonly canManage: boolean;
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const status = serviceStatus(service, providers);
  const format = useFormatters();
  const host = hostOf(service, providers);
  // A service's models are the catalog's, and its default chat model's and the agents' state follow from them.
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: agentsKeys.all });
  const power = useMutation({
    mutationFn: (enabled: boolean) =>
      api.updateService(service.name, { enabled }),
    onSuccess: async (_, enabled) => {
      await refresh();
      notify.success(
        t(
          enabled ? 'services.service.turnedOn' : 'services.service.turnedOff',
          {
            title: service.title,
          },
        ),
      );
    },
    onError: (error) => notify.error(error),
  });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) =>
      api.updateService(service.name, { enabled }),
    onSuccess: () => refresh(),
    onError: (error) => notify.error(error),
  });
  const remove = useMutation({
    mutationFn: () => api.deleteService(service.name),
    onSuccess: async () => {
      await refresh();
      notify.success(t('services.service.deleted', { title: service.title }));
    },
    onError: (error) => notify.error(error),
  });

  return (
    <TableRow
      aria-label={service.title}
      className='cursor-pointer'
      onClick={onEdit}
    >
      <TableCell>
        <div className='min-w-0'>
          <Button
            variant='link'
            className='h-auto max-w-full justify-start px-0 text-left whitespace-normal text-foreground'
            aria-label={t('services.service.edit', { title: service.title })}
            onClick={(event) => {
              event.stopPropagation();
              onEdit();
            }}
          >
            {service.title}
          </Button>
          <div className='truncate font-mono text-xs text-muted-foreground'>
            {host ?? t('services.service.defaultHost')}
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div>{providerTitle(service, providers)}</div>
        <div className='text-xs text-muted-foreground'>
          {kindCounts(service.models)
            .map(({ kind, count }) =>
              t(`services.models.counts.${kind}`, { count }),
            )
            .join(' · ')}
        </div>
      </TableCell>
      <TableCell className='hidden text-sm md:table-cell'>
        {usedBy.length > 0 ? (
          <span className='line-clamp-2'>{usedBy.join(', ')}</span>
        ) : (
          <span className='text-muted-foreground'>
            {t('services.usedBy.none')}
          </span>
        )}
      </TableCell>
      <TableCell>
        <div className='flex flex-col items-start gap-1'>
          <AgTag tone={service.lastCheckError ? 'danger' : STATUS_TONE[status]}>
            {service.lastCheckError
              ? t('services.check.failed')
              : t(`services.status.${status}`)}
          </AgTag>
          <span
            className='text-xs text-muted-foreground'
            title={service.lastCheckError ?? undefined}
          >
            {service.lastCheckedAt
              ? t('services.check.at', {
                  time: format.relative(service.lastCheckedAt),
                })
              : t('services.check.never')}
          </span>
        </div>
      </TableCell>
      <TableCell onClick={(event) => event.stopPropagation()}>
        <Switch
          checked={service.enabled}
          disabled={!canManage || toggle.isPending}
          aria-label={t('services.enabled.toggle', { title: service.title })}
          onCheckedChange={(enabled) => toggle.mutate(enabled)}
        />
      </TableCell>
      {/* The menu and its confirmation are portalled, but their clicks still bubble to the row through React. */}
      <TableCell
        className='text-right'
        onClick={(event) => event.stopPropagation()}
      >
        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon-sm'
                  aria-label={t('services.service.actions', {
                    title: service.title,
                  })}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-auto min-w-40'>
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                {t('actions.edit')}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={power.isPending}
                onClick={() => power.mutate(!service.enabled)}
              >
                <PowerIcon />
                {service.enabled
                  ? t('services.service.turnOff')
                  : t('services.service.turnOn')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                onClick={() => setDeleting(true)}
              >
                <Trash2Icon />
                {t('services.service.delete')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <AlertDialog open={deleting} onOpenChange={setDeleting}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('services.service.deleteTitle', { title: service.title })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t('services.service.deleteDescription')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('actions.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {t('services.service.delete')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}

const providerTitle = (
  service: ModelServiceView,
  providers: readonly ModelProviderOption[],
): string =>
  providers.find((provider) => provider.name === service.provider)?.title ??
  service.provider;

/** The chat model online agents without one of their own use, chosen among the enabled services' chat models. */
function DefaultChatModelCard({
  services,
  canManage,
}: {
  readonly services: readonly ModelServiceView[];
  readonly canManage: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const defaults = useQuery({
    queryKey: [...agentsKeys.services, 'defaults'],
    queryFn: () => api.modelDefaults(),
  });
  const save = useMutation({
    mutationFn: (value: string) => {
      const [modelService, model] = JSON.parse(value) as [string, string];
      return api.setDefaultChatModel({ modelService, model });
    },
    onSuccess: (data) => {
      queryClient.setQueryData([...agentsKeys.services, 'defaults'], data);
      notify.success(t('services.defaultChat.saved'));
    },
    onError: (error) => notify.error(error),
  });
  const items = services
    .filter((service) => service.enabled)
    .flatMap((service) =>
      service.models
        .filter((model) => (model.kind ?? 'chat') === 'chat')
        .map((model) => ({
          value: JSON.stringify([service.name, model.value]),
          label: `${service.title} · ${model.label ?? model.value}`,
        })),
    );
  const effective = defaults.data?.effectiveChat;
  const value = effective
    ? JSON.stringify([effective.modelService, effective.model])
    : null;
  return (
    <section
      className='flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between'
      aria-labelledby='services-default-chat'
    >
      <div className='min-w-0'>
        <h2 id='services-default-chat' className='text-sm font-medium'>
          {t('services.defaultChat.title')}
        </h2>
        <p className='text-sm text-muted-foreground'>
          {t('services.defaultChat.hint')}
        </p>
      </div>
      <Select
        items={items}
        value={value}
        disabled={!canManage || items.length === 0 || save.isPending}
        onValueChange={(next: string | null) => {
          if (next && next !== value) save.mutate(next);
        }}
      >
        <SelectTrigger
          className='w-full sm:w-72'
          aria-label={t('services.defaultChat.title')}
        >
          <SelectValue placeholder={t('services.defaultChat.none')} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </section>
  );
}
