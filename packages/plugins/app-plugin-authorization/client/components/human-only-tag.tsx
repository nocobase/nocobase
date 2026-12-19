import { UserRoundIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

/** The icon of an action only a person may take, with a tooltip showing the label and reason. */
export function HumanOnlyTag({
  label,
  title,
}: {
  readonly label: string;
  readonly title?: string;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const hasDetail = Boolean(title) && title !== label;
  return (
    <Tooltip
      open={open || pinned}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setPinned(false);
      }}
    >
      <TooltipTrigger
        render={
          <button
            type='button'
            data-slot='permission-human-only'
            aria-label={label}
            onClick={() => setPinned((shown) => !shown)}
            className='-ml-0.5 inline-flex size-5 shrink-0 cursor-help items-center justify-center rounded text-muted-foreground/80 transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
          />
        }
      >
        <UserRoundIcon aria-hidden className='size-3.5' />
      </TooltipTrigger>
      <TooltipContent
        className={hasDetail ? 'flex-col items-start gap-0.5' : undefined}
      >
        <span className={hasDetail ? 'font-medium' : undefined}>{label}</span>
        {hasDetail && <span className='opacity-90'>{title}</span>}
      </TooltipContent>
    </Tooltip>
  );
}
