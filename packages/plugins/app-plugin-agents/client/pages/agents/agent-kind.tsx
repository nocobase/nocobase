/**
 * The two kinds of agent the Agent page shows: a Chat Agent (one chat model of a model service, `source: 'service'`)
 * and a Coding Agent (a coding tool and model runtimes report). The kind badge and where each answers from.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  sourceTitle,
  useWhere,
  type AgentKindName,
} from './agent-kind-utils.js';
import { unusableReasonText } from './unusable-reason.js';

export function KindBadge({
  kind,
}: {
  readonly kind: AgentKindName;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <AgTag tone={kind === 'chat' ? 'blue' : 'violet'} data-kind={kind}>
      {t(
        kind === 'chat' ? 'agents.kinds.badgeChat' : 'agents.kinds.badgeCoding',
      )}
    </AgTag>
  );
}

/** The source cell: a dot for whether it can answer now, the service or tool, and why not. */
export function AgentSource({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const where = useWhere();
  const title = sourceTitle(agent);
  let text: string;
  let tone: 'ok' | 'warn' | 'off';
  if (agent.chat) {
    // The same reason the "Unavailable now" tag's tooltip gives, in short.
    const short = unusableReasonText(agent, title)?.short;
    if (short) {
      text = t(short.key, short.values);
      tone = 'warn';
    } else {
      text = title;
      tone = 'ok';
    }
  } else {
    const online = agent.runners.team + agent.runners.personal > 0;
    text = t('agents.source.coding', { tool: title, where: where(agent) });
    tone = online ? 'ok' : 'off';
  }
  return (
    <span
      className='inline-flex min-w-0 items-center gap-2'
      data-testid='agent-source'
      data-tone={tone}
    >
      <span
        aria-hidden='true'
        className={
          tone === 'ok'
            ? 'size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.16_150)]'
            : tone === 'warn'
              ? 'size-1.5 shrink-0 rounded-full bg-orange-500'
              : 'size-1.5 shrink-0 rounded-full bg-muted-foreground/50'
        }
      />
      <span
        className={
          tone === 'off' ? 'truncate text-muted-foreground' : 'truncate'
        }
      >
        {text}
      </span>
    </span>
  );
}
