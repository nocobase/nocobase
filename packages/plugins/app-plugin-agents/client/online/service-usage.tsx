/**
 * Who uses a model service and what it cost: the model API agents calling it (linked to their pages) and its model
 * calls' cost over the last 30 days at the current prices, as the service's panel shows them.
 */
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { useAgentsApi } from '../hooks/use-agents-api.js';

const DAY = 24 * 3600 * 1000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

export function ServiceUsage({
  service,
}: {
  readonly service: string;
}): ReactElement {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const api = useAgentsApi();
  const agents = useQuery({
    queryKey: ['agents', 'onlineAgents'],
    queryFn: () => api.onlineAgents(),
  });
  const usage = useQuery({
    queryKey: ['agents', 'services', service, 'cost'],
    queryFn: () => {
      const now = Date.now();
      return api.modelUsage({ from: isoDay(now - 29 * DAY), to: isoDay(now) });
    },
  });
  const users = (agents.data ?? []).filter(
    (agent) => agent.modelService === service,
  );
  const costs: Record<string, number> = {};
  for (const row of usage.data?.rows ?? [])
    if (row.modelService === service)
      for (const [currency, amount] of Object.entries(row.cost ?? {}))
        costs[currency] = (costs[currency] ?? 0) + amount;
  const cost = Object.entries(costs)
    .map(([currency, amount]) =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 2,
      }).format(amount),
    )
    .join(' + ');
  return (
    <section className='flex flex-col gap-1.5' data-testid='service-usage'>
      <h3 className='text-sm font-medium'>{t('services.usage.title')}</h3>
      <p className='text-sm'>
        {users.length > 0 ? (
          <>
            {t('services.usage.agents', { count: users.length })}{' '}
            {users.map((agent, index) => (
              <span key={agent.id}>
                {index > 0 ? ', ' : null}
                <Link
                  to={`../agents/${encodeURIComponent(agent.id)}`}
                  relative='path'
                  className='text-primary underline-offset-4 hover:underline'
                >
                  {agent.name}
                </Link>
              </span>
            ))}
          </>
        ) : (
          <span className='text-muted-foreground'>
            {t('services.usage.none')}
          </span>
        )}
        <span className='text-muted-foreground'>
          {' · '}
          {t('services.usage.cost', { cost: cost || '—' })}
        </span>
      </p>
    </section>
  );
}
