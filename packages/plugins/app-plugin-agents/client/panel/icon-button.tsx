import type { ComponentProps, ReactElement } from 'react';

import { Button } from '../components/ui/button.js';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../components/ui/tooltip.js';

export interface IconButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'aria-label' | 'title'
> {
  /** Its name: read by screen readers and shown as its tooltip. */
  readonly label: string;
}

/** A button showing only an icon: named for screen readers, with the same name as its tooltip. */
export function IconButton({
  label,
  variant = 'ghost',
  size = 'icon-sm',
  ...props
}: IconButtonProps): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant={variant} size={size} aria-label={label} {...props} />
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
