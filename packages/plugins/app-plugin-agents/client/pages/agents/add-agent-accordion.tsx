/**
 * One section of the "Add agent" drawer's accordion: a header row that opens and closes it, and a body that grows and
 * shrinks with a height transition. A closed body stays mounted for the transition but is inert, so nothing inside it
 * takes focus. A section that just changed flashes its header once.
 */
import { ChevronRightIcon } from 'lucide-react';
import { useId, type ReactElement, type ReactNode } from 'react';
import { cn } from 'cn';

export function AccordionSection({
  id,
  open,
  onToggle,
  header,
  children,
  flash = false,
  muted = false,
  testId,
}: {
  readonly id: string;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly header: ReactNode;
  readonly children: ReactNode;
  readonly flash?: boolean;
  /** A secondary section (unavailable, added, defaults): a lighter title. */
  readonly muted?: boolean;
  readonly testId?: string;
}): ReactElement {
  const bodyId = useId();
  return (
    <div
      className='border-t first:border-t-0'
      data-section={id}
      data-open={open ? '' : undefined}
      data-testid={testId}
    >
      <button
        type='button'
        className={cn(
          'flex w-full min-w-0 items-center gap-2.5 px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          open && 'border-b bg-muted/40',
          muted && 'text-muted-foreground',
          flash && 'animate-[ag-flash_1.6s_ease]',
        )}
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={onToggle}
        data-testid={testId ? `${testId}-header` : undefined}
      >
        <ChevronRightIcon
          aria-hidden='true'
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
            open && 'rotate-90',
          )}
        />
        {header}
      </button>
      <div
        id={bodyId}
        className={cn(
          'grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
        inert={!open}
      >
        <div className='min-h-0 overflow-hidden'>{children}</div>
      </div>
    </div>
  );
}

/** The flash keyframes, rendered once by the drawer. */
export const FLASH_KEYFRAMES =
  '@keyframes ag-flash{0%,40%{background:color-mix(in oklch,var(--primary) 12%,transparent)}100%{background:transparent}}';
