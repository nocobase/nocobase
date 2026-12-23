import { actionAccess } from '@nocobase/authorization/core';
/**
 * `ModelServicesContent`: the Models page, laid out like the Apps page: a page header with "Add service", then a table of
 * the model services the application calls models of (a knowledge base's embeddings, reranking and context), one row
 * per service with its name, base URL host, provider type with how many chat, embedding and rerank models it offers,
 * and status. The services are read whole, then searched (name, host, provider), filtered by provider and status and
 * paged in the browser.
 * Several services of one provider are normal (two OpenAI-compatible endpoints, two keys of one provider). Clicking a
 * row, or Edit in its menu, opens its editor in a dialog (`service-editor.tsx`); "Add service" opens the same dialog
 * empty. The menu also turns a service on or off or deletes it. It reads and manages behind `agents.services`: who
 * only reads sees the same rows and forms, unchangeable.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BrainCircuitIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  SearchIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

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
import { AgTag, type Tone } from '../components/ag-tag.js';
import { ListPagination } from '../components/list-pagination.js';
import { useClientPage } from '../hooks/use-client-page.js';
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
import { Button } from '../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../components/ui/input-group.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.js';
import { Spinner } from '../components/ui/spinner.js';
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
  on: 'green',
  off: 'grey',
  noKey: 'red',
  noModels: 'amber',
};
const STATUSES: readonly ServiceStatus[] = ['on', 'off', 'noKey', 'noModels'];
const ALL = '__all';
const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

import type { PageLayoutComponent } from '../pages/page-layout.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../components/mobile-filter-sheet.js';
import { RefreshButton } from '../components/refresh-button.js';
import { useIsPhone } from '../hooks/use-is-phone.js';

/** Load and manage the models displayed in the route layout. */
export function ModelServicesContent({
  layout: Layout,
}: {
  readonly layout: PageLayoutComponent;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const isPhone = useIsPhone();
  const canManage = useCan(actionAccess('agents.services', 'manage')).can;
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const providers = useModelProviders();
  // The dialog's service (null adds one), kept while it closes so its content does not change as it fades out.
  const [editor, setEditor] = useState<{
    readonly open: boolean;
    readonly name: string | null;
  }>({ open: false, name: null });
  const openEditor = (name: string | null) => setEditor({ open: true, name });
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);
  const needle = search.trim().toLowerCase();
  const filterCount =
    (providerFilter !== ALL ? 1 : 0) + (statusFilter !== ALL ? 1 : 0);
  const filtered =
    needle !== '' || providerFilter !== ALL || statusFilter !== ALL;
  const matching = sortServices(services.data ?? [], providers).filter(
    (service) =>
      (providerFilter === ALL || service.provider === providerFilter) &&
      (statusFilter === ALL ||
        serviceStatus(service, providers) === statusFilter) &&
      (!needle ||
        [
          service.title,
          service.name,
          hostOf(service, providers) ?? '',
          providerTitle(service, providers),
        ]
          .join('\n')
          .toLowerCase()
          .includes(needle)),
  );
  const page = useClientPage(
    matching,
    `${needle}\u0000${providerFilter}\u0000${statusFilter}`,
  );
  const providerItems = [
    { value: ALL, label: t('services.filters.allProviders') },
    ...[
      ...new Set((services.data ?? []).map((service) => service.provider)),
    ].map((name) => ({
      value: name,
      label:
        providers.find((provider) => provider.name === name)?.title ?? name,
    })),
  ];
  const statusItems = [
    { value: ALL, label: t('services.filters.allStatuses') },
    ...STATUSES.map((status) => ({
      value: status,
      label: t(`services.status.${status}`),
    })),
  ];
  const addButton = (compact = false) =>
    canManage ? (
      <Button
        className={compact ? PHONE_ICON : undefined}
        aria-label={compact ? t('services.add.open') : undefined}
        onClick={() => openEditor(null)}
      >
        <PlusIcon data-icon='inline-start' />
        <span className={compact ? 'max-sm:sr-only' : undefined}>
          {t('services.add.open')}
        </span>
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
        action={addButton(false)}
      />
    );
  else
    content = (
      <div className='flex min-w-0 flex-col gap-3'>
        {isPhone ? (
          <div className='flex items-center gap-2'>
            <InputGroup className='h-9 min-w-0 flex-1'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('services.search')}
                aria-label={t('services.search')}
                data-testid='services-search'
              />
            </InputGroup>
            <MobileFilterSheet
              title={t('common.filters')}
              count={filterCount}
              clearLabel={t('services.filters.clear')}
              onClear={() => {
                setProviderFilter(ALL);
                setStatusFilter(ALL);
              }}
            >
              <MobileFilterField label={t('services.filters.provider')}>
                <Select
                  items={providerItems}
                  value={providerFilter}
                  onValueChange={(value: string | null) =>
                    setProviderFilter(value ?? ALL)
                  }
                >
                  <SelectTrigger
                    className='h-9 w-full'
                    aria-label={t('services.filters.provider')}
                    data-testid='services-provider-filter'
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {providerItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </MobileFilterField>
              <MobileFilterField label={t('services.filters.status')}>
                <Select
                  items={statusItems}
                  value={statusFilter}
                  onValueChange={(value: string | null) =>
                    setStatusFilter(value ?? ALL)
                  }
                >
                  <SelectTrigger
                    className='h-9 w-full'
                    aria-label={t('services.filters.status')}
                    data-testid='services-status-filter'
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {statusItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </MobileFilterField>
            </MobileFilterSheet>
          </div>
        ) : (
          <div className='flex flex-wrap items-center gap-2'>
            <InputGroup className='h-9 w-full sm:w-80'>
              <InputGroupAddon>
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('services.search')}
                aria-label={t('services.search')}
                data-testid='services-search'
              />
            </InputGroup>
            <Select
              items={providerItems}
              value={providerFilter}
              onValueChange={(value: string | null) =>
                setProviderFilter(value ?? ALL)
              }
            >
              <SelectTrigger
                className='h-9 min-w-0 flex-1 sm:w-fit sm:max-w-64 sm:min-w-48 sm:flex-none'
                aria-label={t('services.filters.provider')}
                data-testid='services-provider-filter'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {providerItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              items={statusItems}
              value={statusFilter}
              onValueChange={(value: string | null) =>
                setStatusFilter(value ?? ALL)
              }
            >
              <SelectTrigger
                className='h-9 min-w-0 flex-1 sm:w-fit sm:max-w-64 sm:min-w-40 sm:flex-none'
                aria-label={t('services.filters.status')}
                data-testid='services-status-filter'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {matching.length === 0 ? (
          <div
            className='flex flex-col items-center gap-3 rounded-lg border px-4 py-8 text-center text-sm text-muted-foreground'
            data-testid='services-no-match'
          >
            <p>{t('services.noMatch')}</p>
            {filtered ? (
              <Button
                variant='outline'
                size='sm'
                onClick={() => {
                  setSearch('');
                  setProviderFilter(ALL);
                  setStatusFilter(ALL);
                }}
              >
                {t('services.filters.clear')}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className='min-w-0 overflow-x-auto rounded-lg border'>
            <Table aria-label={t('services.list')}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('services.columns.name')}</TableHead>
                  <TableHead className='w-48'>
                    {t('services.columns.provider')}
                  </TableHead>
                  <TableHead className='w-32'>
                    {t('services.columns.status')}
                  </TableHead>
                  <TableHead className='w-12' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {page.rows.map((service) => (
                  <ServiceRow
                    key={service.name}
                    service={service}
                    providers={providers}
                    canManage={canManage}
                    onEdit={() => openEditor(service.name)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <ListPagination page={page} label={t('services.list')} />
      </div>
    );

  return (
    <Layout
      actions={
        <>
          {services.data && services.data.length > 0 ? addButton(true) : null}
          <RefreshButton
            refreshing={services.isFetching}
            onRefresh={() => services.refetch()}
          />
        </>
      }
    >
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
    </Layout>
  );
}

/** One service: its name, host, provider and status, and its actions; clicking it opens its editor. */
function ServiceRow({
  service,
  providers,
  canManage,
  onEdit,
}: {
  readonly service: ModelServiceView;
  readonly providers: readonly ModelProviderOption[];
  readonly canManage: boolean;
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const status = serviceStatus(service, providers);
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
  const remove = useMutation({
    mutationFn: () => api.deleteService(service.name),
    onSuccess: async () => {
      await refresh();
      setDeleting(false);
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
      <TableCell>
        <AgTag tone={STATUS_TONE[status]} dot data-testid='service-status'>
          {t(`services.status.${status}`)}
        </AgTag>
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
        <AlertDialog
          open={deleting}
          onOpenChange={(open) => {
            // While deleting, the question stays until the answer arrives.
            if (!remove.isPending) setDeleting(open);
          }}
        >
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
              <AlertDialogCancel disabled={remove.isPending}>
                {t('actions.cancel')}
              </AlertDialogCancel>
              <AlertDialogAction
                variant='destructive'
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
              >
                {remove.isPending ? <Spinner data-icon='inline-start' /> : null}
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
