/**
 * The alerts that say an agent cannot chat now: one on the Agent page listing every such agent with its reason, and one
 * at the top of an agent's own page with the reason and a link to where it is fixed.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { TriangleAlertIcon } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { apiAgentsKey } from './api-agent-name.js';
import { useServiceFacts } from './use-unusable.js';
import {
  fixOf,
  runnerWhy,
  whyText,
  type UnusableAgent,
  type UnusableWhy,
} from './unusable.js';

const LINK =
  'font-medium text-foreground underline underline-offset-4 hover:no-underline';

/** The agents on the Agent page that cannot chat now, each with why; nothing when every one can. */
export function UnusableSummary(): ReactElement | null {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const facts = useServiceFacts();
  const apiAgents = useQuery({
    queryKey: apiAgentsKey,
    queryFn: () => api.onlineAgents(),
  });
  const runnerAgents = useQuery({
    queryKey: agentsKeys.agents,
    queryFn: () => api.agents(),
  });
  const unusable: UnusableAgent[] = [
    ...(apiAgents.data ?? []).flatMap((agent) => {
      const why = facts.why(agent);
      return why ? [{ id: agent.id, name: agent.name, why }] : [];
    }),
    ...(runnerAgents.data ?? []).flatMap((agent: AgentView) => {
      const why = runnerWhy(agent);
      return why ? [{ id: agent.id, name: agent.name, why }] : [];
    }),
  ];
  const [first] = unusable;
  if (!first) return null;
  return (
    <Alert
      data-testid='agents-unusable-summary'
      className='border-[color-mix(in_srgb,var(--status-warning)_40%,transparent)]'
    >
      <TriangleAlertIcon className='text-[color:var(--status-warning)]' />
      <AlertTitle>
        {t('agents.why.summary', { count: unusable.length })}
      </AlertTitle>
      <AlertDescription>
        <p>
          {unusable.slice(0, 3).map((item, index) => {
            const text = whyText(item.why);
            return (
              <span key={item.id}>
                {index > 0 ? ' ' : null}
                <span className='font-medium text-foreground'>{item.name}</span>
                {t('agents.why.separator')}
                {t(text.key, text.values)}
              </span>
            );
          })}
          {unusable.length > 3
            ? ` ${t('agents.why.more', { count: unusable.length - 3 })}`
            : null}{' '}
          <Link
            to={encodeURIComponent(first.id)}
            relative='path'
            className={LINK}
          >
            {t('agents.why.view')}
          </Link>
        </p>
      </AlertDescription>
    </Alert>
  );
}

/** The reason at the top of an agent's own page, with a link to where it is fixed; nothing when it can chat. */
export function UnusableReason({
  agentId,
  why,
}: {
  readonly agentId: string;
  readonly why: UnusableWhy | null;
}): ReactElement | null {
  const { t } = useTranslation();
  if (!why) return null;
  const text = whyText(why);
  const fix = fixOf(why, agentId);
  const queued = why.kind === 'runner' && why.reason === 'noRunner';
  return (
    <Alert
      variant={queued ? 'default' : 'destructive'}
      data-testid='agent-unusable-reason'
      className='max-w-3xl'
    >
      <TriangleAlertIcon />
      <AlertTitle>
        {t(queued ? 'agents.why.queuedTitle' : 'agents.why.cannotTitle')}
      </AlertTitle>
      <AlertDescription>
        <p>
          {t(text.key, text.values)}{' '}
          <Link to={`../../${fix.to}`} relative='path' className={LINK}>
            {t(fix.label)}
          </Link>
        </p>
      </AlertDescription>
    </Alert>
  );
}
