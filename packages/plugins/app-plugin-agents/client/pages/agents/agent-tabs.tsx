/**
 * The tabs of an agent's page beside its settings: its conversations (how many in the last 30 days, with how many
 * people, and the latest by title; an agent on machines also lists its recent runs) and its change history.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { Link, useResolvedPath } from 'react-router';

import type { AgentChange, AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import { AgLoadError } from '../../components/ag-states.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useFormatters } from '../../lib/format.js';
import { AgentRunsTab } from './agent-detail-tabs.js';
import { useAgentHistory } from './hooks.js';
import { kindOf } from './model.js';

export function AgentUsageTab({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const format = useFormatters();
  const usagePath = useResolvedPath('../../usage', { relative: 'path' });
  const summary = useQuery({
    queryKey: [...agentsKeys.agent(agent.id), 'conversations'],
    queryFn: () => api.agentConversations(agent.id),
  });
  if (summary.isError && !summary.data)
    return (
      <AgLoadError
        title={t('agentPage.loadFailed')}
        error={summary.error}
        onRetry={() => void summary.refetch()}
      />
    );
  if (!summary.data) return <Skeleton className='h-40' />;
  const { conversations30d, members30d, recent } = summary.data;
  return (
    <div className='space-y-4' data-testid='agent-usage'>
      <div className='grid gap-3 sm:grid-cols-2'>
        <Stat
          label={t('agentPage.usage.conversations')}
          value={conversations30d}
        />
        <Stat label={t('agentPage.usage.members')} value={members30d} />
      </div>
      <div className='overflow-hidden rounded-lg border bg-card'>
        {recent.length === 0 ? (
          <p className='p-6 text-center text-sm text-muted-foreground'>
            {t('agentPage.usage.empty')}
          </p>
        ) : (
          <Table>
            <TableHeader className='bg-muted/50'>
              <TableRow>
                <TableHead>{t('agentPage.usage.title')}</TableHead>
                <TableHead className='w-40'>
                  {t('agentPage.usage.member')}
                </TableHead>
                <TableHead className='w-40'>
                  {t('agentPage.usage.time')}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className='max-w-0 truncate'>
                    {row.title || (
                      <span className='text-muted-foreground'>
                        {t('agentPage.usage.untitled')}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{row.userName ?? row.userId}</TableCell>
                  <TableCell
                    className='text-muted-foreground'
                    title={format.dateTime(row.lastMessageAt)}
                  >
                    {format.relative(row.lastMessageAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <p className='text-sm text-muted-foreground'>
        {t('agentPage.usage.note')}{' '}
        <Link className='text-primary hover:underline' to={usagePath.pathname}>
          {t('agentPage.usage.openUsage')}
        </Link>
      </p>
      {kindOf(agent) === 'runner' ? (
        <div className='space-y-2'>
          <h3 className='text-sm font-medium'>{t('agentPage.usage.runs')}</h3>
          <AgentRunsTab agentId={agent.id} />
        </div>
      ) : null}
    </div>
  );
}

function Stat({
  label,
  value,
}: {
  readonly label: string;
  readonly value: number;
}): ReactElement {
  return (
    <div className='rounded-lg border bg-card p-4'>
      <div className='text-sm text-muted-foreground'>{label}</div>
      <div className='mt-1 text-2xl font-semibold tabular-nums'>{value}</div>
    </div>
  );
}

export function AgentHistoryTab({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement {
  const { t } = useTranslation();
  const format = useFormatters();
  const history = useAgentHistory(agentId);
  if (history.isError && !history.data)
    return (
      <AgLoadError
        title={t('agentPage.loadFailed')}
        error={history.error}
        onRetry={() => void history.refetch()}
      />
    );
  if (!history.data) return <Skeleton className='h-40' />;
  if (history.data.length === 0)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('agentPage.history.empty')}
      </p>
    );
  return (
    <ol
      className='divide-y rounded-lg border bg-card'
      data-testid='agent-history'
    >
      {history.data.map((change) => (
        <li
          key={change.id}
          className='flex flex-wrap gap-x-4 gap-y-1 p-4 text-sm'
        >
          <span
            className='w-40 shrink-0 text-muted-foreground'
            title={format.dateTime(change.createdAt)}
          >
            {format.dateTime(change.createdAt)}
          </span>
          <span className='w-28 shrink-0'>
            {change.actorName ?? t('agentPage.history.system')}
          </span>
          <span className='min-w-0 flex-1'>{changeText(t, change)}</span>
        </li>
      ))}
    </ol>
  );
}

function changeText(
  t: (key: string, options?: Record<string, unknown>) => string,
  change: AgentChange,
): string {
  const action = t(`agentPage.history.actions.${change.action}`, {
    defaultValue: change.action,
  });
  if (change.action !== 'updated' || change.changes.length === 0) return action;
  const fields = [
    ...new Set(
      change.changes.map((item) =>
        t(`agentPage.history.fields.${item.field}`, {
          defaultValue: item.field,
        }),
      ),
    ),
  ];
  return t('agentPage.history.changed', { fields: fields.join('、') });
}
