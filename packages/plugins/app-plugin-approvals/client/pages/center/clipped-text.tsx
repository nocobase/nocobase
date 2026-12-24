/** One line of a row's text, cut short where it does not fit; only then does the pointer over it show the whole of it. */
import { cn } from 'cn';
import { useRef, useState, type ReactElement } from 'react';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

export function ClippedText({
  text,
  className,
  onClick,
  slot,
}: {
  readonly text: string;
  readonly className?: string;
  /** What the row does when clicked, since the text stands above the row's own target to be hovered. */
  readonly onClick?: () => void;
  readonly slot?: string;
}): ReactElement {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <Tooltip
      open={open}
      onOpenChange={(next) => {
        const element = ref.current;
        setOpen(
          next && element !== null && element.scrollWidth > element.clientWidth,
        );
      }}
    >
      <TooltipTrigger
        ref={ref}
        render={<span data-slot={slot} />}
        className={cn('relative z-10 cursor-pointer truncate', className)}
        onClick={onClick}
      >
        {text}
      </TooltipTrigger>
      <TooltipContent className='wrap-anywhere'>{text}</TooltipContent>
    </Tooltip>
  );
}
