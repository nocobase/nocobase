import { AlertTriangle, Info, RotateCw } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { StatusBadge } from '#components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import { Spinner } from '#components/ui/spinner';
import { useIsMobile } from '#components/ui/sidebar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';

import {
  readFailure,
  type ConfigClusterStatus,
  type ConfigNode,
} from '../../lib/api.js';
import { formatTime, type Loaded, type Translate } from '../../lib/format.js';

/** A layer revision as the table shows it: short, flagged when instances disagree. */
function Fingerprint({
  label,
  value,
  diverged,
}: {
  readonly label: string;
  readonly value: string;
  readonly diverged: boolean;
}): ReactElement {
  return (
    <StatusBadge tone={diverged ? 'warning' : 'neutral'} className='font-mono'>
      {label}:{value.slice(0, 8)}
    </StatusBadge>
  );
}

function NodeState({
  node,
  t,
}: {
  readonly node: ConfigNode;
  readonly t: Translate;
}): ReactElement {
  if (!node.online)
    return <StatusBadge>{t('nodes.state.offline')}</StatusBadge>;
  if (node.errors.length)
    return (
      <StatusBadge tone='danger'>
        {t('nodes.state.error', { count: node.errors.length })}
      </StatusBadge>
    );
  if (!node.applied)
    return <StatusBadge tone='warning'>{t('nodes.state.lagging')}</StatusBadge>;
  if (node.pendingRestart.length || node.pendingRestartAll.length)
    return <StatusBadge tone='warning'>{t('nodes.state.pending')}</StatusBadge>;
  return <StatusBadge tone='success'>{t('nodes.state.synced')}</StatusBadge>;
}

/** Whether an instance is online, as a word beside its id rather than a coloured dot alone. */
function NodeId({ node }: { readonly node: ConfigNode }): ReactElement {
  return (
    <span className='flex max-w-56 min-w-0 items-center gap-1.5 font-mono font-medium'>
      <span
        className={`size-2 shrink-0 rounded-full ${node.online ? 'bg-(--status-success)' : 'bg-muted-foreground/40'}`}
        aria-hidden
      />
      <span className='truncate' title={node.nodeId}>
        {node.nodeId}
      </span>
    </span>
  );
}

function PendingPaths({
  node,
  t,
}: {
  readonly node: ConfigNode;
  readonly t: Translate;
}): ReactElement {
  const pending = [
    ...new Set([...node.pendingRestartAll, ...node.pendingRestart]),
  ];
  return (
    <div className='min-w-0'>
      {pending.length ? (
        <div className='flex flex-wrap gap-1'>
          {pending.map((path) => (
            <code
              key={path}
              className='rounded bg-muted px-1.5 py-0.5 font-mono text-xs break-all'
            >
              {path}
            </code>
          ))}
        </div>
      ) : (
        <span className='text-muted-foreground'>{t('nodes.none')}</span>
      )}
      {node.errors.map((error) => (
        <div
          key={`${error.path}:${error.reason}`}
          className='mt-1 text-xs break-all text-destructive'
        >
          {error.path}: {error.reason}
        </div>
      ))}
    </div>
  );
}

function Times({
  node,
  locale,
  t,
}: {
  readonly node: ConfigNode;
  readonly locale: string;
  readonly t: Translate;
}): ReactElement {
  return (
    <dl className='grid grid-cols-[auto_1fr] gap-x-2 text-xs'>
      <dt className='text-muted-foreground'>{t('workspace.sync')}</dt>
      <dd className='font-mono'>{formatTime(node.reconciledAt, locale)}</dd>
      <dt className='text-muted-foreground'>{t('workspace.heartbeat')}</dt>
      <dd className='font-mono'>{formatTime(node.heartbeatAt, locale)}</dd>
    </dl>
  );
}

function Metric({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Card size='sm'>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className='font-mono text-xl font-semibold tabular-nums'>
          {children}
        </CardTitle>
      </CardHeader>
    </Card>
  );
}

/** Most frequent value, so an instance that differs from the others is the one flagged. */
function majority(values: readonly string[]): string | undefined {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** Instance sync: whether every instance runs the latest stored configuration, and which wait for a restart. */
export function NodesTab({
  status,
  nodes,
  storeOn,
  canRestart,
  onRestart,
  locale,
  t,
}: {
  /** The request, for its progress, failure and retry. */
  readonly status: Loaded<ConfigClusterStatus>;
  /**
   * The status the page counts with, shared with the tab label and the restart targets: none once the store is off or
   * the latest request failed, so nothing loaded earlier is shown as current.
   */
  readonly nodes: ConfigClusterStatus | undefined;
  /** Whether the latest configuration list reports a store; without one, earlier node status no longer applies. */
  readonly storeOn: boolean;
  /** Whether the caller may restart and a setting waits for a restart on this or another online instance. */
  readonly canRestart: boolean;
  readonly onRestart: () => void;
  readonly locale: string;
  readonly t: Translate;
}): ReactElement {
  // A phone gets one card per instance instead of the table.
  const isMobile = useIsMobile();
  const failure = status.error ? readFailure(status.error) : undefined;
  // Single-instance mode wins over anything loaded earlier: the status of a store that is off no longer holds.
  if (!storeOn || failure?.reason === 'CONFIG_NODE_STATUS_UNAVAILABLE')
    return (
      <Empty className='border border-dashed'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <Info aria-hidden />
          </EmptyMedia>
          <EmptyTitle>{t('nodes.unavailableTitle')}</EmptyTitle>
          <EmptyDescription>{t('nodes.unavailable')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  const retry = (
    <Button type='button' size='sm' variant='outline' onClick={status.reload}>
      {t('page.retry')}
    </Button>
  );
  if (!nodes && status.loading)
    return (
      <div className='flex items-center gap-2 py-6 text-sm text-muted-foreground'>
        <Spinner />
        {t('common.loading')}
      </div>
    );
  if (!nodes)
    return (
      <Alert variant='destructive' role='alert'>
        <AlertTriangle aria-hidden />
        <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
          {t('nodes.loadFailed')}
          {retry}
        </AlertDescription>
      </Alert>
    );
  const cluster = nodes;
  // Only online instances count: a restart does not reach one that is offline.
  const waiting = cluster.items.filter(
    (node) =>
      node.online &&
      (node.pendingRestart.length > 0 || node.pendingRestartAll.length > 0),
  ).length;
  const deploymentMajority = majority(
    cluster.items.map((node) => node.deploymentRevision),
  );
  const envMajority = majority(cluster.items.map((node) => node.envRevision));
  const sharing = cluster.notifier.sharing;
  return (
    <div className='space-y-3'>
      {cluster.warnings.map((warning) => (
        <Alert key={warning.code}>
          <AlertTriangle aria-hidden className='text-(--status-warning)' />
          <AlertTitle>
            {warning.code === 'CONFIG_NOTIFIER_LOCAL'
              ? t('nodes.warnings.localNotifier')
              : warning.code}
          </AlertTitle>
          <AlertDescription>{warning.message}</AlertDescription>
        </Alert>
      ))}
      {(cluster.deploymentRevisionDiverged || cluster.envRevisionDiverged) && (
        <Alert>
          <AlertTriangle aria-hidden className='text-(--status-warning)' />
          <AlertTitle>{t('nodes.warnings.diverged')}</AlertTitle>
          <AlertDescription>
            {cluster.deploymentRevisionDiverged && (
              <p>{t('nodes.warnings.deploymentDiverged')}</p>
            )}
            {cluster.envRevisionDiverged && (
              <p>{t('nodes.warnings.envDiverged')}</p>
            )}
          </AlertDescription>
        </Alert>
      )}
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <Metric label={t('nodes.online')}>
          {cluster.nodes.online} / {cluster.nodes.total}
        </Metric>
        <Metric label={t('nodes.applied')}>
          {cluster.nodes.applied} / {cluster.nodes.total}
        </Metric>
        <Metric label={t('nodes.pending')}>
          <span className={waiting ? 'text-(--status-warning)' : undefined}>
            {waiting}
          </span>
        </Metric>
        <Metric label={t('nodes.notifier')}>
          <StatusBadge
            tone={sharing === 'shared' ? 'info' : 'warning'}
            className='h-auto max-w-full font-mono break-words whitespace-normal'
          >
            {cluster.notifier.adapter} · {t(`nodes.${sharing}`)}
          </StatusBadge>
        </Metric>
      </div>
      <Card className='gap-0 pb-0'>
        <CardHeader className='border-b'>
          <CardTitle>{t('workspace.nodesTitle')}</CardTitle>
          <CardDescription>{t('workspace.nodesDescription')}</CardDescription>
          {canRestart && waiting > 0 && (
            <CardAction>
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={onRestart}
              >
                <RotateCw aria-hidden />
                {t('nodes.restart')}
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent className='px-0'>
          {!isMobile ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className='pl-4'>
                    {t('nodes.columns.node')}
                  </TableHead>
                  <TableHead>{t('nodes.columns.state')}</TableHead>
                  <TableHead>{t('nodes.columns.revision')}</TableHead>
                  <TableHead>{t('nodes.columns.pending')}</TableHead>
                  <TableHead>{t('nodes.columns.layers')}</TableHead>
                  <TableHead className='pr-4'>
                    {t('nodes.columns.times')}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cluster.items.map((node) => (
                  <TableRow key={node.nodeId} data-node={node.nodeId}>
                    <TableCell className='pl-4'>
                      <NodeId node={node} />
                    </TableCell>
                    <TableCell>
                      <NodeState node={node} t={t} />
                    </TableCell>
                    <TableCell className='font-mono'>
                      #{node.storeRevision}
                    </TableCell>
                    <TableCell className='max-w-80 whitespace-normal'>
                      <PendingPaths node={node} t={t} />
                    </TableCell>
                    <TableCell>
                      <Layers
                        node={node}
                        cluster={cluster}
                        deploymentMajority={deploymentMajority}
                        envMajority={envMajority}
                      />
                    </TableCell>
                    <TableCell className='pr-4'>
                      <Times node={node} locale={locale} t={t} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <ul className='divide-y'>
              {cluster.items.map((node) => (
                // ui-component-exception: the few instances GET /api/config/status reports, unpaged and unsorted; DataTable is a template component a plugin cannot import.
                <li
                  key={node.nodeId}
                  data-node={node.nodeId}
                  className='space-y-2 px-4 py-3 text-sm'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <NodeId node={node} />
                    <NodeState node={node} t={t} />
                  </div>
                  <dl className='grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1.5'>
                    <dt className='text-xs text-muted-foreground'>
                      {t('nodes.columns.revision')}
                    </dt>
                    <dd className='font-mono'>#{node.storeRevision}</dd>
                    <dt className='text-xs text-muted-foreground'>
                      {t('nodes.columns.pending')}
                    </dt>
                    <dd className='min-w-0'>
                      <PendingPaths node={node} t={t} />
                    </dd>
                    <dt className='text-xs text-muted-foreground'>
                      {t('nodes.columns.layers')}
                    </dt>
                    <dd>
                      <Layers
                        node={node}
                        cluster={cluster}
                        deploymentMajority={deploymentMajority}
                        envMajority={envMajority}
                      />
                    </dd>
                  </dl>
                  <Times node={node} locale={locale} t={t} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Layers({
  node,
  cluster,
  deploymentMajority,
  envMajority,
}: {
  readonly node: ConfigNode;
  readonly cluster: ConfigClusterStatus;
  readonly deploymentMajority: string | undefined;
  readonly envMajority: string | undefined;
}): ReactElement {
  return (
    <div className='flex flex-wrap gap-1'>
      <Fingerprint
        label='file'
        value={node.deploymentRevision}
        diverged={
          cluster.deploymentRevisionDiverged &&
          node.deploymentRevision !== deploymentMajority
        }
      />
      <Fingerprint
        label='env'
        value={node.envRevision}
        diverged={
          cluster.envRevisionDiverged && node.envRevision !== envMajority
        }
      />
    </div>
  );
}
