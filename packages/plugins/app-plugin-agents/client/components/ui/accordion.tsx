import type { ReactElement } from 'react';
import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';

/** shadcn's Base UI Accordion: pass `multiple` to let several items stay open at once. */
function Accordion({
  className,
  ...props
}: AccordionPrimitive.Root.Props): ReactElement {
  return (
    <AccordionPrimitive.Root
      data-slot='accordion'
      className={cn('flex w-full flex-col', className)}
      {...props}
    />
  );
}

function AccordionItem({
  className,
  ...props
}: AccordionPrimitive.Item.Props): ReactElement {
  return (
    <AccordionPrimitive.Item
      data-slot='accordion-item'
      className={cn('not-last:border-b', className)}
      {...props}
    />
  );
}

/** The item's header row; put controls that must not toggle the item (such as a checkbox) beside the trigger here. */
function AccordionHeader({
  className,
  ...props
}: AccordionPrimitive.Header.Props): ReactElement {
  return (
    <AccordionPrimitive.Header
      data-slot='accordion-header'
      className={cn('flex', className)}
      {...props}
    />
  );
}

/** The toggle, with the chevron at its right end that turns as the item opens and closes. */
function AccordionTrigger({
  className,
  children,
  ...props
}: AccordionPrimitive.Trigger.Props): ReactElement {
  return (
    <AccordionPrimitive.Trigger
      data-slot='accordion-trigger'
      className={cn(
        'group/accordion-trigger relative flex flex-1 items-center justify-between gap-2 rounded-lg border border-transparent py-2.5 text-left text-sm font-medium transition-all outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon
        data-slot='accordion-trigger-icon'
        className='pointer-events-none size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-aria-expanded/accordion-trigger:rotate-180'
      />
    </AccordionPrimitive.Trigger>
  );
}

/** The item's body, growing and shrinking with Base UI's measured panel height. */
function AccordionContent({
  className,
  children,
  ...props
}: Omit<AccordionPrimitive.Panel.Props, 'className'> & {
  readonly className?: string;
}): ReactElement {
  return (
    <AccordionPrimitive.Panel
      data-slot='accordion-content'
      className='h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0'
      {...props}
    >
      <div className={className}>{children}</div>
    </AccordionPrimitive.Panel>
  );
}

export {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
};
