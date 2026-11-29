/**
 * The tabs of an agent answering through a model service beside its settings: "Conversations and usage" — its
 * conversations and the people who had them over the last 30 days, the tokens its turns used and what they cost, and,
 * for who manages agents, the latest conversations by title only — and "Change history", who changed which of its
 * fields and when. Both only read.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import type { AgentChange } from '../../../shared/agents.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '../../components/ui/empty.js';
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
import { PHONE_CARD_TABLE } from '../../lib/table-cards.js';

export function ApiAgentActivity({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const format = useFormatters();
  const activity = useQuery({
    queryKey: ['agents', 'onlineAgents', agentId, 'activity'],
    queryFn: () => api.agentActivity(agentId),
  });
  if (activity.isError)
    return (
      <AgLoadError
        title={t('agents.api.activity.loadFailed')}
        error={activity.error}
        onRetry={() => void activity.refetch()}
      />
    );
  if (!activity.data) return <AgListSkeleton rows={3} />;
  const data = activity.data;
  const compact = new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const cost = data.cost
    ? Object.entries(data.cost)
        .map(([currency, amount]) =>
          new Intl.NumberFormat(locale, {
            style: 'currency',
            currency,
            maximumFractionDigits: 2,
          }).format(amount),
        )
        .join(' + ')
    : '—';
  const tiles: readonly (readonly [string, string])[] = [
    [
      t('agents.api.activity.conversations'),
      compact.format(data.conversations),
    ],
    [t('agents.api.activity.members'), compact.format(data.members)],
    [
      t('agents.api.activity.tokens'),
      compact.format(data.inputTokens + data.outputTokens),
    ],
    [t('agents.api.activity.cost'), cost],
  ];
  return (
    <div className='space-y-4' data-testid='api-agent-activity'>
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {tiles.map(([label, value]) => (
          <div key={label} className='rounded-lg border bg-card px-4 py-3'>
            <div className='text-sm text-muted-foreground'>{label}</div>
            <div className='mt-1 text-xl font-semibold tabular-nums'>
              {value}
            </div>
          </div>
        ))}
      </div>
      {data.capped ? (
        <p className='text-xs text-muted-foreground'>
          {t('agents.api.activity.capped')}
        </p>
      ) : null}
      {data.recent ? (
        data.recent.length === 0 ? (
          <Empty className='border'>
            <EmptyHeader>
              <EmptyTitle>{t('agents.api.activity.none')}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className='rounded-lg border'>
            <Table className={PHONE_CARD_TABLE}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('agents.api.activity.title')}</TableHead>
                  <TableHead>{t('agents.api.activity.member')}</TableHead>
                  <TableHead>{t('agents.api.activity.time')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recent.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className='font-medium'>
                      {row.title ?? t('agents.api.activity.untitled')}
                    </TableCell>
                    <TableCell>{row.userName ?? row.userId}</TableCell>
                    <TableCell className='text-muted-foreground'>
                      {format.relative(row.lastMessageAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )
      ) : null}
      <p className='text-xs text-muted-foreground'>
        {t('agents.api.activity.privacy')}{' '}
        <Link
          to='../../usage'
          relative='path'
          className='text-primary underline-offset-4 hover:underline'
        >
          {t('agents.api.activity.usageLink')}
        </Link>
      </p>
    </div>
  );
}

/** One field's value as the history shows it. */
function valueText(
  t: (key: string, options?: Record<string, unknown>) => string,
  field: string,
  value: unknown,
): string {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'enabled')
    return t(value ? 'agents.api.history.on' : 'agents.api.history.off');
  if (field === 'capabilities' && typeof value === 'object') {
    const on = Object.entries(value as Record<string, unknown>)
      .filter(([, flag]) => flag === true)
      .map(([key]) => t(`agents.api.capabilities.${key}`));
    return on.length > 0 ? on.join(', ') : t('agents.api.history.none');
  }
  if (field === 'skillIds' && Array.isArray(value))
    return t('agents.api.history.skills', { count: value.length });
  if (Array.isArray(value)) return value.map(String).join(', ');
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

export function ApiAgentHistory({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const format = useFormatters();
  const history = useQuery({
    queryKey: ['agents', 'onlineAgents', agentId, 'history'],
    queryFn: () => api.agentHistory(agentId),
  });
  if (history.isError)
    return (
      <AgLoadError
        title={t('agents.api.history.loadFailed')}
        error={history.error}
        onRetry={() => void history.refetch()}
      />
    );
  if (!history.data) return <AgListSkeleton rows={3} />;
  if (history.data.length === 0)
    return (
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{t('agents.api.history.empty')}</EmptyTitle>
          <EmptyDescription>
            {t('agents.api.history.emptyHint')}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <ol className='divide-y rounded-lg border' data-testid='api-agent-history'>
      {history.data.map((change: AgentChange) => (
        <li key={change.id} className='space-y-1.5 px-4 py-3'>
          <div className='flex flex-wrap items-baseline gap-x-2 text-sm'>
            <span className='font-medium'>
              {change.actorName ?? t('agents.api.history.someone')}
            </span>
            <span>
              {t(`agents.api.history.actions.${change.action}`, {
                defaultValue: change.action,
              })}
            </span>
            <span className='text-xs text-muted-foreground'>
              {format.dateTime(change.createdAt)}
            </span>
          </div>
          {change.changes.length > 0 ? (
            <ul className='space-y-0.5 text-sm text-muted-foreground'>
              {change.changes.map((item) =>
                'before' in item ? (
                  <li key={item.field} className='break-words'>
                    <span className='text-foreground'>
                      {t(`agents.api.history.fields.${item.field}`, {
                        defaultValue: item.field,
                      })}
                    </span>
                    {': '}
                    {valueText(t, item.field, item.before)} →{' '}
                    {valueText(t, item.field, item.after)}
                  </li>
                ) : null,
              )}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
