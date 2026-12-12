/**
 * The Agents list's "Unavailable now" tag: its tooltip says why and where to fix it. It opens on hover and on keyboard
 * focus, and a tap toggles it, since a phone has no hover.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../../components/ui/tooltip.js';
import { sourceTitle } from './agent-kind-utils.js';
import { unusableReasonText } from './unusable-reason.js';

export function UnavailableTag({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const [open, setOpen] = useState(false);
  const hint = unusableReasonText(agent, sourceTitle(agent))?.hint;
  const label = t('agents.unavailableNow');
  if (!hint) return <AgTag tone='red'>{label}</AgTag>;
  return (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger
          render={
            <button
              type='button'
              className='cursor-default rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring'
              onClick={() => setOpen((shown) => !shown)}
              data-testid={`agent-unavailable-${agent.id}`}
            />
          }
        >
          <AgTag tone='red'>{label}</AgTag>
        </TooltipTrigger>
        <TooltipContent data-testid='agent-unavailable-reason'>
          {t(hint.key, hint.values)}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
