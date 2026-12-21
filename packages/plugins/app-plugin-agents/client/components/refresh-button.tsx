/**
 * The Refresh of a page whose data changes underneath the reader without a live update, such as the usage report: an
 * outline icon button with the tooltip "Refresh", spinning until the refresh it started settles. It ends the page
 * header's actions, as the application's own Refresh does (UI guidelines R4).
 */
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCwIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { cn } from 'cn';
import { Button } from './ui/button.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

export function RefreshButton({
  onRefresh,
  refreshing = false,
}: {
  /** Refetches the page's data; a returned promise keeps the icon spinning until it settles. */
  readonly onRefresh: () => Promise<unknown> | void;
  /** A read started by the page itself is in flight. */
  readonly refreshing?: boolean;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const [pending, setPending] = useState(false);
  const busy = pending || refreshing;
  const label = t('common.refresh');
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={label}
            aria-busy={busy}
            disabled={busy}
            focusableWhenDisabled
            onClick={() => {
              if (busy) return;
              const started = onRefresh();
              if (!started) return;
              setPending(true);
              started.catch(() => undefined).finally(() => setPending(false));
            }}
          />
        }
      >
        <RefreshCwIcon
          aria-hidden='true'
          className={cn(busy && 'animate-spin motion-reduce:animate-none')}
        />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}
