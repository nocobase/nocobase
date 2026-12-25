import { RefreshCw } from 'lucide-react';
import type { ReactElement } from 'react';

import { cn } from 'cn';
import { Button } from './ui/button.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

/**
 * Refresh for a page or a card: an outline icon button named and tooltipped "Refresh" that ends its group of actions,
 * after the primary one. While `refreshing` the icon spins, the button stays focusable at the same size and ignores
 * further presses.
 */
export function RefreshButton({
  label,
  refreshing = false,
  onRefresh,
}: {
  /** The localized "Refresh", used as the accessible name and the tooltip. */
  readonly label: string;
  readonly refreshing?: boolean;
  readonly onRefresh: () => void;
}): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon'
            aria-label={label}
            aria-busy={refreshing}
            disabled={refreshing}
            focusableWhenDisabled
            onClick={() => {
              if (!refreshing) onRefresh();
            }}
          />
        }
      >
        <RefreshCw
          aria-hidden='true'
          className={cn(
            refreshing && 'animate-spin motion-reduce:animate-none',
          )}
        />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}
