/**
 * Environments settings: where Apps are deployed. Reading lists them with their driver; a row opens the environment's
 * page at `:environmentId` (the child route, `environment-page.tsx`), where it is viewed and edited. Adding one is a
 * dialog (`components/environment-form.tsx`); a row's menu also checks the environment and deletes it. Outcomes are
 * toasts. Below the list, each app host environments share is shown once (`components/shared-host.tsx`); an App's page
 * links to its host's block by its anchor.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ColumnDef } from '@tanstack/react-table';
import {
  ArrowRightIcon,
  PencilIcon,
  PlugZapIcon,
  PlusIcon,
  ServerIcon,
  ShieldXIcon,
  Trash2Icon,
} from 'lucide-react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useOutlet } from 'react-router';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import type {
  EnvironmentListItem,
  EnvironmentRecord,
  SharedHostView,
} from '../../shared/releases.js';
import { ActorName } from '../components/actor-name.js';
import { useConfirmDialog } from '../components/confirm-dialog.js';
import { DataTable } from '../components/data-table.js';
import { EnvironmentForm } from '../components/environment-form.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { EnvironmentBadges } from '../components/release-badges.js';
import { RowActions } from '../components/row-actions.js';
import { SharedHostSection } from '../components/shared-host.js';
import { EmptyState, ListSkeleton, LoadError } from '../components/states.js';
import { Button } from '../components/ui/button.js';
import { Dialog, DialogContent } from '../components/ui/dialog.js';
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../components/ui/dropdown-menu.js';
import { useDriverNames } from '../hooks/use-driver-names.js';
import { useEnvironmentCheck } from '../hooks/use-environment-check.js';
import { useNotify } from '../hooks/use-notify.js';
import {
  useLoad,
  useMe,
  useMeLoad,
  useReleasesApi,
} from '../hooks/use-releases.js';
import { canEnterEnvironments } from '../lib/permissions.js';

/** On a phone the header button shows its plus alone: the `icon` size's square with the plus centred. */
const PHONE_PLUS =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

/** The page's heading, when the application that mounts it names the page in its own words. */
export interface EnvironmentsPageProps {
  readonly title?: ReactNode;
  readonly description?: ReactNode;
}

export default function EnvironmentsPage(
  props: EnvironmentsPageProps,
): ReactElement {
  const outlet = useOutlet();
  const me = useMeLoad();
  const { t } = useTranslation(ACCESS_NAMESPACE);
  // Its route declares no grant (`routes.ts`): a route names one, and this page opens to either of two, as the server
  // reads environments for either (`EnvironmentService.requireReader`). So the page decides, for itself and the
  // environment's page below it.
  if (!me.data)
    return (
      <PageContainer>
        {me.error ? (
          <LoadError
            title={t('ui.environments.loadFailed')}
            error={me.error}
            onRetry={me.reload}
          />
        ) : (
          <ListSkeleton />
        )}
      </PageContainer>
    );
  if (!canEnterEnvironments(me.data))
    return (
      <PageContainer>
        <EmptyState
          icon={<ShieldXIcon />}
          title={t('ui.errors.reasons.FORBIDDEN')}
        />
      </PageContainer>
    );
  if (outlet) return <>{outlet}</>;
  return <EnvironmentsList {...props} />;
}

export function EnvironmentsList({
  title,
  description,
}: EnvironmentsPageProps): ReactElement {
  const api = useReleasesApi();
  const me = useMe();
  const notify = useNotify();
  const navigate = useNavigate();
  const canManage = me.permissions.settings['rel.environments/manage'];
  // The page is open to App readers too (they list and create Apps here); checking an environment needs the setting.
  const canRead = me.permissions.settings['rel.environments/read'];
  // An environment's Apps are read from `/apps`, which needs the Apps page and the `view` action on some App.
  const canViewApps =
    me.permissions.pages['rel-apps'] &&
    me.permissions.scopes['rel.apps/view'] !== 'none';
  const environments = useLoad(
    () =>
      api.list<EnvironmentListItem>('environments').then((page) => page.items),
    'environments',
  );
  // A secondary block: when it cannot be read the list still stands, so it is left out rather than failing the page.
  const hosts = useLoad(
    () => api.list<SharedHostView>('hosts').then((page) => page.items),
    'hosts',
  );
  const { hash } = useLocation();
  // An App's page links here to its host's block; the block exists only once the hosts are read.
  useEffect(() => {
    if (!hash || !hosts.data) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView({ block: 'start' });
  }, [hash, hosts.data]);
  const { drivers, driverName, t } = useDriverNames();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const confirmDialog = useConfirmDialog();
  const check = useEnvironmentCheck(t, setBusy);
  const open = (environment: EnvironmentRecord, tab?: string): void =>
    void navigate(
      `${encodeURIComponent(environment.id)}${tab ? `?tab=${tab}` : ''}`,
    );

  const remove = async (environment: EnvironmentRecord): Promise<void> => {
    const confirmed = await confirmDialog.ask({
      title: t('ui.environments.confirmDelete', { id: environment.id }),
      action: t('ui.environments.delete'),
      destructive: true,
    });
    if (confirmed === null) return;
    setBusy(`delete:${environment.id}`);
    try {
      await api.send('DELETE', `environments/${environment.id}`);
      notify.success(t('ui.environments.deleted', { name: environment.name }));
      environments.reload();
    } catch (reason) {
      notify.error(reason);
    } finally {
      setBusy(null);
    }
  };

  const columns: ColumnDef<EnvironmentListItem, unknown>[] = [
    {
      id: 'name',
      header: t('ui.environments.name'),
      meta: { className: 'min-w-40' },
      cell: ({ row }) => (
        <div className='min-w-0'>
          <Link
            to={encodeURIComponent(row.original.id)}
            onClick={(event) => event.stopPropagation()}
            className='font-medium hover:underline'
          >
            {row.original.name}
          </Link>
          <div className='truncate font-mono text-xs text-muted-foreground'>
            {row.original.id}
          </div>
        </div>
      ),
    },
    {
      id: 'purpose',
      header: t('ui.environments.purpose'),
      meta: { className: 'w-24' },
      cell: ({ row }) => t(`ui.environments.purposes.${row.original.purpose}`),
    },
    {
      id: 'driver',
      header: t('ui.environments.runsOn'),
      meta: { className: 'w-32' },
      cell: ({ row }) => driverName(row.original.driver, row.original.config),
    },
    {
      id: 'appCount',
      header: t('ui.environments.appCount'),
      meta: { className: 'w-20 text-right tabular-nums' },
      cell: ({ row }) => row.original.appCount,
    },
    {
      id: 'policy',
      header: t('ui.environments.policy'),
      meta: { className: 'w-64' },
      cell: ({ row }) => (
        <span className='flex flex-wrap gap-1'>
          <EnvironmentBadges protected={row.original.protected} />
        </span>
      ),
    },
    {
      id: 'approvers',
      header: t('ui.environments.approversColumn'),
      meta: { className: 'w-48' },
      cell: ({ row }) =>
        row.original.approvers.length > 0 ? (
          <span className='flex flex-wrap gap-x-2 gap-y-1'>
            {row.original.approvers.map((userId) => (
              <ActorName key={userId} id={userId} kind='human' />
            ))}
          </span>
        ) : (
          <span className='text-muted-foreground'>—</span>
        ),
    },
    {
      id: 'publicUrl',
      header: t('ui.environments.publicUrl'),
      cell: ({ row }) => (
        <span className='font-mono text-xs break-all text-muted-foreground'>
          {row.original.publicUrl ?? '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className='sr-only'>{t('ui.common.actions')}</span>,
      meta: { className: 'w-12 text-right' },
      cell: ({ row }) => (
        // The menu is a control of its own: choosing in it does not open the row.
        <div onClick={(event) => event.stopPropagation()}>
          <RowActions
            name={row.original.name}
            disabled={busy !== null}
            busy={busy?.endsWith(`:${row.original.id}`)}
          >
            <DropdownMenuItem onClick={() => open(row.original)}>
              <ArrowRightIcon />
              {t('ui.environments.open')}
            </DropdownMenuItem>
            {canManage ? (
              <DropdownMenuItem onClick={() => open(row.original, 'settings')}>
                <PencilIcon />
                {t('ui.environments.edit')}
              </DropdownMenuItem>
            ) : null}
            {canRead ? (
              <DropdownMenuItem onClick={() => void check(row.original)}>
                <PlugZapIcon />
                {t('ui.environments.check')}
              </DropdownMenuItem>
            ) : null}
            {canManage ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant='destructive'
                  onClick={() => void remove(row.original)}
                >
                  <Trash2Icon />
                  {t('ui.environments.delete')}
                </DropdownMenuItem>
              </>
            ) : null}
          </RowActions>
        </div>
      ),
    },
  ];

  // Beside the page's title a phone shows the plus alone; the empty state keeps its label.
  const addButton = (compact = false) =>
    canManage ? (
      <Button
        className={compact ? PHONE_PLUS : undefined}
        onClick={() => setAdding(true)}
        aria-label={t('ui.environments.add')}
      >
        <PlusIcon data-icon='inline-start' />
        <span className={compact ? 'max-sm:sr-only' : undefined}>
          {t('ui.environments.add')}
        </span>
      </Button>
    ) : null;

  let content: ReactElement;
  if (environments.error !== undefined && !environments.data)
    content = (
      <LoadError
        title={t('ui.environments.loadFailed')}
        error={environments.error}
        onRetry={environments.reload}
      />
    );
  else if (!environments.data) content = <ListSkeleton />;
  else if (environments.data.length === 0)
    content = (
      <EmptyState
        icon={<ServerIcon />}
        title={t('ui.environments.emptyTitle')}
        description={
          canManage
            ? t('ui.environments.emptyDescription')
            : t('ui.environments.emptyNoAccess')
        }
        action={addButton()}
      />
    );
  else
    content = (
      <DataTable
        columns={columns}
        data={environments.data}
        getRowId={(environment) => environment.id}
        onRowClick={(row) => open(row.original)}
      />
    );

  return (
    <PageContainer>
      <PageHeader
        title={title ?? t('ui.environments.title')}
        description={description ?? t('ui.environments.description')}
        actions={
          environments.data && environments.data.length > 0
            ? addButton(true)
            : null
        }
      />
      {content}
      {hosts.data?.map((host) => (
        <SharedHostSection
          key={host.id}
          host={host}
          canViewApps={canViewApps}
        />
      ))}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl'>
          {adding ? (
            <EnvironmentForm
              environment={undefined}
              drivers={drivers.data ?? []}
              driverName={driverName}
              onDone={() => {
                setAdding(false);
                environments.reload();
              }}
              onCancel={() => setAdding(false)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
      {confirmDialog.dialog}
    </PageContainer>
  );
}
