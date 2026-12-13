import { AlertTriangle, Info, RotateCw } from 'lucide-react';
import type { ReactElement } from 'react';

import { Alert, AlertDescription, AlertTitle } from '#components/ui/alert';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';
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
    <Badge
      variant='outline'
      className={`font-mono ${diverged ? 'border-amber-500/40 text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}
    >
      {label}:{value.slice(0, 8)}
    </Badge>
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
    return <Badge variant='outline'>{t('nodes.state.offline')}</Badge>;
  if (node.errors.length)
    return (
      <Badge variant='destructive'>
        {t('nodes.state.error', { count: node.errors.length })}
      </Badge>
    );
  if (!node.applied)
    return (
      <Badge
        variant='outline'
        className='border-amber-500/40 text-amber-700 dark:text-amber-400'
      >
        {t('nodes.state.lagging')}
      </Badge>
    );
  if (node.pendingRestart.length || node.pendingRestartAll.length)
    return (
      <Badge
        variant='outline'
        className='border-amber-500/40 text-amber-700 dark:text-amber-400'
      >
        {t('nodes.state.pending')}
      </Badge>
    );
  return <Badge variant='secondary'>{t('nodes.state.synced')}</Badge>;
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
  storeOn,
  canRestart,
  onRestart,
  locale,
  t,
}: {
  readonly status: Loaded<ConfigClusterStatus>;
  /** Whether the latest configuration list reports a store; without one, earlier node status no longer applies. */
  readonly storeOn: boolean;
  /** Whether the caller may restart and a setting waits for a restart on this or another online instance. */
  readonly canRestart: boolean;
  readonly onRestart: () => void;
  readonly locale: string;
  readonly t: Translate;
}): ReactElement {
  const failure = status.error ? readFailure(status.error) : undefined;
  // Single-instance mode wins over anything loaded earlier: the status of a store that is off no longer holds.
  if (!storeOn || failure?.reason === 'CONFIG_NODE_STATUS_UNAVAILABLE')
    return (
      <div className='rounded-lg border border-dashed p-6 text-sm'>
        <div className='flex items-center gap-2 font-medium'>
          <Info className='size-4' aria-hidden />
          {t('nodes.unavailableTitle')}
        </div>
        <p className='mt-1 text-muted-foreground'>{t('nodes.unavailable')}</p>
      </div>
    );
  const retry = (
    <Button type='button' size='sm' variant='outline' onClick={status.reload}>
      {t('page.retry')}
    </Button>
  );
  if (!status.data && status.loading)
    return (
      <div className='flex items-center gap-2 py-6 text-sm text-muted-foreground'>
        <Spinner />
        {t('common.loading')}
      </div>
    );
  if (!status.data)
    return (
      <Alert variant='destructive' role='alert'>
        <AlertTriangle aria-hidden />
        <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
          {t('nodes.loadFailed')}
          {retry}
        </AlertDescription>
      </Alert>
    );
  const cluster = status.data;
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
      {failure && (
        <Alert variant='destructive' role='alert'>
          <AlertTriangle aria-hidden />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
            {t('nodes.staleData')}
            {retry}
          </AlertDescription>
        </Alert>
      )}
      {cluster.warnings.map((warning) => (
        <Alert key={warning.code} className='border-amber-500/40'>
          <AlertTriangle aria-hidden />
          <AlertTitle>
            {warning.code === 'CONFIG_NOTIFIER_LOCAL'
              ? t('nodes.warnings.localNotifier')
              : warning.code}
          </AlertTitle>
          <AlertDescription>{warning.message}</AlertDescription>
        </Alert>
      ))}
      {(cluster.deploymentRevisionDiverged || cluster.envRevisionDiverged) && (
        <Alert className='border-amber-500/40'>
          <AlertTriangle aria-hidden />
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
      <div className='flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2 text-sm'>
        <div className='flex flex-wrap items-center gap-x-5 gap-y-1'>
          <span>
            {t('nodes.online')}{' '}
            <b className='font-mono'>
              {cluster.nodes.online}/{cluster.nodes.total}
            </b>
          </span>
          <span>
            {t('nodes.applied')}{' '}
            <b className='font-mono'>
              {cluster.nodes.applied}/{cluster.nodes.total}
            </b>
          </span>
          <span>
            {t('nodes.pending')}{' '}
            <b className={`font-mono ${waiting ? 'text-amber-600' : ''}`}>
              {waiting}
            </b>
          </span>
          <span className='inline-flex items-center gap-1'>
            {t('nodes.notifier')}
            <Badge
              variant={sharing === 'shared' ? 'secondary' : 'outline'}
              className='font-mono'
            >
              {cluster.notifier.adapter} · {t(`nodes.${sharing}`)}
            </Badge>
          </span>
        </div>
        {canRestart && waiting > 0 && (
          <Button type='button' size='sm' variant='outline' onClick={onRestart}>
            <RotateCw aria-hidden />
            {t('nodes.restart')}
          </Button>
        )}
      </div>
      <div className='overflow-x-auto rounded-lg border'>
        <Table className='max-md:block'>
          <TableHeader className='max-md:hidden'>
            <TableRow>
              <TableHead>{t('nodes.columns.node')}</TableHead>
              <TableHead>{t('nodes.columns.state')}</TableHead>
              <TableHead>{t('nodes.columns.revision')}</TableHead>
              <TableHead>{t('nodes.columns.pending')}</TableHead>
              <TableHead>{t('nodes.columns.layers')}</TableHead>
              <TableHead>{t('nodes.columns.times')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className='max-md:block'>
            {cluster.items.map((node) => {
              const pending = [
                ...new Set([...node.pendingRestartAll, ...node.pendingRestart]),
              ];
              return (
                <TableRow
                  key={node.nodeId}
                  className='max-md:block max-md:py-1'
                >
                  <TableCell
                    data-label={t('nodes.columns.node')}
                    className='font-mono font-medium max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
                    <span className='inline-flex items-center gap-1.5'>
                      <span
                        className={`size-2 rounded-full ${node.online ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`}
                        aria-hidden
                      />
                      {node.nodeId}
                    </span>
                  </TableCell>
                  <TableCell
                    data-label={t('nodes.columns.state')}
                    className='max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
                    <NodeState node={node} t={t} />
                  </TableCell>
                  <TableCell
                    data-label={t('nodes.columns.revision')}
                    className='font-mono max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
                    #{node.storeRevision}
                  </TableCell>
                  <TableCell
                    data-label={t('nodes.columns.pending')}
                    className='whitespace-normal md:max-w-80 max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
                    <div className='min-w-0'>
                      {pending.length ? (
                        <div className='flex flex-wrap gap-1'>
                          {pending.map((path) => (
                            <Badge
                              key={path}
                              variant='outline'
                              className='font-mono'
                            >
                              {path}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <span className='text-muted-foreground'>
                          {t('nodes.none')}
                        </span>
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
                  </TableCell>
                  <TableCell
                    data-label={t('nodes.columns.layers')}
                    className='max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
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
                          cluster.envRevisionDiverged &&
                          node.envRevision !== envMajority
                        }
                      />
                    </div>
                  </TableCell>
                  <TableCell
                    data-label={t('nodes.columns.times')}
                    className='text-xs text-muted-foreground max-md:flex max-md:gap-3 max-md:whitespace-normal max-md:before:w-32 max-md:before:shrink-0 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:font-sans max-md:before:font-normal max-md:before:content-[attr(data-label)]'
                  >
                    <span>
                      {formatTime(node.reconciledAt, locale)}
                      <br />
                      {formatTime(node.heartbeatAt, locale)}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
