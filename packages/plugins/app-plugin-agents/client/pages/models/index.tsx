/**
 * `/models`: the model services agents call models through, behind `agents.services`. From the top: the page header
 * with "Add service", an alert for each service whose last check failed, the default chat model, then one table row per
 * service (its provider, models, the agents that use it, its last check, an on/off switch and a menu). Clicking a row
 * opens its editor in a side sheet (`service-sheet.tsx`); "Add service" opens a dialog that fetches the provider's
 * models (`add-service-dialog.tsx`). Who only reads sees the same page, unchangeable. The prices costs are worked out
 * from are the Usage page's.
 */
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircleIcon,
  BrainCircuitIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type {
  ModelProviderOption,
  ModelServiceView,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useFormatters } from '../../lib/format.js';
import {
  hostOf,
  kindCounts,
  leadingModels,
  serviceStatus,
  sortServices,
} from '../../online/model.js';
import { useModelProviders } from '../../online/use-model-providers.js';
import {
  useServiceUsage,
  type ServiceUsage,
} from '../../online/use-service-usage.js';
import { AddServiceDialog } from './add-service-dialog.js';
import { DefaultModelCard } from './default-model-card.js';
import { DeleteServiceDialog } from './delete-service-dialog.js';
import { ProviderAvatar } from './provider-avatar.js';
import { ServiceSheet } from './service-sheet.js';
import { ServiceStatusTag } from './service-status.js';

/** The sheet's service, kept while it closes so its content does not change as it slides out. */
interface Editing {
  readonly open: boolean;
  readonly name: string | null;
  /** Open with the key field ready to be replaced. */
  readonly replaceKey: boolean;
}

export default function ModelServicesPage(): ReactElement {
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
  const usage = useServiceUsage(services.data);
  const [editing, setEditing] = useState<Editing>({
    open: false,
    name: null,
    replaceKey: false,
  });
  const [adding, setAdding] = useState(false);
  const edit = (name: string, replaceKey = false) =>
    setEditing({ open: true, name, replaceKey });
  const addButton = canManage ? (
    <Button className='max-sm:w-full' onClick={() => setAdding(true)}>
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
  else if (!services.data) content = <AgListSkeleton rows={4} />;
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
  else {
    const sorted = sortServices(services.data, providers);
    content = (
      <>
        {sorted
          .filter((service) => service.enabled && service.lastCheckError)
          .map((service) => (
            <FailureAlert
              key={service.name}
              service={service}
              usage={usage}
              canManage={canManage}
              onReplaceKey={() => edit(service.name, true)}
            />
          ))}
        <DefaultModelCard canManage={canManage} />
        <div className='space-y-2'>
          <div className='overflow-hidden rounded-lg border bg-card'>
            <Table aria-label={t('services.list')}>
              <TableHeader className='bg-muted/50 max-sm:hidden'>
                <TableRow>
                  <TableHead className='w-[30%]'>
                    {t('services.columns.service')}
                  </TableHead>
                  <TableHead>{t('services.columns.models')}</TableHead>
                  <TableHead className='hidden md:table-cell'>
                    {t('services.columns.agents')}
                  </TableHead>
                  <TableHead className='w-36'>
                    {t('services.columns.status')}
                  </TableHead>
                  <TableHead className='w-16'>
                    {t('services.columns.enabled')}
                  </TableHead>
                  <TableHead className='w-12' />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((service) => (
                  <ServiceRow
                    key={service.name}
                    service={service}
                    providers={providers}
                    usage={usage}
                    canManage={canManage}
                    onEdit={() => edit(service.name)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
          <p className='text-sm text-muted-foreground'>
            {t('services.offNote')}
          </p>
        </div>
      </>
    );
  }

  const current =
    services.data?.find((service) => service.name === editing.name) ?? null;
  return (
    <PageContainer>
      <PageHeader
        title={t('models.title')}
        description={t('models.description')}
        actions={services.data && services.data.length > 0 ? addButton : null}
      />
      {content}
      {services.data ? (
        <>
          <ServiceSheet
            open={editing.open && current !== null}
            service={current}
            replaceKey={editing.replaceKey}
            usage={usage}
            canManage={canManage}
            onOpenChange={(open) => setEditing((value) => ({ ...value, open }))}
          />
          <AddServiceDialog
            open={adding}
            services={services.data}
            onOpenChange={setAdding}
          />
        </>
      ) : null}
    </PageContainer>
  );
}

/** A service whose last check failed: what the provider said, who cannot answer now, and a way to replace the key. */
function FailureAlert({
  service,
  usage,
  canManage,
  onReplaceKey,
}: {
  readonly service: ModelServiceView;
  readonly usage: ServiceUsage;
  readonly canManage: boolean;
  readonly onReplaceKey: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const agents = usage.agentsOf(service.name);
  return (
    <Alert variant='destructive' aria-label={service.title}>
      <AlertCircleIcon />
      <AlertTitle>
        {t('services.failure.title', { title: service.title })}
      </AlertTitle>
      <AlertDescription>
        <p>
          {t('services.failure.description', {
            message: service.lastCheckError ?? '',
          })}
          {agents.length > 0
            ? ` ${t('services.failure.agents', {
                count: agents.length,
                names: agents.map((agent) => agent.name).join('、'),
              })}`
            : null}
          {canManage ? (
            <Button
              variant='link'
              size='sm'
              className='ml-1 h-auto p-0 align-baseline'
              onClick={onReplaceKey}
            >
              {t('services.failure.replaceKey')}
            </Button>
          ) : null}
        </p>
      </AlertDescription>
    </Alert>
  );
}

/** One service: provider, models, who uses it, its last check, its switch and menu; clicking it opens its editor. */
function ServiceRow({
  service,
  providers,
  usage,
  canManage,
  onEdit,
}: {
  readonly service: ModelServiceView;
  readonly providers: readonly ModelProviderOption[];
  readonly usage: ServiceUsage;
  readonly canManage: boolean;
  readonly onEdit: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const format = useFormatters();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);
  const status = serviceStatus(service, providers);
  const host = hostOf(service, providers);
  const agents = usage.agentsOf(service.name);
  const provider = providers.find((item) => item.name === service.provider);
  const power = useMutation({
    mutationFn: (enabled: boolean) =>
      api.updateService(service.name, { enabled }),
    onSuccess: async (_, enabled) => {
      // A service's models are the catalog's: the default chat model and the agents' state follow from them.
      await queryClient.invalidateQueries({ queryKey: agentsKeys.all });
      notify.success(
        t(
          enabled ? 'services.service.turnedOn' : 'services.service.turnedOff',
          { title: service.title },
        ),
      );
    },
    onError: (error) => notify.error(error),
  });
  const muted = !service.enabled;

  return (
    // Below sm the row stacks as a card: service, status, switch and menu on top, the models underneath.
    <TableRow
      aria-label={service.title}
      className='cursor-pointer max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] max-sm:items-start max-sm:py-1'
      onClick={onEdit}
    >
      <TableCell className='max-sm:order-1 max-sm:pb-0'>
        <div className='flex min-w-0 items-center gap-3'>
          <ProviderAvatar
            provider={provider?.title ?? service.provider}
            className={muted ? 'opacity-50' : undefined}
          />
          <div className='min-w-0'>
            <Button
              variant='link'
              className={
                muted
                  ? 'h-auto max-w-full justify-start px-0 text-left whitespace-normal text-muted-foreground'
                  : 'h-auto max-w-full justify-start px-0 text-left whitespace-normal text-foreground'
              }
              aria-label={t('services.service.edit', { title: service.title })}
              onClick={(event) => {
                event.stopPropagation();
                onEdit();
              }}
            >
              {service.title}
            </Button>
            <div className='truncate font-mono text-xs text-muted-foreground'>
              {host ?? provider?.title ?? service.provider}
            </div>
          </div>
        </div>
      </TableCell>
      <TableCell className='max-sm:order-5 max-sm:col-span-full max-sm:pl-13 max-sm:whitespace-normal'>
        <div
          className={
            muted
              ? 'truncate font-mono text-xs text-muted-foreground'
              : 'truncate font-mono text-xs'
          }
        >
          {leadingModels(service.models) || '—'}
        </div>
        <div className='mt-1 flex flex-wrap gap-1'>
          {kindCounts(service.models).map(({ kind, count }) => (
            <AgTag key={kind} tone='grey'>
              {`${t(`services.models.kinds.${kind}`)} ${count}`}
            </AgTag>
          ))}
        </div>
      </TableCell>
      <TableCell className='hidden md:table-cell'>
        {agents.length > 0 ? (
          <div className='flex flex-wrap gap-1'>
            {agents.map((agent) => (
              <AgTag key={agent.id} tone='slate'>
                {agent.name}
              </AgTag>
            ))}
          </div>
        ) : (
          <span className='text-sm text-muted-foreground'>
            {t('services.unused')}
          </span>
        )}
      </TableCell>
      <TableCell className='max-sm:order-2'>
        <ServiceStatusTag status={status} />
        {service.enabled && service.lastCheckedAt ? (
          <div className='mt-1 text-xs text-muted-foreground max-sm:hidden'>
            {t('services.checkedAgo', {
              time: format.relative(service.lastCheckedAt),
            })}
          </div>
        ) : null}
      </TableCell>
      <TableCell
        className='max-sm:order-3'
        onClick={(event) => event.stopPropagation()}
      >
        <Switch
          checked={service.enabled}
          disabled={!canManage || power.isPending}
          aria-label={t('services.service.toggle', { title: service.title })}
          onCheckedChange={(on: boolean) => power.mutate(on)}
        />
      </TableCell>
      {/* The menu and its confirmation are portalled, but their clicks still bubble to the row through React. */}
      <TableCell
        className='text-right max-sm:order-4'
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
        <DeleteServiceDialog
          open={deleting}
          service={service}
          agents={agents}
          onOpenChange={setDeleting}
        />
      </TableCell>
    </TableRow>
  );
}
